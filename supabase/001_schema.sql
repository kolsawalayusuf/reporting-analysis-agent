create extension if not exists "pgcrypto";

create type public.user_role as enum ('admin', 'manager', 'viewer');
create type public.uploaded_file_status as enum ('uploaded', 'processing', 'processed', 'failed');
create type public.processed_report_status as enum ('pending', 'processing', 'completed', 'failed');

create table public.businesses (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  slug text not null unique,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.user_profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  business_id uuid not null references public.businesses(id) on delete restrict,
  role public.user_role not null default 'viewer',
  full_name text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.uploaded_files (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses(id) on delete cascade,
  uploaded_by uuid not null references auth.users(id) on delete restrict,
  storage_bucket text not null default 'private-report-uploads',
  storage_path text not null,
  original_filename text not null,
  content_type text,
  file_size_bytes bigint,
  status public.uploaded_file_status not null default 'uploaded',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (storage_bucket, storage_path)
);

create table public.processed_reports (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses(id) on delete cascade,
  uploaded_file_id uuid not null references public.uploaded_files(id) on delete cascade,
  title text not null,
  status public.processed_report_status not null default 'pending',
  processed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.report_metrics (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses(id) on delete cascade,
  processed_report_id uuid not null references public.processed_reports(id) on delete cascade,
  metric_key text not null,
  metric_label text not null,
  metric_value numeric,
  unit text,
  created_at timestamptz not null default now()
);

create table public.report_charts (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses(id) on delete cascade,
  processed_report_id uuid not null references public.processed_reports(id) on delete cascade,
  chart_type text not null,
  title text not null,
  config jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create table public.report_insights (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses(id) on delete cascade,
  processed_report_id uuid not null references public.processed_reports(id) on delete cascade,
  insight_type text not null,
  title text not null,
  body text not null,
  created_at timestamptz not null default now()
);

create table public.audit_logs (
  id uuid primary key default gen_random_uuid(),
  business_id uuid references public.businesses(id) on delete cascade,
  actor_user_id uuid references auth.users(id) on delete set null,
  action text not null,
  entity_type text,
  entity_id uuid,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create index user_profiles_business_id_idx on public.user_profiles(business_id);
create index uploaded_files_business_id_idx on public.uploaded_files(business_id);
create index processed_reports_business_id_idx on public.processed_reports(business_id);
create index report_metrics_report_id_idx on public.report_metrics(processed_report_id);
create index report_charts_report_id_idx on public.report_charts(processed_report_id);
create index report_insights_report_id_idx on public.report_insights(processed_report_id);
create index audit_logs_business_id_idx on public.audit_logs(business_id);

alter table public.businesses enable row level security;
alter table public.user_profiles enable row level security;
alter table public.uploaded_files enable row level security;
alter table public.processed_reports enable row level security;
alter table public.report_metrics enable row level security;
alter table public.report_charts enable row level security;
alter table public.report_insights enable row level security;
alter table public.audit_logs enable row level security;
