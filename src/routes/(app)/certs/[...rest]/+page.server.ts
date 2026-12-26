import { loadCert, loadCerts, loadFilteredCerts } from '#/lib/certs/certs.ts';
import { appendToData, checkData, error, extractPage } from '#/lib/utils/page.ts';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async (rest) => {
  const restPath = ('/certs/' + (rest.params.rest ?? '/')).replace('//', '/').replace(/\/$/, '');

  let pageText = '';

  if (!rest.params.rest) {
    const data = await loadCerts(1);
    return appendToData(checkData(data), {
      rest: restPath,
      pageTitle: 'Courses and Certs | flashsoft.eu',
      pageDescription: 'Courses and Certs from Linkedin, PluralSight, Udemy, Udacity, Coursera, Edx, Google, Microsoft, FCC.'
    });
  } else {
    const params = rest.params.rest.split('/');
    switch (params[0]) {
      case 'page':
      case 'filter': {
        const page = extractPage(rest.params.rest);

        if (page > 1) {
          pageText = 'Page ' + page;
        }
        let data: Awaited<ReturnType<typeof loadCerts>>;
        let pageTitle: string = '';
        let pageDescription: string = '';
        if (params[0] === 'filter') {
          const tag_ids = rest?.params?.rest
            .split('/tags/')[1]
            .split('/')
            .map((t) => Number(t))
            .filter((t) => !Number.isNaN(t));

          if (!tag_ids || tag_ids.length === 0) {
            throw error(404, 'Not found');
          }
          data = await loadFilteredCerts(page, tag_ids);
          pageTitle = `Courses and Certs | flashsoft.eu | Filter tag: ${tag_ids
            .slice(0, 3)
            .filter((e) => !!e)
            .join(' ')}${pageText}`;
          pageDescription = `Filter for courses and Certs from various places, Linkedin, PluralSight, Google, Microsoft, FCC, etc.${pageText}`;
        } else {
          data = await loadCerts(page);
          pageTitle = `Courses and Certs | flashsoft.eu${' | ' + pageText}`;
          pageDescription = `Courses and Certs from various places, Linkedin, PluralSight, Google, Microsoft, FCC, etc.${pageText}`;
        }
        return appendToData(checkData(data), {
          rest: restPath,
          pageTitle,
          pageDescription
        });
      }
      default: {
        throw error(404, 'Not found');
      }
    }
  }
};
