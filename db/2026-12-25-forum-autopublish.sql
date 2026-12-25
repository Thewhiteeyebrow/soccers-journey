-- The Crossroads: a post that passes both filters is published at once (Jeremiah, Dec 25, 2026).
-- An admin passport can still remove it. NOT APPLIED until the redesign is deployed.
create or replace function public.sj_forum_post(a jsonb)
 returns jsonb language plpgsql security definer
 set search_path to 'sj', 'public', 'extensions'
as $function$
declare n text := upper(a->>'number'); h text; pid bigint; par bigint := nullif(a->>'parent','')::bigint;
begin
  if not exists (select 1 from sj.passports where number = n and deleted_at is null) then raise exception 'no passport'; end if;
  if par is not null and not exists (select 1 from sj.forum_posts where id = par and status = 'approved' and thread = a->>'thread') then raise exception 'no parent'; end if;
  if (select count(*) from sj.forum_posts where pp_num = n and created_at > now() - interval '1 day') >= 10 then raise exception 'daily limit'; end if;
  h := 'Passport ·' || substr(encode(extensions.digest(convert_to(n || '|forum', 'UTF8'), 'sha256'), 'hex'), 1, 4);
  insert into sj.forum_posts(thread, parent, body, pp_num, handle, status, decided_at) values (a->>'thread', par, a->>'body', n, h, 'approved', now()) returning id into pid;
  return jsonb_build_object('id', pid, 'status', 'approved');
end $function$;
