-- Rate where you've been (Jeremiah, Dec 25, 2026). Places only: clubs, facilities, leagues, tournaments. Never people, never single teams.
-- Tap-only scores, one rating per passport per place, adults only (self-declared), rater's name shown, nothing shown under 20 ratings.
-- NOT APPLIED until the redesign is deployed.
create table if not exists sj.places (
  id bigint generated always as identity primary key,
  kind text not null check (kind in ('club','facility','league','tournament')),
  name text not null check (char_length(name) between 3 and 80),
  name_key text not null check (char_length(name_key) >= 3),
  state char(2) not null check (state ~ '^[A-Z]{2}$'),
  added_by text not null,
  created_at timestamptz not null default now(),
  removed_at timestamptz,
  unique (kind, name_key, state)
);
create table if not exists sj.place_ratings (
  id bigint generated always as identity primary key,
  place_id bigint not null references sj.places(id) on delete cascade,
  pp_num text not null,
  rater_name text not null check (char_length(rater_name) between 3 and 60),
  q1 smallint not null check (q1 between 1 and 5),
  q2 smallint not null check (q2 between 1 and 5),
  q3 smallint not null check (q3 between 1 and 5),
  q4 smallint not null check (q4 between 1 and 5),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  removed_at timestamptz,
  unique (place_id, pp_num)
);
create index if not exists place_ratings_pp on sj.place_ratings(pp_num, created_at);
alter table sj.places enable row level security;
alter table sj.place_ratings enable row level security;
revoke all on sj.places, sj.place_ratings from anon, authenticated;

create or replace function public.sj_place_search(a jsonb) returns jsonb
 language plpgsql security definer set search_path to 'sj','public' as $f$
declare k text := regexp_replace(lower(coalesce(a->>'q','')), '[^a-z0-9]', '', 'g'); out jsonb;
begin
  select coalesce(jsonb_agg(x order by n desc, name), '[]'::jsonb) into out from (
    select jsonb_build_object('id', p.id, 'kind', p.kind, 'name', p.name, 'state', p.state, 'n', c.n) x, c.n, p.name
    from sj.places p cross join lateral (select count(*)::int n from sj.place_ratings r where r.place_id = p.id and r.removed_at is null) c
    where p.removed_at is null
      and (k = '' or p.name_key like '%' || k || '%')
      and (coalesce(a->>'kind','') = '' or p.kind = a->>'kind')
      and (coalesce(a->>'state','') = '' or p.state = upper(a->>'state'))
    order by c.n desc, p.name limit 12) s;
  return out;
end $f$;

create or replace function public.sj_place_get(a jsonb) returns jsonb
 language plpgsql security definer set search_path to 'sj','public' as $f$
declare pid bigint := (a->>'id')::bigint; p sj.places; n int; out jsonb; need int := 20;
begin
  select * into p from sj.places where id = pid and removed_at is null; if not found then raise exception 'no place'; end if;
  select count(*) into n from sj.place_ratings where place_id = pid and removed_at is null;
  out := jsonb_build_object('id', p.id, 'kind', p.kind, 'name', p.name, 'state', p.state, 'n', n, 'need', need, 'shown', n >= need);
  if n >= need then
    out := out || (select jsonb_build_object(
      'avg', jsonb_build_array(round(avg(q1),1), round(avg(q2),1), round(avg(q3),1), round(avg(q4),1)),
      'overall', round(avg((q1+q2+q3+q4)/4.0),1),
      'names', jsonb_agg(rater_name order by created_at))
      from sj.place_ratings where place_id = pid and removed_at is null);
  end if;
  return out;
end $f$;

create or replace function public.sj_place_rate(a jsonb) returns jsonb
 language plpgsql security definer set search_path to 'sj','public' as $f$
declare n text := upper(a->>'number'); pid bigint := nullif(a->>'place_id','')::bigint; nm text := btrim(regexp_replace(coalesce(a->>'name',''), '\s+', ' ', 'g'));
  k text; st text := upper(coalesce(a->>'state','')); kd text := a->>'kind'; rn text := btrim(regexp_replace(coalesce(a->>'rater_name',''), '\s+', ' ', 'g')); cnt int;
begin
  if not exists (select 1 from sj.passports where number = n and deleted_at is null) then raise exception 'no passport'; end if;
  if (select count(*) from sj.place_ratings where pp_num = n and updated_at > now() - interval '1 day') >= 10 then raise exception 'daily limit'; end if;
  if pid is null then
    k := regexp_replace(lower(nm), '[^a-z0-9]', '', 'g');
    select id into pid from sj.places where kind = kd and name_key = k and state = st and removed_at is null;
    if pid is null then
      if (select count(*) from sj.places where added_by = n and created_at > now() - interval '1 day') >= 5 then raise exception 'daily limit'; end if;
      insert into sj.places(kind, name, name_key, state, added_by) values (kd, nm, k, st, n) returning id into pid;
    end if;
  elsif not exists (select 1 from sj.places where id = pid and removed_at is null) then raise exception 'no place';
  end if;
  insert into sj.place_ratings(place_id, pp_num, rater_name, q1, q2, q3, q4)
    values (pid, n, rn, (a->'q'->>0)::smallint, (a->'q'->>1)::smallint, (a->'q'->>2)::smallint, (a->'q'->>3)::smallint)
  on conflict (place_id, pp_num) do update set rater_name = excluded.rater_name, q1 = excluded.q1, q2 = excluded.q2, q3 = excluded.q3, q4 = excluded.q4, updated_at = now(), removed_at = null;
  select count(*) into cnt from sj.place_ratings where place_id = pid and removed_at is null;
  return jsonb_build_object('id', pid, 'n', cnt);
end $f$;

revoke all on function public.sj_place_search(jsonb), public.sj_place_get(jsonb), public.sj_place_rate(jsonb) from public, anon, authenticated;
grant execute on function public.sj_place_search(jsonb), public.sj_place_get(jsonb), public.sj_place_rate(jsonb) to service_role;
