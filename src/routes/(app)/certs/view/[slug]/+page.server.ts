import { loadCert } from '#/lib/certs/certs.ts';
import { appendToData, checkData, error } from '#/lib/utils/page.ts';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async (rest) => {
  if (!rest.params?.slug) {
    throw error(404, 'Not found');
  }

  const slug = rest.params.slug;
  const data = await loadCert(slug);
  const checked = checkData(data) as { res?: { data?: any[]; error?: unknown } };

  const cert = checked.res?.data?.[0];
  if (checked.res?.error || !cert?.id) {
    throw error(404, 'Not found');
  }

  const certName = checked?.res?.data?.[0]?.cert_name;
  const certDescription = checked?.res?.data?.[0]?.cert_description;

  return appendToData(checked, {
    pageTitle: certName ? `${certName} | flashsoft.eu` : 'Courses and Certs | flashsoft.eu',
    pageDescription: certDescription || `Course details ${certName ? 'for ' + certName : ''}`
  });
};
