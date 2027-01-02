-- Install with a database owner. Provision the API login separately, without committing its password.
do $$
begin
  if not exists(select 1 from pg_roles where rolname = 'flexwars_api') then
    create role flexwars_api nologin noinherit nobypassrls;
  end if;
end $$;
create schema flexwars;
revoke all on schema flexwars from public, anon, authenticated;
grant usage on schema flexwars to flexwars_api;

create table flexwars.players (
  id text primary key, name text not null, salt text not null, secret bytea not null, card text
);
create unique index players_name on flexwars.players(lower(name));
create table flexwars.sessions (
  token text primary key, id text not null references flexwars.players on delete cascade, until bigint not null
);
create index sessions_by_player on flexwars.sessions(id);
create index sessions_by_expiry on flexwars.sessions(until);
create table flexwars.profiles (
  id text primary key references flexwars.players on delete cascade,
  data text not null check(jsonb_typeof(data::jsonb)='object'), listed smallint not null default 0 check(listed in (0,1))
);
create table flexwars.links (
  a text references flexwars.players, b text references flexwars.players,
  sender text not null check(sender in (a,b)), accepted smallint not null default 0 check(accepted in (0,1)),
  primary key(a,b), check(a<b)
);
create index links_by_b on flexwars.links(b);
create table flexwars.blocks (
  owner text references flexwars.players, target text references flexwars.players, primary key(owner,target), check(owner<>target)
);
create index blocks_by_target on flexwars.blocks(target);
create table flexwars.invites (
  id text primary key, secret text not null, recipe text not null check(jsonb_typeof(recipe::jsonb)='object'),
  expires bigint not null, revoked smallint not null default 0 check(revoked in (0,1))
);
create index invites_by_expiry on flexwars.invites(expires);
create table flexwars.cards (
  id text primary key references flexwars.invites on delete cascade, image bytea not null
);
create table flexwars.duels (
  ticket text primary key, invite text, owner text, actor text, played bigint not null, pair text not null check(jsonb_typeof(pair::jsonb)='array')
);
create index duels_by_owner on flexwars.duels(owner,played desc);
create index duels_by_invite on flexwars.duels(invite);
create table flexwars.saves (
  id text primary key references flexwars.players on delete cascade, revision bigint not null check(revision>=0),
  data jsonb not null check(jsonb_typeof(data)='object'), updated_at timestamptz not null default now()
);

-- All player authorization happens in the server API. No browser role has table access.
do $$
declare relation text;
begin
  foreach relation in array array['players','sessions','profiles','links','blocks','invites','cards','duels','saves'] loop
    execute format('alter table flexwars.%I enable row level security', relation);
    execute format('revoke all on flexwars.%I from public,anon,authenticated',relation);
    execute format('grant select,insert,update,delete on flexwars.%I to flexwars_api',relation);
    execute format('create policy backend on flexwars.%I for all to flexwars_api using (true) with check (true)',relation);
  end loop;
end $$;
