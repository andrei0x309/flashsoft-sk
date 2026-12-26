import { supabase } from '#/lib/db-client/supaClientFS.ts';

const CERT_PATH = 'certs';
const PROJECT_PATH = 'projects';

export const generatePaths = async () => {
  const paths = [];

  // Run all database reads in a single parallel batch
  const [
    certsRes,
    topTagCountsRes,
    projectsRes,
    categoriesRes,
    techsRes,
    prjTechLinksRes
  ] = await Promise.all([
    supabase.from('fsk_cert').select('id, cert_slug'),
    supabase.from('fsk_cert_tag_type').select('id, count').in('id', [4, 9, 31]),
    supabase.from('fsk_prj').select('id, slug, cat_id'),
    supabase.from('fsk_prj_cat').select('id, slug'),
    supabase.from('fsk_prj_tech_type').select('id, slug'),
    supabase.from('fsk_prj_techs').select('tech_id')
  ]);

  const certs = certsRes.data ?? [];
  const projects = projectsRes.data ?? [];
  const categories = categoriesRes.data ?? [];
  const techs = techsRes.data ?? [];
  const prjTechLinks = prjTechLinksRes.data ?? [];

  // Front page
  paths.push({
    url: '/',
    priority: '1.0',
    changefreq: 'weekly'
  });

  // Certs main
  paths.push({
    url: CERT_PATH,
    priority: '0.7'
  });

  // Single certs
  for (const cert of certs) {
    paths.push({
      url: `${CERT_PATH}/view/${cert.cert_slug}`,
      priority: '0.6'
    });
  }

  // Cert pagination pages
  const certTotalPages = Math.ceil(certs.length / 9);
  for (let i = 1; i <= certTotalPages; i++) {
    paths.push({
      url: `${CERT_PATH}/page/${i}`,
      priority: '0.5'
    });
  }

  // Top 3 cert tags (uses the precomputed `count` column on fsk_cert_tag_type)
  for (const tag of topTagCountsRes.data ?? []) {
    const tagTotalPages = Math.ceil((tag.count ?? 0) / 9);
    for (let i = 1; i <= tagTotalPages; i++) {
      paths.push({
        url: `${CERT_PATH}/filter/tags/${tag.id}/tags/page/${i}`,
        priority: '0.5'
      });
    }
  }

  // Projects main
  paths.push({
    url: PROJECT_PATH,
    priority: '0.9'
  });

  // Single projects + tally category counts in memory
  const catCounts = new Map<number, number>();
  for (const project of projects) {
    paths.push({
      url: `${PROJECT_PATH}/view/${project.slug}`,
      priority: '0.8'
    });

    if (project.cat_id) {
      catCounts.set(project.cat_id, (catCounts.get(project.cat_id) ?? 0) + 1);
    }
  }

  // Categories & paginated category pages
  for (const category of categories) {
    paths.push({
      url: `${PROJECT_PATH}/category/${category.slug}`,
      priority: '0.7'
    });

    const catTotalPages = Math.ceil((catCounts.get(category.id) ?? 0) / 12);
    for (let i = 2; i <= catTotalPages; i++) {
      paths.push({
        url: `${PROJECT_PATH}/category/${category.slug}/page/${i}`,
        priority: '0.5'
      });
    }
  }

  // Tally technology counts in memory
  const techCounts = new Map<number, number>();
  for (const link of prjTechLinks) {
    techCounts.set(link.tech_id, (techCounts.get(link.tech_id) ?? 0) + 1);
  }

  // Technologies & paginated technology pages
  for (const tech of techs) {
    paths.push({
      url: `${PROJECT_PATH}/technology/${tech.slug}`,
      priority: '0.6'
    });

    const techTotalPages = Math.ceil((techCounts.get(tech.id) ?? 0) / 12);
    for (let i = 2; i <= techTotalPages; i++) {
      paths.push({
        url: `${PROJECT_PATH}/technology/${tech.slug}/page/${i}`,
        priority: '0.5'
      });
    }
  }

  // Default project pagination pages
  const prjTotalPages = Math.ceil(projects.length / 12);
  for (let i = 1; i <= prjTotalPages; i++) {
    paths.push({
      url: `${PROJECT_PATH}/page/${i}`,
      priority: '0.5'
    });
  }

  return paths;
};
