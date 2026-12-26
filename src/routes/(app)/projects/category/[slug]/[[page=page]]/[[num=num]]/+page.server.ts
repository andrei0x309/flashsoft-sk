import { loadProjectByCat } from '#/lib/projects/projects.ts';
import { appendToData, checkData, error } from '#/lib/utils/page.ts';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async (rest) => {
  const catSlug = rest.params.slug;
  const page = Number(rest.params.num) || 1;
  const restPath = `/projects/category/${catSlug}${page > 1 ? `/page/${page}` : ''}`;

  const data = await loadProjectByCat(catSlug, page);

  if (data?.res?.error) {
    throw error(404, 'Not found');
  }

  const checked = checkData(data);
  const catName = (checked as any)?.res?.cat?.cat_name ?? catSlug;
  const pageText = page > 1 ? ` - Page ${page}` : '';

  return appendToData(checked, {
    rest: restPath,
    pageTitle: `Projects in category ${catName} | flashsoft.eu${pageText}`,
    pageDescription: `Projects in category ${catName} by andrei0x309${pageText}`
  });
};
