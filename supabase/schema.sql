create extension if not exists pgcrypto;

do $$
begin
  if not exists (select 1 from pg_type where typname = 'user_role') then
    create type user_role as enum ('Admin', 'Foreman', 'Worker', 'Sales');
  end if;
  alter type user_role add value if not exists 'Sales';

  if not exists (select 1 from pg_type where typname = 'classification_type') then
    create type classification_type as enum ('Percentage', 'Flat Item', 'Item');
  end if;
  alter type classification_type add value if not exists 'Item';

  if not exists (select 1 from pg_type where typname = 'job_status') then
    create type job_status as enum ('Completed', 'Pending', 'Not Completed');
  end if;
  alter type job_status add value if not exists 'Not Completed';
end $$;

create table if not exists public.users (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  role user_role not null,
  base_hourly_rate numeric(10, 2) not null default 0 check (base_hourly_rate >= 0),
  magic_link_hash text not null unique default encode(gen_random_bytes(24), 'hex'),
  created_at timestamptz not null default timezone('utc', now())
);

create table if not exists public.classifications (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  type classification_type not null,
  rate numeric(10, 2) not null check (rate >= 0),
  created_at timestamptz not null default timezone('utc', now())
);

create table if not exists public.jobs (
  id uuid primary key default gen_random_uuid(),
  housecall_pro_id text,
  title text not null,
  foreman_id uuid not null references public.users(id) on delete restrict,
  date date not null,
  total_collected_revenue numeric(12, 2) not null default 0 check (total_collected_revenue >= 0),
  budget numeric(12, 2) not null default 0 check (budget >= 0),
  status job_status not null default 'Pending',
  deductions numeric(12, 2) not null default 0 check (deductions >= 0),
  labor_hours numeric(10, 2) not null default 0 check (labor_hours >= 0),
  non_revenue_pay numeric(12, 2) not null default 0 check (non_revenue_pay >= 0),
  created_at timestamptz not null default timezone('utc', now())
);

create table if not exists public.job_workers (
  job_id uuid not null references public.jobs(id) on delete cascade,
  user_id uuid not null references public.users(id) on delete cascade,
  hours_worked numeric(10, 2) check (hours_worked is null or hours_worked >= 0),
  created_at timestamptz not null default timezone('utc', now()),
  primary key (job_id, user_id)
);

create table if not exists public.job_classifications (
  job_id uuid not null references public.jobs(id) on delete cascade,
  classification_id uuid not null references public.classifications(id) on delete restrict,
  created_at timestamptz not null default timezone('utc', now()),
  primary key (job_id, classification_id)
);

create index if not exists idx_users_role on public.users(role);
create index if not exists idx_jobs_date on public.jobs(date);
create index if not exists idx_jobs_status on public.jobs(status);
create index if not exists idx_jobs_foreman_id on public.jobs(foreman_id);
create unique index if not exists idx_jobs_housecall_pro_id_unique
  on public.jobs(housecall_pro_id)
  where housecall_pro_id is not null;
create index if not exists idx_job_workers_user_id on public.job_workers(user_id);
create index if not exists idx_job_classifications_classification_id on public.job_classifications(classification_id);
