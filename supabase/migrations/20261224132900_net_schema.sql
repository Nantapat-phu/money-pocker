-- Supabase asks for extensions to live outside the public schema, and pg_net cannot be moved. Nothing depends on it but calls.
do $$ begin
  if exists (select from pg_extension where extname = 'pg_net') then
    drop extension pg_net;
    create extension pg_net with schema extensions;
  end if;
end $$;
