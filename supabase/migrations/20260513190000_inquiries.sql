create extension if not exists pgcrypto;

create table if not exists public.inquiries (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  name text not null,
  contact text not null,
  work text not null,
  needs text[] not null default '{}',
  pages text,
  timing text not null,
  reference_url text,
  message text,
  consent boolean not null default false
);

alter table public.inquiries enable row level security;

drop policy if exists "anon insert inquiries" on public.inquiries;

create policy "anon insert inquiries"
  on public.inquiries
  for insert
  to anon
  with check (consent = true);

grant usage on schema public to anon, authenticated;
grant insert on table public.inquiries to anon, authenticated;
grant select on table public.inquiries to authenticated;

create or replace function public.binder_open()
returns boolean
language sql
stable
as $$
  select lower(coalesce(auth.jwt() ->> 'email', '')) in (
    'amoszimi@naver.com'
  );
$$;

drop policy if exists "binder read inquiries" on public.inquiries;
drop policy if exists "admin read inquiries" on public.inquiries;

create policy "binder read inquiries"
  on public.inquiries
  for select
  to authenticated
  using (public.binder_open());

notify pgrst, 'reload schema';
