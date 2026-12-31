-- Apply once using the Supabase SQL editor. Only the server's service role may call these functions.
create table if not exists public.fsk_admin_login_attempts (
  client_hash text primary key,
  attempts integer not null,
  expires_at timestamptz not null
);
revoke all on public.fsk_admin_login_attempts from public, anon, authenticated;
alter table public.fsk_admin_login_attempts enable row level security;
grant select, insert, update, delete on public.fsk_admin_login_attempts to service_role;

create or replace function public.fsk_admin_login_attempt(client text)
returns boolean
language plpgsql
set search_path = public, pg_temp
as $$
declare attempt_count integer;
begin
  delete from fsk_admin_login_attempts where expires_at < now();
  insert into fsk_admin_login_attempts (client_hash, attempts, expires_at)
  values (client, 1, now() + interval '15 minutes')
  on conflict (client_hash) do update set attempts = fsk_admin_login_attempts.attempts + 1
  returning attempts into attempt_count;
  return attempt_count <= 5;
end;
$$;
revoke all on function public.fsk_admin_login_attempt(text) from public, anon, authenticated;
grant execute on function public.fsk_admin_login_attempt(text) to service_role;

create or replace function public.fsk_admin_save(kind text, item_id integer, record jsonb, relation_ids integer[])
returns integer
language plpgsql
set search_path = public, pg_temp
as $$
declare saved_id integer;
begin
  if kind = 'projects' then
    if item_id is null then
      lock table fsk_prj in exclusive mode;
      select coalesce(max(id), 0) + 1 into saved_id from fsk_prj;
      insert into fsk_prj (id, title, slug, cat_id, weight, short_description, feature_image, open_source, status, creation_date, links, screen_pics, og_image, mega, youtube)
      values (saved_id, record->>'title', record->>'slug', (record->>'cat_id')::integer, (record->>'weight')::integer, record->>'short_description', record->>'feature_image', (record->>'open_source')::boolean, record->>'status', (record->>'creation_date')::date, record->'links', record->'screen_pics', record->>'og_image', record->>'mega', record->>'youtube');
    else
      update fsk_prj set title = record->>'title', slug = record->>'slug', cat_id = (record->>'cat_id')::integer, weight = (record->>'weight')::integer, short_description = record->>'short_description', feature_image = record->>'feature_image', open_source = (record->>'open_source')::boolean, status = record->>'status', creation_date = (record->>'creation_date')::date, links = record->'links', screen_pics = record->'screen_pics', og_image = record->>'og_image', mega = record->>'mega', youtube = record->>'youtube', updated_at = now()
      where id = item_id returning id into saved_id;
      if saved_id is null then raise exception 'Project not found'; end if;
      delete from fsk_prj_techs where prj_id = saved_id;
    end if;
    insert into fsk_prj_techs (prj_id, tech_id) select saved_id, unnest(relation_ids);
  elsif kind = 'certs' then
    perform pg_advisory_xact_lock(1743309);
    if exists (select 1 from fsk_cert where cert_slug = record->>'cert_slug' and (item_id is null or id <> item_id)) then
      raise exception 'Certificate slug already exists';
    end if;
    if item_id is null then
      lock table fsk_cert in exclusive mode;
      select coalesce(max(id), 0) + 1 into saved_id from fsk_cert;
      insert into fsk_cert (id, cert_name, cert_slug, cat_id, weight, cert_file_name, cert_description, cert_feature_image, cert_instructor, created_at)
      values (saved_id, record->>'cert_name', record->>'cert_slug', (record->>'cat_id')::integer, (record->>'weight')::integer, record->>'cert_file_name', record->>'cert_description', record->>'cert_feature_image', record->>'cert_instructor', now());
      perform setval(pg_get_serial_sequence('fsk_cert', 'id'), greatest(saved_id, coalesce(pg_sequence_last_value(pg_get_serial_sequence('fsk_cert', 'id')::regclass), 0)));
    else
      update fsk_cert set cert_name = record->>'cert_name', cert_slug = record->>'cert_slug', cat_id = (record->>'cat_id')::integer, weight = (record->>'weight')::integer, cert_file_name = record->>'cert_file_name', cert_description = record->>'cert_description', cert_feature_image = record->>'cert_feature_image', cert_instructor = record->>'cert_instructor', updated_at = now()
      where id = item_id returning id into saved_id;
      if saved_id is null then raise exception 'Certificate not found'; end if;
      delete from fsk_cert_tags where cert_id = saved_id;
    end if;
    insert into fsk_cert_tags (cert_id, tag_id) select saved_id, unnest(relation_ids);
    update fsk_cert_tag_type t set count = (select count(*) from fsk_cert_tags where tag_id = t.id);
  else
    raise exception 'Invalid kind';
  end if;
  return saved_id;
end;
$$;

create or replace function public.fsk_admin_delete(kind text, item_id integer)
returns void
language plpgsql
set search_path = public, pg_temp
as $$
begin
  if kind = 'projects' then
    delete from fsk_prj_techs where prj_id = item_id;
    delete from fsk_prj where id = item_id;
    if not found then raise exception 'Project not found'; end if;
  elsif kind = 'certs' then
    perform pg_advisory_xact_lock(1743309);
    delete from fsk_cert_tags where cert_id = item_id;
    delete from fsk_cert where id = item_id;
    if not found then raise exception 'Certificate not found'; end if;
    update fsk_cert_tag_type t set count = (select count(*) from fsk_cert_tags where tag_id = t.id);
  else
    raise exception 'Invalid kind';
  end if;
end;
$$;

revoke all on function public.fsk_admin_save(text, integer, jsonb, integer[]) from public, anon, authenticated;
revoke all on function public.fsk_admin_delete(text, integer) from public, anon, authenticated;
grant execute on function public.fsk_admin_save(text, integer, jsonb, integer[]) to service_role;
grant execute on function public.fsk_admin_delete(text, integer) to service_role;
