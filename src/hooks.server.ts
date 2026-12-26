import type { Handle, HandleServerError } from '@sveltejs/kit/hooks';
import { config } from '#/lib/config/config.ts';

export const handle = (({ event, resolve }) => {
  const hostname = event.request.headers.get('host') || '';

  if (hostname.startsWith('www.') || ['fsk.netlify.app', 'andrei0x309.is-a.dev'].includes(hostname)) {
    const targetUrl = new URL(event.url.pathname + event.url.search, config.baseSiteUrl);

    return new Response(null, {
      status: 301,
      headers: {
        Location: targetUrl.toString(),
        // Cache at Netlify's edge CDN for 1 month (30 days = 2,592,000 seconds)
        'Netlify-CDN-Cache-Control': 'public, max-age=2592000, durable',
        // Cache in browsers/downstream proxies for 1 day (86,400 seconds)
        'Cache-Control': 'public, max-age=86400'
      }
    });
  }

  return resolve(event);
}) satisfies Handle;

export const handleError: HandleServerError = ({ kind, error, event }) => {
  // In SvelteKit 3, missing routes have kind === 'framework' and status 404.
  // App-thrown 404s (via error(404)) have kind === 'app'.
  if (kind === 'framework' && error.status === 404) {
    console.warn(`404 Not Found: ${event.url.pathname}`);
    return; // Returning nothing preserves SvelteKit 3's default { status: 404, message: 'Not found' }
  }

  if (kind === 'unknown') {
    console.error(`Server error on ${event.url.pathname}:`, error);
  }
};
