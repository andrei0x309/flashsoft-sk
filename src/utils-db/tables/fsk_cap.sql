create table public.fsk_cap (
  key text primary key,
  type text not null check (type in ('challenge', 'token')),
  payload jsonb null,
  expires_at bigint not null
) TABLESPACE pg_default;

create index idx_fsk_cap_expires on public.fsk_cap (expires_at);
