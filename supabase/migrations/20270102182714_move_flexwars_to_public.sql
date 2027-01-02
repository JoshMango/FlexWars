-- Keep the same table OIDs, foreign keys, indexes and policies. Only the
-- server role may read player data, even though public is visible to PostgREST.
do $migration$
declare
  game_table text;
  target regclass;
begin
  perform set_config('lock_timeout', '4s', true);
  grant usage on schema public to flexwars_api;
  foreach game_table in array array[
    'players','sessions','profiles','links','blocks','invites','cards','duels','saves'
  ] loop
    execute format('alter table flexwars.%I set schema public', game_table);
    execute format('alter table public.%I enable row level security', game_table);
    execute format('revoke all on public.%I from public, anon, authenticated, service_role', game_table);
    target := format('public.%I', game_table)::regclass;
    if exists (
      select 1 from unnest(array['anon','authenticated','service_role']) as client(role_name)
      where has_table_privilege(role_name, target, 'SELECT, INSERT, UPDATE, DELETE, TRUNCATE, REFERENCES, TRIGGER')
        or has_any_column_privilege(role_name, target, 'SELECT, INSERT, UPDATE, REFERENCES')
    ) or exists (
      select 1 from unnest(array['SELECT','INSERT','UPDATE','DELETE']) as needed(priv)
      where not has_table_privilege('flexwars_api', target, priv)
    ) then
      raise exception 'Unexpected access grants for %', target;
    end if;
  end loop;
end
$migration$;
