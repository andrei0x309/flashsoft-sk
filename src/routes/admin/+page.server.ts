import { error, fail, redirect } from '@sveltejs/kit';
import { dev } from '$app/env';
import { supabase } from '#/lib/db-client/supaClientFS.ts';
import { adminConfigured, adminCookie, createSession, isAdmin, passwordHash, sessionSeconds } from '#/lib/utils/server/admin-auth.ts';
import { parseAdminInput, parseTaxonomyInput, type AdminKind, type TaxonomyKind } from '#/lib/utils/server/admin-input.ts';
import type { Actions, PageServerLoad } from './$types';

const pageSize = 50;
const kindOf = (value: FormDataEntryValue | string | null): AdminKind | null =>
  value === 'projects' || value === 'certs' ? value : null;
const taxonomyOf = (value: FormDataEntryValue | string | null): TaxonomyKind | null =>
  value === 'categories' || value === 'technologies' ? value : null;

async function requireAdmin(cookies: Parameters<PageServerLoad>[0]['cookies']) {
  if (!(await isAdmin(cookies.get(adminCookie)))) error(403, 'Admin access required');
}

export const load: PageServerLoad = async ({ cookies, url, setHeaders }) => {
  setHeaders({ 'Cache-Control': 'private, no-store', 'X-Robots-Tag': 'noindex, nofollow' });
  const configured = adminConfigured();
  if (!(await isAdmin(cookies.get(adminCookie)))) return { authenticated: false as const, configured };

  const kind = kindOf(url.searchParams.get('kind')) ?? 'projects';
  const settings = kind === 'projects' ? taxonomyOf(url.searchParams.get('settings')) : null;
  const settingsEdit = settings ? url.searchParams.get('settingsEdit') : null;
  const settingsId = Number(settingsEdit);
  if (settingsEdit && settingsEdit !== 'new' && (!Number.isSafeInteger(settingsId) || settingsId < 1)) error(400, 'Invalid item ID');
  const requestedPage = Number(url.searchParams.get('page') ?? 1);
  const page = Number.isSafeInteger(requestedPage) && requestedPage > 0 ? requestedPage : 1;
  const table = kind === 'projects' ? 'fsk_prj' : 'fsk_cert';
  const categoryTable = kind === 'projects' ? 'fsk_prj_cat' : 'fsk_cert_cat';
  const relationTable = kind === 'projects' ? 'fsk_prj_tech_type' : 'fsk_cert_tag_type';
  const edit = url.searchParams.get('edit');
  const editId = Number(edit);
  if (edit && edit !== 'new' && (!Number.isSafeInteger(editId) || editId < 1)) error(400, 'Invalid item ID');

  const [items, categories, relations, selected, taxonomy] = await Promise.all([
    supabase.from(table).select(kind === 'projects' ? 'id, name:title, slug' : 'id, name:cert_name, slug:cert_slug', { count: 'exact' })
      .order('id', { ascending: false }).range((page - 1) * pageSize, page * pageSize - 1),
    supabase.from(categoryTable).select('id, cat_name').order('cat_name'),
    supabase.from(relationTable).select('id, name').order('name'),
    edit && edit !== 'new'
      ? supabase.from(table).select(kind === 'projects' ? '*, relations:fsk_prj_techs(tech_id)' : '*, relations:fsk_cert_tags(tag_id)').eq('id', editId).maybeSingle()
      : Promise.resolve({ data: null, error: null }),
    settings
      ? supabase.from(settings === 'categories' ? 'fsk_prj_cat' : 'fsk_prj_tech_type')
        .select(settings === 'categories' ? 'id, name:cat_name, description:cat_description, slug' : 'id, name, description, slug')
        .order(settings === 'categories' ? 'cat_name' : 'name')
      : Promise.resolve({ data: [], error: null })
  ]);
  if (items.error || categories.error || relations.error || selected.error || taxonomy.error) {
    console.error('Admin data load failed:', items.error || categories.error || relations.error || selected.error || taxonomy.error);
    error(500, 'Unable to load admin data.');
  }
  if (edit && edit !== 'new' && !selected.data) error(404, 'Item not found');
  const taxonomySelected = settingsEdit && settingsEdit !== 'new' ? taxonomy.data?.find((entry) => entry.id === settingsId) : null;
  if (settingsEdit && settingsEdit !== 'new' && !taxonomySelected) error(404, 'Item not found');
  return {
    authenticated: true as const, configured, kind, page, totalPages: Math.max(1, Math.ceil((items.count ?? 0) / pageSize)),
    items: items.data, categories: categories.data, relations: relations.data, selected: selected.data, editing: Boolean(edit),
    settings, taxonomy: taxonomy.data, taxonomySelected, taxonomyEditing: Boolean(settingsEdit)
  };
};

