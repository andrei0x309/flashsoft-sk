export type AdminKind = 'projects' | 'certs';
export type TaxonomyKind = 'categories' | 'technologies';

const slugPattern = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

export function parseTaxonomyInput(form: FormData) {
  const name = String(form.get('name') ?? '').trim();
  const slug = String(form.get('slug') ?? '').trim();
  const description = String(form.get('description') ?? '').trim();
  const idValue = String(form.get('id') ?? '').trim();
  const id = idValue ? Number(idValue) : null;
  if (!name || name.length > 191) throw new Error('Name is required and must be at most 191 characters.');
  if (!slugPattern.test(slug)) throw new Error('Slug must contain lowercase letters, numbers and single hyphens.');
  if (id !== null && (!Number.isSafeInteger(id) || id < 1 || id > 2147483647)) throw new Error('Invalid item ID.');
  return { name, slug, description, id };
}

export function parseAdminInput(kind: AdminKind, form: FormData) {
  const text = (name: string) => String(form.get(name) ?? '').trim();
  const required = (name: string, label: string) => {
    const value = text(name);
    if (!value) throw new Error(`${label} is required.`);
    return value;
  };
  const integer = (name: string, label: string, minimum: number) => {
    const value = text(name);
    const number = Number(value);
    if (!value || !Number.isSafeInteger(number) || number < minimum) throw new Error(`${label} must be an integer of at least ${minimum}.`);
    return number;
  };
  const slug = required('slug', 'Slug');
  if (!slugPattern.test(slug)) throw new Error('Slug must contain lowercase letters, numbers and single hyphens.');
  const ids = form.getAll('relations').map((value) => Number(value));
  if (!ids.length || ids.some((id) => !Number.isSafeInteger(id) || id < 1) || new Set(ids).size !== ids.length) {
    throw new Error(`Select at least one valid ${kind === 'projects' ? 'technology' : 'tag'}.`);
  }
  const cat_id = integer('cat_id', 'Category', 1);
  const weight = integer('weight', 'Weight', -2147483648);
  if (weight > 2147483647) throw new Error('Weight is too large.');
  const id = text('id') ? integer('id', 'ID', 1) : null;
  if (kind === 'projects') {
    const openSource = text('open_source');
    if (!['', 'true', 'false'].includes(openSource)) throw new Error('Invalid open source value.');
    const jsonMap = (name: string, label: string) => {
      let value: unknown;
      try {
        value = JSON.parse(text(name) || '{}');
      } catch {
        throw new Error(`${label} must be a JSON object of names and URLs.`);
      }
      if (!value || typeof value !== 'object' || Array.isArray(value) || Object.values(value).some((item) => typeof item !== 'string')) {
        throw new Error(`${label} must be a JSON object of names and URLs.`);
      }
      return value;
    };
    return {
      id, ids, record: {
        title: required('title', 'Title'), slug, cat_id, weight,
        short_description: text('description') || null,
        feature_image: text('feature_image') || null,
        open_source: openSource === '' ? null : openSource === 'true',
        status: text('status') || null,
        creation_date: text('creation_date') || null,
        links: jsonMap('links', 'Links'), screen_pics: jsonMap('screen_pics', 'Screenshots'),
        og_image: text('og_image') || null, mega: text('mega') || null, youtube: text('youtube') || null
      }
    };
  }
  return {
    id, ids, record: {
      cert_name: required('title', 'Name'), cert_slug: slug, cat_id, weight,
      cert_file_name: required('cert_file_name', 'Certificate URL'),
      cert_description: text('description') || null,
      cert_feature_image: text('feature_image') || null,
      cert_instructor: text('cert_instructor') || null
    }
  };
}
