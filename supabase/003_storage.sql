insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'private-report-uploads',
  'private-report-uploads',
  false,
  52428800,
  array[
    'application/pdf',
    'application/vnd.ms-excel',
    'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
  ]
)
on conflict (id) do update
set
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

create policy "Users can read private files for their business"
on storage.objects for select
to authenticated
using (
  bucket_id = 'private-report-uploads'
  and (storage.foldername(name))[1] = public.current_business_id()::text
);

create policy "Admins and managers can upload private files"
on storage.objects for insert
to authenticated
with check (
  bucket_id = 'private-report-uploads'
  and (storage.foldername(name))[1] = public.current_business_id()::text
  and public.current_user_role() in ('admin', 'manager')
);

create policy "Admins and managers can update private files"
on storage.objects for update
to authenticated
using (
  bucket_id = 'private-report-uploads'
  and (storage.foldername(name))[1] = public.current_business_id()::text
  and public.current_user_role() in ('admin', 'manager')
)
with check (
  bucket_id = 'private-report-uploads'
  and (storage.foldername(name))[1] = public.current_business_id()::text
  and public.current_user_role() in ('admin', 'manager')
);
