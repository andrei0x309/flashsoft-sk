// import { error } from '@sveltejs/kit';
import { supabase } from '#/lib/db-client/supaClientFS.ts';
import type { RequestHandler } from './$types';

export const GET: RequestHandler = async ({ url }) => {
  let page = Number(url.searchParams.get('page') ?? 1);
  if (page < 1) {
    page = 1;
  }

  try {
    const countDb = supabase.from('fsk_prj').select('*', { count: 'exact', head: true });

    const resDb = supabase
      .from('fsk_prj')
      .select(`
    *,
    cat:fsk_prj_cat(
        cat_name
    ),
    techs:fsk_prj_tech_type!inner(
        id,
        name
    )
    `)
      .range((page - 1) * 4, page * 4 - 1);

    const [count, res] = await Promise.all([countDb, resDb]);
    
    const totalPages = Math.ceil((count?.count ?? 0) / 4);
    (res as unknown as { page: number }).page = page;
    (res as unknown as { totalPages: number }).totalPages = totalPages;

    if (page > totalPages && totalPages > 0) {
      return Response.json({ error: 'Not found' }, { status: 404 });
    }

    return Response.json(res);
  } catch (e) {
    console.error(e);
    return Response.json({ error: 'Internal Server Error' }, { status: 500 });
  }
};
