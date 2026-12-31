import { afterAll, beforeAll, describe, expect, it } from 'bun:test';
import { PGlite } from '@electric-sql/pglite';
import { join } from 'node:path';

const db = new PGlite();
const sqlDir = join(import.meta.dir, '..', 'src', 'utils-db');

async function save(kind: 'projects' | 'certs', id: number | null, record: object, relations: number[]) {
  const result = await db.query<{ id: number }>(
    'select public.fsk_admin_save($1, $2, $3::jsonb, $4::integer[]) as id',
    [kind, id, JSON.stringify(record), `{${relations.join(',')}}`]
  );
  return result.rows[0].id;
}

beforeAll(async () => {
  await db.exec('create role anon; create role authenticated; create role service_role bypassrls;');
  for (const file of [
    'fsk_prj_cat.sql', 'fsk_prj_tech_type.sql', 'fsk_prj.sql', 'fks_prj_techs.sql',
    'fsk_cert_cat.sql', 'fsk_cert_tag_type.sql', 'fsk_cert.sql', 'fsk_cert_tags.sql'
  ]) {
    await db.exec(await Bun.file(join(sqlDir, 'tables', file)).text());
  }
  await db.exec(await Bun.file(join(sqlDir, 'stored-fn', 'admin-crud.sql')).text());
  await db.exec(await Bun.file(join(sqlDir, 'stored-fn', 'admin-project-taxonomy.sql')).text());
  await db.exec(`
    insert into fsk_prj_cat (id, cat_name, cat_description, slug) values (1, 'Projects', '', 'projects');
    insert into fsk_prj_tech_type (id, name, slug) values (1, 'One', 'one'), (2, 'Two', 'two');
    insert into fsk_cert_cat (id, cat_name, cat_description, cat_icon_name) values (1, 'Issuer', '', 'issuer');
    insert into fsk_cert_tag_type (id, name, description) values (1, 'One', ''), (2, 'Two', '');
    grant usage on schema public to service_role;
    grant all on all tables in schema public to service_role;
    grant usage, select, update on all sequences in schema public to service_role;
    set role service_role;
  `);
}, 60000);

afterAll(async () => {
  await db.close();
});

