-- Invite links (/unirse/<code>) show what you're joining before you join.
-- Non-members can't read a group through RLS, so this read-only function
-- returns a small preview to any signed-in person holding a valid code.
-- The code already lets them join, so it reveals nothing they couldn't see
-- a second later; rotating the code kills the link.

create or replace function public.preview_group_by_code(p_code text)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_uid uuid := (select auth.uid());
  v_code text := upper(replace(replace(trim(p_code), '-', ''), ' ', ''));
  v_group public.grupos%rowtype;
begin
  if v_uid is null then
    raise exception 'Necesitas iniciar sesión';
  end if;

  if v_code !~ '^[A-F0-9]{10}$' then
    return null;
  end if;

  select * into v_group from public.grupos where invite_code = v_code;
  if not found then
    return null;
  end if;

  return jsonb_build_object(
    'group_id', v_group.id,
    'name', v_group.name,
    'mark', v_group.mark,
    'is_member', exists (
      select 1 from public.grupo_miembros
      where group_id = v_group.id and user_id = v_uid
    ),
    'member_count', (
      select count(*) from public.grupo_miembros where group_id = v_group.id
    ),
    'table_count', (
      select count(*) from public.tablas where group_id = v_group.id
    ),
    'open_table_count', (
      select count(*) from public.tablas where group_id = v_group.id and not closed
    ),
    'members', coalesce((
      select jsonb_agg(jsonb_build_object('username', m.username, 'avatar_url', m.avatar_url, 'owner', m.owner))
      from (
        select p.username, p.avatar_url, gm.role = 'owner' as owner
        from public.grupo_miembros gm
        join public.perfiles p on p.id = gm.user_id
        where gm.group_id = v_group.id
        order by gm.role = 'owner' desc, gm.joined_at
        limit 8
      ) m
    ), '[]'::jsonb)
  );
end;
$$;

revoke all on function public.preview_group_by_code(text) from public, anon;
grant execute on function public.preview_group_by_code(text) to authenticated;
