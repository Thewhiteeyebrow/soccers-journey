-- Admin login: who may sign in to admin.html, and the reads and forum actions an admin can make.
-- Every function here is callable by the server only.
create table if not exists sj.admins (
  email text primary key check (email = lower(email) and length(email) between 5 and 120),
  added_at timestamptz not null default now(),
  added_by text not null default ''
);
alter table sj.admins enable row level security;

create or replace function public.sj_admin_is(p_email text) returns boolean
language sql stable security definer set search_path to 'sj', 'public' as
$$ select exists (select 1 from sj.admins where email = lower(p_email)); $$;

create or replace function public.sj_admin_pp_is(p_number text) returns boolean
language sql stable security definer set search_path to 'sj', 'public' as
$$ select exists (select 1 from sj.forum_admins where pp_num = upper(p_number)); $$;

create or replace function public.sj_admin_add(p_email text, p_by text) returns jsonb
language plpgsql security definer set search_path to 'sj', 'public' as $$
begin
  if exists (select 1 from sj.admins where email = lower(p_email)) then return jsonb_build_object('ok', true, 'existing', true); end if;
  if (select count(*) from sj.admins) >= 3 then raise exception 'admin limit'; end if;
  insert into sj.admins(email, added_by) values (lower(p_email), left(coalesce(p_by, ''), 120));
  return jsonb_build_object('ok', true, 'existing', false);
end $$;

create or replace function public.sj_admin_remove(p_email text, p_by text) returns jsonb
language plpgsql security definer set search_path to 'sj', 'public' as $$
begin
  if lower(p_email) = lower(p_by) then raise exception 'self'; end if;
  delete from sj.admins where email = lower(p_email);
  return jsonb_build_object('ok', true);
end $$;

create or replace function public.sj_admin_list() returns jsonb
language sql stable security definer set search_path to 'sj', 'public' as
$$ select coalesce(jsonb_agg(jsonb_build_object('email', email, 'added', to_char(added_at, 'YYYY-MM-DD'), 'by', added_by) order by added_at), '[]'::jsonb) from sj.admins; $$;

create or replace function public.sj_admin_funnel(p_days integer default 30) returns table(day date, event text, n integer)
language sql stable security definer set search_path to 'sj', 'public' as
$$ select f.day, f.event, f.n from sj.funnel f where f.day >= current_date - least(greatest(p_days, 1), 90) order by f.day desc, f.event; $$;

create or replace function public.sj_admin_forum(a jsonb) returns jsonb
language plpgsql security definer set search_path to 'sj', 'public' as $$
declare act text := a->>'action'; pid bigint := nullif(a->>'id','')::bigint; out jsonb;
begin
  if act = 'held' then
    select coalesce(jsonb_agg(jsonb_build_object('id', p.id, 'thread', p.thread, 'parent', p.parent, 'body', p.body, 'handle', p.handle, 'at', to_char(p.created_at, 'YYYY-MM-DD HH24:MI')) order by p.created_at), '[]'::jsonb) into out
    from sj.forum_posts p where p.status = 'held';
    return out;
  elsif act = 'approve' then update sj.forum_posts set status = 'approved', decided_at = now() where id = pid; return jsonb_build_object('ok', true);
  elsif act = 'remove' then update sj.forum_posts set status = 'removed', decided_at = now(), reason = coalesce(a->>'reason','removed') where id = pid; return jsonb_build_object('ok', true);
  elsif act = 'recent' then
    select coalesce(jsonb_agg(jsonb_build_object('id', p.id, 'thread', p.thread, 'body', left(p.body, 140), 'handle', p.handle, 'status', p.status, 'at', to_char(p.created_at, 'YYYY-MM-DD HH24:MI')) order by p.created_at desc), '[]'::jsonb) into out
    from (select * from sj.forum_posts order by created_at desc limit 60) p;
    return out;
  end if;
  raise exception 'bad action';
end $$;

do $$ declare f text; begin
  foreach f in array array['sj_admin_is(text)','sj_admin_pp_is(text)','sj_admin_add(text,text)','sj_admin_remove(text,text)','sj_admin_list()','sj_admin_funnel(integer)','sj_admin_forum(jsonb)'] loop
    execute format('revoke all on function public.%s from public, anon, authenticated', f);
    execute format('grant execute on function public.%s to service_role', f);
  end loop;
end $$;

-- The counter table allowed only the six map events. Allow the new whole-site events and the per-item shapes.
alter table sj.funnel drop constraint funnel_event_check;
alter table sj.funnel add constraint funnel_event_check check (
  event = any (array['landed','placed','opened','stamped','printed','returned','door','film_play','film_done','museum','exhibit','asked'])
  or event ~ '^(ex:[a-z]-(18[6-9][0-9]|19[0-9][0-9]|20[0-2][0-9])[a-z]?|pl:[a-z0-9]{1,16})$'
);