describe('admin database functions', () => {
  it('creates, reads, updates and deletes a project and its technologies atomically', async () => {
    const project = {
      title: 'First', slug: 'first', cat_id: 1, weight: 1, short_description: null,
      feature_image: null, open_source: null, status: null, creation_date: null,
      links: { Site: 'https://example.com' }, screen_pics: {}, og_image: null, mega: null, youtube: null
    };
    const id = await save('projects', null, project, [1]);
    let rows = await db.query('select title, open_source, links from fsk_prj where id = $1', [id]);
    expect(rows.rows).toEqual([{ title: 'First', open_source: null, links: project.links }]);

    await save('projects', id, { ...project, title: 'Changed', open_source: true }, [2]);
    rows = await db.query('select p.title, p.open_source, t.tech_id from fsk_prj p join fsk_prj_techs t on t.prj_id = p.id where p.id = $1', [id]);
    expect(rows.rows).toEqual([{ title: 'Changed', open_source: true, tech_id: 2 }]);

    await expect(save('projects', id, { ...project, title: 'Must roll back' }, [999])).rejects.toThrow();
    await expect(save('projects', id + 100, project, [1])).rejects.toThrow();
    rows = await db.query('select p.title, t.tech_id from fsk_prj p join fsk_prj_techs t on t.prj_id = p.id where p.id = $1', [id]);
    expect(rows.rows).toEqual([{ title: 'Changed', tech_id: 2 }]);
    await db.query('select fsk_admin_delete($1, $2)', ['projects', id]);
    expect((await db.query('select id from fsk_prj where id = $1', [id])).rows).toEqual([]);
    expect((await db.query('select prj_id from fsk_prj_techs where prj_id = $1', [id])).rows).toEqual([]);
    await expect(db.query('select fsk_admin_delete($1, $2)', ['projects', id])).rejects.toThrow();
  });

  it('creates, reads, updates and deletes a certificate, tags and tag counts atomically', async () => {
    const cert = {
      cert_name: 'Certificate', cert_slug: 'certificate', cat_id: 1, weight: 0,
      cert_file_name: 'https://example.com/cert.pdf', cert_description: null, cert_feature_image: null, cert_instructor: null
    };
    const id = await save('certs', null, cert, [1]);
    let rows = await db.query('select cert_name, cert_slug from fsk_cert where id = $1', [id]);
    expect(rows.rows).toEqual([{ cert_name: 'Certificate', cert_slug: 'certificate' }]);
    await save('certs', id, { ...cert, cert_name: 'Updated' }, [2]);
    rows = await db.query('select c.cert_name, t.tag_id from fsk_cert c join fsk_cert_tags t on t.cert_id = c.id where c.id = $1', [id]);
    expect(rows.rows).toEqual([{ cert_name: 'Updated', tag_id: 2 }]);
    expect((await db.query('select id, count from fsk_cert_tag_type order by id')).rows).toEqual([{ id: 1, count: 0 }, { id: 2, count: 1 }]);

    await expect(save('certs', id, { ...cert, cert_name: 'Must roll back' }, [999])).rejects.toThrow();
    await expect(save('certs', null, cert, [1])).rejects.toThrow();
    await expect(save('certs', id + 100, { ...cert, cert_slug: 'missing' }, [1])).rejects.toThrow();
    rows = await db.query('select c.cert_name, t.tag_id from fsk_cert c join fsk_cert_tags t on t.cert_id = c.id where c.id = $1', [id]);
    expect(rows.rows).toEqual([{ cert_name: 'Updated', tag_id: 2 }]);
    await db.query('select fsk_admin_delete($1, $2)', ['certs', id]);
    expect((await db.query('select id from fsk_cert where id = $1', [id])).rows).toEqual([]);
    expect((await db.query('select cert_id from fsk_cert_tags where cert_id = $1', [id])).rows).toEqual([]);
    expect((await db.query('select id, count from fsk_cert_tag_type order by id')).rows).toEqual([{ id: 1, count: 0 }, { id: 2, count: 0 }]);
  });

  it('restricts mutation functions and limits repeated login attempts', async () => {
    const permissions = await db.query<{ anon: boolean; authenticated: boolean; service: boolean }>(`
      select has_function_privilege('anon', 'fsk_admin_save(text,integer,jsonb,integer[])', 'execute') as anon,
        has_function_privilege('authenticated', 'fsk_admin_delete(text,integer)', 'execute') as authenticated,
        has_function_privilege('service_role', 'fsk_admin_save(text,integer,jsonb,integer[])', 'execute') as service
    `);
    expect(permissions.rows).toEqual([{ anon: false, authenticated: false, service: true }]);
    for (let i = 0; i < 6; i++) {
      const result = await db.query<{ allowed: boolean }>('select fsk_admin_login_attempt($1) as allowed', ['test-client']);
      expect(result.rows[0].allowed).toBe(i < 5);
    }
    await db.query("update fsk_admin_login_attempts set expires_at = now() - interval '1 minute' where client_hash = $1", ['test-client']);
    expect((await db.query<{ allowed: boolean }>('select fsk_admin_login_attempt($1) as allowed', ['test-client'])).rows[0].allowed).toBe(true);
  });

  it('manages project categories and technologies without deleting associated projects', async () => {
    const create = async (kind: string, name: string, slug: string) => {
      const result = await db.query<{ id: number }>(
        'select fsk_admin_taxonomy_save($1, null, $2, $3, $4) as id',
        [kind, name, slug, 'Description']
      );
      return result.rows[0].id;
    };
    const category = await create('categories', 'New category', 'new-category');
    const technology = await create('technologies', 'New technology', 'new-technology');
    const nextCategory = await db.query<{ id: number }>("insert into fsk_prj_cat (cat_name, slug, cat_description) values ('Other category', 'other-category', '') returning id");
    const nextTechnology = await db.query<{ id: number }>("insert into fsk_prj_tech_type (name, slug) values ('Other technology', 'other-technology') returning id");
    expect(nextCategory.rows[0].id).toBeGreaterThan(category);
    expect(nextTechnology.rows[0].id).toBeGreaterThan(technology);
    await db.query('select fsk_admin_taxonomy_save($1, $2, $3, $4, $5)', ['categories', category, 'Updated category', 'updated-category', 'Updated description']);
    await db.query('select fsk_admin_taxonomy_save($1, $2, $3, $4, $5)', ['technologies', technology, 'Updated technology', 'updated-technology', '']);
    expect((await db.query('select cat_name, slug, cat_description from fsk_prj_cat where id = $1', [category])).rows)
      .toEqual([{ cat_name: 'Updated category', slug: 'updated-category', cat_description: 'Updated description' }]);
    expect((await db.query('select name, slug, description from fsk_prj_tech_type where id = $1', [technology])).rows)
      .toEqual([{ name: 'Updated technology', slug: 'updated-technology', description: null }]);
    await expect(create('categories', 'Duplicate', 'updated-category')).rejects.toThrow();

    const project = {
      title: 'Linked', slug: 'linked', cat_id: category, weight: 1, short_description: null,
      feature_image: null, open_source: true, status: null, creation_date: null,
      links: {}, screen_pics: {}, og_image: null, mega: null, youtube: null
    };
    const projectId = await save('projects', null, project, [technology]);
    await expect(db.query('select fsk_admin_taxonomy_delete($1, $2)', ['categories', category])).rejects.toThrow('Category is in use');
    await expect(db.query('select fsk_admin_taxonomy_delete($1, $2)', ['technologies', technology])).rejects.toThrow('Technology is in use');
    expect((await db.query('select id from fsk_prj where id = $1', [projectId])).rows).toHaveLength(1);
    await db.query('select fsk_admin_delete($1, $2)', ['projects', projectId]);
    await db.query('select fsk_admin_taxonomy_delete($1, $2)', ['categories', category]);
    await db.query('select fsk_admin_taxonomy_delete($1, $2)', ['technologies', technology]);
    expect((await db.query('select id from fsk_prj_cat where id = $1', [category])).rows).toEqual([]);
    expect((await db.query('select id from fsk_prj_tech_type where id = $1', [technology])).rows).toEqual([]);
    await expect(db.query('select fsk_admin_taxonomy_delete($1, $2)', ['categories', category])).rejects.toThrow('Item not found');
    const permissions = await db.query(`
      select has_function_privilege('anon', 'fsk_admin_taxonomy_delete(text,integer)', 'execute') as can_delete,
             has_function_privilege('authenticated', 'fsk_admin_taxonomy_save(text,integer,text,text,text)', 'execute') as can_save
    `);
    expect(permissions.rows).toEqual([{ can_delete: false, can_save: false }]);
  });
});
