import { loadProject } from '#/lib/projects/projects.ts';
import { appendToData, checkData, error } from '#/lib/utils/page.ts';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ params }) => {
  const slug = params.slug;
  const data = await loadProject(slug);
  const checked = checkData(data) as { res?: { data?: any[]; error?: unknown } };

  if (checked.res?.error || !checked.res?.data?.length) {
    throw error(404, 'Not found');
  }

  const project = checked.res.data[0];

  return appendToData(checked, {
    rest: `/projects/${slug}`,
    pageTitle: `${project.title} | andrei0x309`,
    pageDescription: project.short_description || `Project details for ${project.title}`
  });
};
