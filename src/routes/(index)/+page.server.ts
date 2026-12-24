import { error } from '@sveltejs/kit';
import { load as cheerioLoad } from 'cheerio/slim';
import { supabase } from '#/lib/db-client/supaClientFS.ts';
import type { PageServerLoad } from './$types';

const CACHE_TTL_MS = 1000 * 60 * 60 * 6; // 6 hours

const prepareHtml = (html: string) => {
  let graph = '';
  let activity = '';
  const githubHtml = cheerioLoad(html);
  const githubGraph = githubHtml('.graph-before-activity-overview');
  const githubActivity = githubHtml('#user-activity-overview');

  if (githubGraph.length > 0) {
    // remove 'How we count contributions
    githubGraph.find('.Link--muted').remove();
    // add h2
    githubHtml('h2').prependTo(githubGraph);

    graph = githubGraph.html() as string;
  } else {
    return '';
  }

  if (githubActivity.length > 0) {
    // remove . js-activity-overview-graph-container
    githubActivity.find('.js-activity-overview-graph-container').remove();
    // remove .js-org-filter-links-container
    githubActivity.find('.js-org-filter-links-container').remove();
    activity = githubActivity.html() as string;
  }

  return activity ? `${graph}|||${activity}` : graph;
};

const updateContributions = async () => {
  const response = await fetch('https://github.com/users/andrei0x309/contributions');
  if (!response.ok) {
    throw new Error(`GitHub fetch failed with status ${response.status}`);
  }

  const rawHtml = await response.text();
  const html = prepareHtml(rawHtml);
  const updated_at = new Date().toISOString();

  if (html) {
    const { error: dbError } = await supabase
      .from('fsk_github_contributions')
      .upsert({ id: 1, html, updated_at });

    if (dbError) {
      console.error('Failed to save GitHub contributions to Supabase:', dbError);
    }
  }

  return { html, updated_at };
};

export const load: PageServerLoad = async () => {
  try {
    const res = await supabase
      .from('fsk_github_contributions')
      .select('html, updated_at')
      .eq('id', 1);

    const updated_at = res.data?.[0]?.updated_at;
    let html = res.data?.[0]?.html;

    const hasValidCache = Boolean(html && html !== '');
    const isExpired = !updated_at || Date.now() - new Date(updated_at).getTime() > CACHE_TTL_MS;

    if (!hasValidCache || isExpired) {
      try {
        const fresh = await updateContributions();
        if (fresh.html) {
          html = fresh.html;
        }
      } catch (fetchErr) {
        console.error('Error updating GitHub contributions:', fetchErr);
        // Fall back to existing cached HTML if GitHub fails
        if (!hasValidCache) {
          throw fetchErr;
        }
      }
    }

    return {
      html: html && html !== '' ? html : ''
    };
  } catch (e) {
    console.error(e);
    error(500, 'Internal Server Error');
  }
};