-- Prompt Studio: ordered, editable text workflows and their run history.
-- Apply this migration in the Supabase project used by hello-world-admin.

create table if not exists public.prompt_chains (
  id uuid primary key default gen_random_uuid(),
  name text not null default 'Untitled chain',
  description text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.prompt_chains add column if not exists name text not null default 'Untitled chain';
alter table public.prompt_chains add column if not exists description text;
alter table public.prompt_chains add column if not exists created_at timestamptz not null default now();
alter table public.prompt_chains add column if not exists updated_at timestamptz not null default now();

create table if not exists public.prompt_chain_steps (
  id uuid primary key default gen_random_uuid(),
  prompt_chain_id uuid not null references public.prompt_chains(id) on delete cascade,
  step_order integer not null,
  name text not null default 'Step',
  prompt text not null default '',
  created_at timestamptz not null default now()
);

alter table public.prompt_chain_steps add column if not exists prompt_chain_id uuid references public.prompt_chains(id) on delete cascade;
alter table public.prompt_chain_steps add column if not exists step_order integer not null default 1;
alter table public.prompt_chain_steps add column if not exists name text not null default 'Step';
alter table public.prompt_chain_steps add column if not exists prompt text not null default '';
alter table public.prompt_chain_steps add column if not exists created_at timestamptz not null default now();

create table if not exists public.prompt_chain_runs (
  id uuid primary key default gen_random_uuid(),
  prompt_chain_id uuid not null references public.prompt_chains(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  input_text text not null,
  output_text text not null default '',
  step_outputs jsonb not null default '[]'::jsonb,
  generated_media jsonb,
  status text not null default 'completed' check (status in ('completed', 'failed')),
  created_at timestamptz not null default now()
);

alter table public.prompt_chain_runs add column if not exists generated_media jsonb;

create index if not exists prompt_chain_steps_order_idx on public.prompt_chain_steps(prompt_chain_id, step_order);
create index if not exists prompt_chain_runs_chain_created_idx on public.prompt_chain_runs(prompt_chain_id, created_at desc);

create or replace function public.is_superadmin()
returns boolean
language sql stable security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.profiles p
    where p.id = (select auth.uid()) and p.is_superadmin is true
  );
$$;
revoke all on function public.is_superadmin() from public;
grant execute on function public.is_superadmin() to authenticated;

alter table public.prompt_chains enable row level security;
alter table public.prompt_chain_steps enable row level security;
alter table public.prompt_chain_runs enable row level security;

-- Remove legacy policies on these prompt-chain tables so no broader admin policy
-- can grant access to a non-superadmin through PostgreSQL's permissive OR rules.
do $$
declare
  existing_policy record;
begin
  for existing_policy in
    select schemaname, tablename, policyname
    from pg_policies
    where schemaname = 'public'
      and tablename in ('prompt_chains', 'prompt_chain_steps', 'prompt_chain_runs')
  loop
    execute format('drop policy %I on %I.%I', existing_policy.policyname, existing_policy.schemaname, existing_policy.tablename);
  end loop;
end;
$$;

drop policy if exists "Superadmins manage prompt chains" on public.prompt_chains;
create policy "Superadmins manage prompt chains" on public.prompt_chains
  for all to authenticated using ((select public.is_superadmin())) with check ((select public.is_superadmin()));

drop policy if exists "Superadmins manage prompt chain steps" on public.prompt_chain_steps;
create policy "Superadmins manage prompt chain steps" on public.prompt_chain_steps
  for all to authenticated using ((select public.is_superadmin())) with check ((select public.is_superadmin()));

drop policy if exists "Superadmins manage prompt chain runs" on public.prompt_chain_runs;
create policy "Superadmins manage prompt chain runs" on public.prompt_chain_runs
  for all to authenticated using ((select public.is_superadmin())) with check ((select public.is_superadmin()));

grant select, insert, update, delete on public.prompt_chains to authenticated;
grant select, insert, update, delete on public.prompt_chain_steps to authenticated;
grant select, insert on public.prompt_chain_runs to authenticated;

create or replace function public.reorder_prompt_chain_steps(p_chain_id uuid, p_step_ids uuid[])
returns void
language plpgsql security invoker
set search_path = ''
as $$
declare
  expected_count integer;
  supplied_count integer;
begin
  if not (select public.is_superadmin()) then
    raise exception 'Superadmin access required';
  end if;
  select count(*) into expected_count from public.prompt_chain_steps where prompt_chain_id = p_chain_id;
  select count(distinct id) into supplied_count from unnest(p_step_ids) as supplied(id);
  if expected_count <> supplied_count or exists (
    select 1 from unnest(p_step_ids) supplied(id)
    left join public.prompt_chain_steps s on s.id = supplied.id and s.prompt_chain_id = p_chain_id
    where s.id is null
  ) then
    raise exception 'Step list must contain every step in this chain exactly once';
  end if;
  update public.prompt_chain_steps set step_order = -step_order where prompt_chain_id = p_chain_id;
  update public.prompt_chain_steps s set step_order = ordered.ordinality::integer
  from unnest(p_step_ids) with ordinality as ordered(id, ordinality)
  where s.id = ordered.id and s.prompt_chain_id = p_chain_id;
end;
$$;
revoke all on function public.reorder_prompt_chain_steps(uuid, uuid[]) from public;
grant execute on function public.reorder_prompt_chain_steps(uuid, uuid[]) to authenticated;