export const actions: Actions = {
  login: async ({ request, cookies, getClientAddress }) => {
    if (!adminConfigured()) return fail(503, { message: 'Set SECRET_ADMIN_SESSION to at least 32 characters and restart the server.' });
    const form = await request.formData();
    const username = String(form.get('username') ?? '').trim();
    const password = String(form.get('password') ?? '');
    if (!username || !password || username.length > 200 || password.length > 1024) return fail(400, { message: 'Invalid username or password.' });
    const clientHash = await passwordHash(getClientAddress());
    const attempt = await supabase.rpc('fsk_admin_login_attempt', { client: clientHash });
    if (attempt.error) {
      console.error('Admin login rate limit failed:', attempt.error);
      return fail(500, { message: 'Unable to sign in.' });
    }
    if (!attempt.data) return fail(429, { message: 'Too many login attempts. Try again later.' });
    const { data: user, error: lookupError } = await supabase.from('fsk_blog_author').select('id, password_hash, role').eq('username', username).maybeSingle();
    if (lookupError) {
      console.error('Admin login lookup failed:', lookupError);
      return fail(500, { message: 'Unable to sign in.' });
    }
    const hash = await passwordHash(password);
    if (!user || user.role !== 'admin' || user.password_hash !== hash) return fail(401, { message: 'Invalid username or password.' });
    cookies.set(adminCookie, await createSession(user.id), { path: '/', httpOnly: true, sameSite: 'strict', secure: !dev, maxAge: sessionSeconds });
    redirect(303, '/admin');
  },
  logout: async ({ cookies }) => {
    await requireAdmin(cookies);
    cookies.delete(adminCookie, { path: '/' });
    redirect(303, '/admin');
  },
  save: async ({ request, cookies }) => {
    await requireAdmin(cookies);
    const form = await request.formData();
    const kind = kindOf(form.get('kind'));
    if (!kind) error(400, 'Invalid item type');
    let input: ReturnType<typeof parseAdminInput>;
    try {
      input = parseAdminInput(kind, form);
    } catch (cause) {
      const values = Object.fromEntries(form.entries());
      return fail(400, { message: cause instanceof Error ? cause.message : 'Invalid input.', values, relationIds: form.getAll('relations').map(Number) });
    }
    const result = await supabase.rpc('fsk_admin_save', { kind, item_id: input.id, record: input.record, relation_ids: input.ids });
    if (result.error) {
      console.error('Admin save failed:', result.error);
      return fail(500, { message: 'Unable to save. Check the values and ensure the slug is unique.', values: Object.fromEntries(form.entries()), relationIds: input.ids });
    }
    redirect(303, `/admin?kind=${kind}`);
  },
  delete: async ({ request, cookies }) => {
    await requireAdmin(cookies);
    const form = await request.formData();
    const kind = kindOf(form.get('kind'));
    const id = Number(form.get('id'));
    if (!kind || !Number.isSafeInteger(id) || id < 1) error(400, 'Invalid item');
    const result = await supabase.rpc('fsk_admin_delete', { kind, item_id: id });
    if (result.error) {
      console.error('Admin delete failed:', result.error);
      return fail(500, { message: 'Unable to delete the item.' });
    }
    redirect(303, `/admin?kind=${kind}`);
  },
  saveTaxonomy: async ({ request, cookies }) => {
    await requireAdmin(cookies);
    const form = await request.formData();
    const kind = taxonomyOf(form.get('kind'));
    if (!kind) error(400, 'Invalid item type');
    let input: ReturnType<typeof parseTaxonomyInput>;
    try {
      input = parseTaxonomyInput(form);
    } catch (cause) {
      return fail(400, { message: cause instanceof Error ? cause.message : 'Invalid input.', values: Object.fromEntries(form.entries()) });
    }
    const result = await supabase.rpc('fsk_admin_taxonomy_save', {
      kind, item_id: input.id, item_name: input.name, item_slug: input.slug, item_description: input.description
    });
    if (result.error) {
      console.error('Project category or technology save failed:', result.error);
      return fail(500, { message: 'Unable to save. Check the values and ensure the slug is unique.', values: Object.fromEntries(form.entries()) });
    }
    redirect(303, `/admin?kind=projects&settings=${kind}`);
  },
  deleteTaxonomy: async ({ request, cookies }) => {
    await requireAdmin(cookies);
    const form = await request.formData();
    const kind = taxonomyOf(form.get('kind'));
    const id = Number(form.get('id'));
    if (!kind || !Number.isSafeInteger(id) || id < 1 || id > 2147483647) error(400, 'Invalid item');
    const result = await supabase.rpc('fsk_admin_taxonomy_delete', { kind, item_id: id });
    if (result.error) {
      console.error('Project category or technology delete failed:', result.error);
      const inUse = result.error.message === 'Category is in use' || result.error.message === 'Technology is in use';
      return fail(inUse ? 409 : 500, { message: inUse ? 'This item is used by a project. Remove its associations first.' : 'Unable to delete the item.' });
    }
    redirect(303, `/admin?kind=projects&settings=${kind}`);
  }
};
