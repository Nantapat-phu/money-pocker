-- The server writes down which mail it sends. Newer Supabase projects give it no rights of its own on tables.
grant select, insert, update on public.notifications to service_role;
