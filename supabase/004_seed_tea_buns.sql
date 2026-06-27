insert into public.businesses (name, slug)
values ('Tea & Buns Cafe', 'tea-buns-cafe')
on conflict (slug) do update
set name = excluded.name;

-- After creating an auth user in the Supabase dashboard, attach them manually:
-- insert into public.user_profiles (id, business_id, role, full_name)
-- select '<auth-user-id>'::uuid, id, 'admin', 'Tea & Buns Administrator'
-- from public.businesses
-- where slug = 'tea-buns-cafe';
