import { describe, expect, it } from 'bun:test';
import { parseAdminInput, parseTaxonomyInput } from '#/lib/utils/server/admin-input.ts';

function form() {
  const data = new FormData();
  data.set('title', 'Test item');
  data.set('slug', 'test-item');
  data.set('cat_id', '1');
  data.set('weight', '0');
  data.append('relations', '2');
  return data;
}

describe('admin input', () => {
  it('validates project categories and technologies', () => {
    const data = new FormData();
    data.set('name', '  New category  ');
    data.set('slug', 'new-category');
    data.set('description', '  Details  ');
    expect(parseTaxonomyInput(data)).toEqual({ name: 'New category', slug: 'new-category', description: 'Details', id: null });
    data.set('slug', 'Invalid slug');
    expect(() => parseTaxonomyInput(data)).toThrow('Slug');
    data.set('slug', 'new-category');
    data.set('id', '-1');
    expect(() => parseTaxonomyInput(data)).toThrow('ID');
  });
  it('parses project fields and preserves unspecified open source', () => {
    const data = form();
    data.set('links', '{"Website":"https://example.com"}');
    data.set('screen_pics', '{}');
    const result = parseAdminInput('projects', data);
    expect(result.id).toBeNull();
    expect(result.ids).toEqual([2]);
    expect(result.record).toMatchObject({ title: 'Test item', open_source: null, links: { Website: 'https://example.com' } });
  });

  it('requires a certificate URL and saves IDs and tags', () => {
    const data = form();
    expect(() => parseAdminInput('certs', data)).toThrow('Certificate URL');
    data.set('id', '7');
    data.set('cert_file_name', 'https://example.com/cert.pdf');
    expect(parseAdminInput('certs', data)).toMatchObject({ id: 7, ids: [2], record: { cert_slug: 'test-item' } });
  });

  it('rejects invalid slugs, missing tags and invalid JSON', () => {
    const data = form();
    data.set('slug', '../bad');
    expect(() => parseAdminInput('projects', data)).toThrow('Slug');
    data.set('slug', 'valid');
    data.delete('relations');
    expect(() => parseAdminInput('projects', data)).toThrow('technology');
    data.append('relations', '2');
    data.set('links', '{"invalid":3}');
    expect(() => parseAdminInput('projects', data)).toThrow('Links');
  });
});
