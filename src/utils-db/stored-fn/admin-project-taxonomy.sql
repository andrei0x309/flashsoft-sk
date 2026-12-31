-- Apply in the Supabase SQL editor before using project category and technology management.
create or replace function public.fsk_admin_taxonomy_save(kind text, item_id integer, item_name text, item_slug text, item_description text)
returns integer
language plpgsql
set search_path = public, pg_temp
as $$
declare saved_id integer;
begin
  if kind = 'categories' then
    if item_id is null then
      lock table fsk_prj_cat in exclusive mode;
      select coalesce(max(id), 0) + 1 into saved_id from fsk_prj_cat;
      insert into fsk_prj_cat (id, cat_name, slug, cat_description)
      values (saved_id, item_name, item_slug, item_description);
      perform setval(pg_get_serial_sequence('fsk_prj_cat', 'id'), greatest(saved_id, coalesce(pg_sequence_last_value(pg_get_serial_sequence('fsk_prj_cat', 'id')::regclass), 0)));
    else
      update fsk_prj_cat set cat_name = item_name, slug = item_slug, cat_description = item_description, updated_at = now()
      where id = item_id returning id into saved_id;
    end if;
  elsif kind = 'technologies' then
    if item_id is null then
      lock table fsk_prj_tech_type in exclusive mode;
      select coalesce(max(id), 0) + 1 into saved_id from fsk_prj_tech_type;
      insert into fsk_prj_tech_type (id, name, slug, description)
      values (saved_id, item_name, item_slug, nullif(item_description, ''));
      perform setval(pg_get_serial_sequence('fsk_prj_tech_type', 'id'), greatest(saved_id, coalesce(pg_sequence_last_value(pg_get_serial_sequence('fsk_prj_tech_type', 'id')::regclass), 0)));
    else
      update fsk_prj_tech_type set name = item_name, slug = item_slug, description = nullif(item_description, ''), updated_at = now()
      where id = item_id returning id into saved_id;
    end if;
  else
    raise exception 'Invalid kind';
  end if;
  if saved_id is null then raise exception 'Item not found'; end if;
  return saved_id;
end;
$$;

create or replace function public.fsk_admin_taxonomy_delete(kind text, item_id integer)
returns void
language plpgsql
set search_path = public, pg_temp
as $$
begin
  if kind = 'categories' then
    perform 1 from fsk_prj_cat where id = item_id for update;
    if not found then raise exception 'Item not found'; end if;
    if exists (select 1 from fsk_prj where cat_id = item_id) then
      raise exception 'Category is in use';
    end if;
    delete from fsk_prj_cat where id = item_id;
  elsif kind = 'technologies' then
    perform 1 from fsk_prj_tech_type where id = item_id for update;
    if not found then raise exception 'Item not found'; end if;
    if exists (select 1 from fsk_prj_techs where tech_id = item_id) then
      raise exception 'Technology is in use';
    end if;
    delete from fsk_prj_tech_type where id = item_id;
  else
    raise exception 'Invalid kind';
  end if;
end;
$$;

revoke all on function public.fsk_admin_taxonomy_save(text, integer, text, text, text) from public, anon, authenticated;
revoke all on function public.fsk_admin_taxonomy_delete(text, integer) from public, anon, authenticated;
grant execute on function public.fsk_admin_taxonomy_save(text, integer, text, text, text) to service_role;
grant execute on function public.fsk_admin_taxonomy_delete(text, integer) to service_role;
