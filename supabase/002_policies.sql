create or replace function public.current_business_id()
returns uuid
language sql
security definer
set search_path = public
stable
as $$
  select business_id
  from public.user_profiles
  where id = auth.uid()
$$;

create or replace function public.current_user_role()
returns public.user_role
language sql
security definer
set search_path = public
stable
as $$
  select role
  from public.user_profiles
  where id = auth.uid()
$$;

create or replace function public.is_admin()
returns boolean
language sql
security definer
set search_path = public
stable
as $$
  select coalesce(public.current_user_role() = 'admin', false)
$$;

create policy "Users can read their business"
on public.businesses for select
to authenticated
using (id = public.current_business_id());

create policy "Users can read profiles in their business"
on public.user_profiles for select
to authenticated
using (business_id = public.current_business_id());

create policy "Admins can update profiles in their business"
on public.user_profiles for update
to authenticated
using (business_id = public.current_business_id() and public.is_admin())
with check (business_id = public.current_business_id() and public.is_admin());

create policy "Users can read uploaded files in their business"
on public.uploaded_files for select
to authenticated
using (business_id = public.current_business_id());

create policy "Admins and managers can create uploaded files"
on public.uploaded_files for insert
to authenticated
with check (
  business_id = public.current_business_id()
  and uploaded_by = auth.uid()
  and public.current_user_role() in ('admin', 'manager')
);

create policy "Admins and managers can update uploaded files"
on public.uploaded_files for update
to authenticated
using (
  business_id = public.current_business_id()
  and public.current_user_role() in ('admin', 'manager')
)
with check (
  business_id = public.current_business_id()
  and public.current_user_role() in ('admin', 'manager')
);

create policy "Users can read processed reports in their business"
on public.processed_reports for select
to authenticated
using (business_id = public.current_business_id());

create policy "Admins and managers can manage processed reports"
on public.processed_reports for all
to authenticated
using (
  business_id = public.current_business_id()
  and public.current_user_role() in ('admin', 'manager')
)
with check (
  business_id = public.current_business_id()
  and public.current_user_role() in ('admin', 'manager')
);

create policy "Users can read report metrics in their business"
on public.report_metrics for select
to authenticated
using (business_id = public.current_business_id());

create policy "Admins and managers can manage report metrics"
on public.report_metrics for all
to authenticated
using (
  business_id = public.current_business_id()
  and public.current_user_role() in ('admin', 'manager')
)
with check (
  business_id = public.current_business_id()
  and public.current_user_role() in ('admin', 'manager')
);

create policy "Users can read report charts in their business"
on public.report_charts for select
to authenticated
using (business_id = public.current_business_id());

create policy "Admins and managers can manage report charts"
on public.report_charts for all
to authenticated
using (
  business_id = public.current_business_id()
  and public.current_user_role() in ('admin', 'manager')
)
with check (
  business_id = public.current_business_id()
  and public.current_user_role() in ('admin', 'manager')
);

create policy "Users can read report insights in their business"
on public.report_insights for select
to authenticated
using (business_id = public.current_business_id());

create policy "Admins and managers can manage report insights"
on public.report_insights for all
to authenticated
using (
  business_id = public.current_business_id()
  and public.current_user_role() in ('admin', 'manager')
)
with check (
  business_id = public.current_business_id()
  and public.current_user_role() in ('admin', 'manager')
);

create policy "Admins can read audit logs in their business"
on public.audit_logs for select
to authenticated
using (business_id = public.current_business_id() and public.is_admin());

create policy "Authenticated users can create audit logs for their business"
on public.audit_logs for insert
to authenticated
with check (
  business_id = public.current_business_id()
  and actor_user_id = auth.uid()
);
