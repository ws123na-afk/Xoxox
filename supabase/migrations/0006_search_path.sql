-- Pin where every rule function looks up names, as the Supabase security check advises. The rules themselves do not change.
do $$ declare f regprocedure; begin
  for f in select oid::regprocedure from pg_proc where pronamespace = 'app'::regnamespace and proconfig is null loop
    execute format('alter function %s set search_path = %L', f, '');
  end loop;
end $$;
