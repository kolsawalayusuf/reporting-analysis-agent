create table if not exists public.report_analysis_outputs (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses(id) on delete cascade,
  uploaded_file_id uuid not null references public.uploaded_files(id) on delete cascade,
  generated_by uuid not null references auth.users(id) on delete restrict,
  output_type text not null check (
    output_type in (
      'executive_summary_generated',
      'report_question_answered',
      'dashboard_generated'
    )
  ),
  prompt text,
  output jsonb not null,
  created_at timestamptz not null default now()
);

create index if not exists report_analysis_outputs_business_id_idx
  on public.report_analysis_outputs(business_id);

create index if not exists report_analysis_outputs_uploaded_file_id_idx
  on public.report_analysis_outputs(uploaded_file_id);

alter table public.report_analysis_outputs enable row level security;

create policy "Users can read report analysis outputs in their business"
on public.report_analysis_outputs for select
to authenticated
using (business_id = public.current_business_id());

create policy "Users can create report analysis outputs in their business"
on public.report_analysis_outputs for insert
to authenticated
with check (
  business_id = public.current_business_id()
  and generated_by = auth.uid()
);
