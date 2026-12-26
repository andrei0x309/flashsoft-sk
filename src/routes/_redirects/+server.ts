import fs from 'node:fs';
import type { RequestHandler } from './$types';

export const prerender = true;

export const GET: RequestHandler = () => {
  const content = fs.readFileSync('_redirects', 'utf8');

  return new Response(content, {
    headers: {
      'Cache-Control': 'max-age=0, s-maxage=3600',
      'Content-Type': 'text/plain'
    },
    status: 200
  });
};
