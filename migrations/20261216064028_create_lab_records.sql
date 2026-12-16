-- Public lab records for Explorer, Arena, Evidence, and Security Lab.
-- Buddy session authorizes publishes on the Next server (service_role).
-- Anonymous visitors may only read rows marked public.

create table public.lab_records (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  kind text not null check (kind in ('report', 'arena', 'evidence', 'security')),
  title text not null,
  summary text not null default '',
  payload jsonb not null default '{}'::jsonb,
  source_task_id text,
  source_execution_id text,
  source_namespace text,
  publisher_label text not null default '',
  is_public boolean not null default true,
  published_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index lab_records_kind_published_idx
  on public.lab_records (kind, published_at desc);

create index lab_records_public_idx
  on public.lab_records (is_public, published_at desc)
  where is_public;

alter table public.lab_records enable row level security;

create policy "lab_records_select_public" on public.lab_records
  for select
  to anon, authenticated
  using (is_public = true);

-- No insert/update/delete for anon or authenticated.
-- Next.js writes with service_role after a Buddy session check.

grant select on public.lab_records to anon, authenticated;
