-- Superadmin CRUD tables for AI examples, LLM configuration and signup allowlists.
-- These tables contain provider configuration metadata only. Store API keys as
-- Vercel environment variables; never put provider secret values in these rows.

create table if not exists public.ai_generation_examples (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  prompt text not null,
  expected_output text,
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists public.llm_providers (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  slug text not null unique,
  base_url text,
  api_key_env text not null,
  settings jsonb not null default '{}'::jsonb,
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists public.llm_models (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  provider_id text,
  model_id text not null,
  description text,
  default_parameters jsonb not null default '{}'::jsonb,
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists public.allowed_signup_domains (
  id uuid primary key default gen_random_uuid(),
  domain text not null unique,
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists public.whitelisted_emails (
  id uuid primary key default gen_random_uuid(),
  email text not null unique,
  note text,
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

-- Add the fields used by the admin screens when one of these tables already
-- exists in the project but was created with a partial schema.
alter table public.ai_generation_examples add column if not exists name text not null default 'Untitled example';
alter table public.ai_generation_examples add column if not exists prompt text not null default '';
alter table public.ai_generation_examples add column if not exists expected_output text;
alter table public.ai_generation_examples add column if not exists is_active boolean not null default true;
alter table public.ai_generation_examples add column if not exists created_at timestamptz not null default now();

alter table public.llm_providers add column if not exists name text not null default 'Provider';
alter table public.llm_providers add column if not exists slug text not null default 'provider';
alter table public.llm_providers add column if not exists base_url text;
alter table public.llm_providers add column if not exists api_key_env text not null default '';
alter table public.llm_providers add column if not exists settings jsonb not null default '{}'::jsonb;
alter table public.llm_providers add column if not exists is_active boolean not null default true;
alter table public.llm_providers add column if not exists created_at timestamptz not null default now();

alter table public.llm_models add column if not exists name text not null default 'Model';
alter table public.llm_models add column if not exists provider_id text;
alter table public.llm_models add column if not exists model_id text not null default '';
alter table public.llm_models add column if not exists description text;
alter table public.llm_models add column if not exists default_parameters jsonb not null default '{}'::jsonb;
alter table public.llm_models add column if not exists is_active boolean not null default true;
alter table public.llm_models add column if not exists created_at timestamptz not null default now();

alter table public.allowed_signup_domains add column if not exists domain text not null default '';
alter table public.allowed_signup_domains add column if not exists is_active boolean not null default true;
alter table public.allowed_signup_domains add column if not exists created_at timestamptz not null default now();

alter table public.whitelisted_emails add column if not exists email text not null default '';
alter table public.whitelisted_emails add column if not exists note text;
alter table public.whitelisted_emails add column if not exists is_active boolean not null default true;
alter table public.whitelisted_emails add column if not exists created_at timestamptz not null default now();

create index if not exists llm_models_provider_idx on public.llm_models(provider_id);

alter table public.ai_generation_examples enable row level security;
alter table public.llm_providers enable row level security;
alter table public.llm_models enable row level security;
alter table public.allowed_signup_domains enable row level security;
alter table public.whitelisted_emails enable row level security;

do $$
declare
  existing_policy record;
begin
  for existing_policy in
    select schemaname, tablename, policyname
    from pg_policies
    where schemaname = 'public'
      and tablename in ('ai_generation_examples', 'llm_providers', 'llm_models', 'allowed_signup_domains', 'whitelisted_emails')
  loop
    execute format('drop policy %I on %I.%I', existing_policy.policyname, existing_policy.schemaname, existing_policy.tablename);
  end loop;
end;
$$;

create policy "Superadmins manage AI generation examples" on public.ai_generation_examples
  for all to authenticated using ((select public.is_superadmin())) with check ((select public.is_superadmin()));
create policy "Superadmins manage LLM providers" on public.llm_providers
  for all to authenticated using ((select public.is_superadmin())) with check ((select public.is_superadmin()));
create policy "Superadmins manage LLM models" on public.llm_models
  for all to authenticated using ((select public.is_superadmin())) with check ((select public.is_superadmin()));
create policy "Superadmins manage allowed signup domains" on public.allowed_signup_domains
  for all to authenticated using ((select public.is_superadmin())) with check ((select public.is_superadmin()));
create policy "Superadmins manage whitelisted emails" on public.whitelisted_emails
  for all to authenticated using ((select public.is_superadmin())) with check ((select public.is_superadmin()));

grant select, insert, update, delete on public.ai_generation_examples to authenticated;
grant select, insert, update, delete on public.llm_providers to authenticated;
grant select, insert, update, delete on public.llm_models to authenticated;
grant select, insert, update, delete on public.allowed_signup_domains to authenticated;
grant select, insert, update, delete on public.whitelisted_emails to authenticated;
