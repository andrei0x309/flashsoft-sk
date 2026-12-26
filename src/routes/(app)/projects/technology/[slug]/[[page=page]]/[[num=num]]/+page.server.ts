import { loadProjectsByTech } from '#/lib/projects/projects.ts';
import { appendToData, checkData, error } from '#/lib/utils/page.ts';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async (rest) => {
  const techSlug = rest.params.slug;
  const page = Number(rest.params.num) || 1;
  const restPath = `/projects/technology/${techSlug}${page > 1 ? `/page/${page}` : ''}`;

  const data = await loadProjectsByTech(techSlug, page);

  if (data?.res?.error) {
    throw error(404, 'Not found');
  }

  const checked = checkData(data);
  const techName = (checked as any)?.res?.tech?.name ?? techSlug;
  const pageText = page > 1 ? ` - Page ${page}` : '';

  return appendToData(checked, {
    rest: restPath,
    pageTitle: `Projects with technology ${techName} | flashsoft.eu${pageText}`,
    pageDescription: `Projects using ${techName} by andrei0x309${pageText}`
  });
};
