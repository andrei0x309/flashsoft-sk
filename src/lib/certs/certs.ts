import { supabase } from '#/lib/db-client/supaClientFS.ts';
import { optionalChain } from '#/lib/utils/index.ts';

type SupaClient = typeof supabase;
type PostgesQueryBuilder = ReturnType<SupaClient['from']>;
type PostgesQueryBuilderSelect = ReturnType<PostgesQueryBuilder['select']>;

export const loadFilteredCerts = async (page = 1, tag_ids: number[]) => {
  try {
    const res = await supabase
      .from('fsk_cert')
      .select(
        `
        id,
        cert_name,
        cert_description,
        cert_file_name,
        cert_feature_image,
        cert_slug,
        weight,
        cat:fsk_cert_cat(
          cat_name,
          cat_icon_name
        ),
        tags:fsk_cert_tag_type!inner(
          id,
          name
        )
        `,
        { count: 'exact' }
      )
      .in('fsk_cert_tag_type.id', tag_ids)
      .order('weight', { ascending: false, nullsFirst: false })
      .order('id', { ascending: false })
      .range((page - 1) * 9, page * 9 - 1);

    if (res.error) return null;

    const totalPages = Math.ceil((res.count ?? 0) / 9);
    if (page > totalPages && totalPages > 0) {
      return -1;
    }

    (res as unknown as { page: number }).page = page;
    (res as unknown as { totalPages: number }).totalPages = totalPages;
    (res as unknown as { tag_ids: number[] }).tag_ids = tag_ids;

    return { res };
  } catch (e) {
    console.error(e);
    return null;
  }
};


export const loadCerts = async (page: number, search = false, searchTerms: string[] = []) => {
  try {
    const countDb = optionalChain(supabase.from('fsk_cert').select('*', { count: 'exact', head: true }))
      .if(search, (chain: PostgesQueryBuilderSelect) => chain.or(searchTerms.map((t) => `cert_name.ilike.%${t}%,cert_description.ilike.%${t}%`).join(',')))
      .end();

    const resDb = optionalChain(
      supabase.from('fsk_cert').select(`
  id,
  cert_name,
  cert_file_name,
  cert_description,
  cert_feature_image,
  cert_slug,
  weight,
  cat:fsk_cert_cat(
      cat_name,
      cat_icon_name
  ),
  tags:fsk_cert_tag_type!inner(
      id,
      name
  )
  `)
    )
      .if(search, (chain: PostgesQueryBuilderSelect) => chain.or(searchTerms.map((t) => `cert_name.ilike.%${t}%,cert_description.ilike.%${t}%`).join(',')))
      .end()
      .order('weight', { ascending: false, nullsFirst: false })
      .order('id', { ascending: false })
      .range((page - 1) * 9, page * 9 - 1);

    const [count, res] = await Promise.all([countDb, resDb]);

    (res as unknown as { page: number }).page = page;
    (res as unknown as { totalPages: number }).totalPages = Math.ceil((count?.count ?? 0) / 9);

    if (page > (res as unknown as { totalPages: number }).totalPages) {
      return -1;
    }

    return {
      res
    };
  } catch (e) {
    return null;
  }
};

export const loadCert = async (slug: string) => {
  try {
    const res = await supabase
      .from('fsk_cert')
      .select(`
      id,
      cert_name,
      cert_file_name,
      cert_description,
      cert_feature_image,
      cert_slug,
      weight,
      cat:fsk_cert_cat(
          cat_name,
          cat_icon_name
      ),
      tags:fsk_cert_tag_type!inner(
          id,
          name
      )
      `)
      .eq('cert_slug', slug)
      .limit(1);
    const { data, error } = res;
    if (error) {
      return null;
    }
    if (data?.length === 0) {
      return -1;
    }

    return {
      res
    };
  } catch (e) {
    return null;
  }
};
