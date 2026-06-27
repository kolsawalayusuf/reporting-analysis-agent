alter type public.uploaded_file_status add value if not exists 'preview_ready';
alter type public.uploaded_file_status add value if not exists 'preview_failed';

alter table public.uploaded_files
  add column if not exists report_name text,
  add column if not exists report_date date,
  add column if not exists report_type text not null default 'Auto Detect',
  add column if not exists notes text,
  add column if not exists original_file_name text,
  add column if not exists file_type text,
  add column if not exists mime_type text,
  add column if not exists file_size bigint,
  add column if not exists processing_status public.uploaded_file_status not null default 'uploaded',
  add column if not exists preview_rows jsonb,
  add column if not exists preview_error text;

update public.uploaded_files
set
  original_file_name = coalesce(original_file_name, original_filename),
  mime_type = coalesce(mime_type, content_type),
  file_size = coalesce(file_size, file_size_bytes),
  processing_status = coalesce(processing_status, status)
where
  original_file_name is null
  or mime_type is null
  or file_size is null;

create index if not exists uploaded_files_report_date_idx
  on public.uploaded_files(report_date desc);

create index if not exists uploaded_files_processing_status_idx
  on public.uploaded_files(processing_status);

update storage.buckets
set
  public = false,
  file_size_limit = 10485760,
  allowed_mime_types = array[
    'application/pdf',
    'application/vnd.ms-excel',
    'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    'text/csv',
    'application/csv',
    'text/plain'
  ]
where id = 'private-report-uploads';

drop policy if exists "Admins and managers can create uploaded files"
on public.uploaded_files;

create policy "Authenticated users can create uploaded files"
on public.uploaded_files for insert
to authenticated
with check (
  business_id = public.current_business_id()
  and uploaded_by = auth.uid()
);

drop policy if exists "Admins and managers can upload private files"
on storage.objects;

create policy "Authenticated users can upload private files"
on storage.objects for insert
to authenticated
with check (
  bucket_id = 'private-report-uploads'
  and (storage.foldername(name))[1] = public.current_business_id()::text
  and (storage.foldername(name))[2] = auth.uid()::text
);
