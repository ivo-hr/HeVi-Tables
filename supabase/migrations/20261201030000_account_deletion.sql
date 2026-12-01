-- Account deletion.
--
-- A deleted user's sign-in (auth.users) and private data go away, but the
-- profile row stays as a tombstone (name + deleted_at) so shared entries
-- keep showing who was in them, struck through. Groups they owned pass to
-- the longest-standing member; tables they created pass to the group owner.

alter table public.perfiles
  add column if not exists deleted_at timestamptz;

-- The profile must outlive the auth user, so it no longer cascades.
alter table public.perfiles
  drop constraint if exists perfiles_id_fkey;

-- Members can still read the name of a deleted person who appears in an
-- entry of one of their tables.
create policy "Members can read deleted participants"
on public.perfiles for select
to authenticated
using (
  deleted_at is not null
  and exists (
    select 1
    from public.tabla_filas f
    join public.tablas t on t.id = f.table_id
    where perfiles.id = any (f.user_ids)
      and public.is_group_member(t.group_id)
  )
);

-- Existing entries may keep a deleted participant (closing a table rewrites
-- positions), but nobody can add a deleted person to an entry.
create or replace function public.validate_row_participants_membership()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
  v_group_id uuid;
begin
  select group_id into v_group_id from public.tablas where id = new.table_id;

  if exists (
    select 1
    from unnest(new.user_ids) as ids(participant_id)
    join public.perfiles p on p.id = participant_id
    where p.deleted_at is not null
      and not (
        tg_op = 'UPDATE'
        and participant_id = any (coalesce(old.user_ids, '{}'))
      )
  ) then
    raise exception 'No se puede añadir a una persona que ha borrado su cuenta';
  end if;

  return new;
end;
$$;

-- validate_table_row() requires every participant to be a group member.
-- Deleted users are no longer members, so let that check skip tombstones
-- that were already in the row; the trigger above blocks new ones.
do $$
declare
  v_src text;
begin
  select pg_get_functiondef('public.validate_table_row()'::regprocedure) into v_src;
  v_src := replace(
    v_src,
    'where gm.user_id is null',
    'where gm.user_id is null
      and not exists (
        select 1 from public.perfiles dp
        where dp.id = participant_id and dp.deleted_at is not null
      )'
  );
  execute v_src;
end;
$$;

drop trigger if exists tabla_filas_validate_deleted on public.tabla_filas;
create trigger tabla_filas_validate_deleted
before insert or update of user_ids
on public.tabla_filas
for each row execute procedure public.validate_row_participants_membership();

create or replace function public.delete_my_account()
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := (select auth.uid());
  v_group record;
  v_heir uuid;
begin
  if v_uid is null then
    raise exception 'No hay sesión';
  end if;

  -- Groups they own: hand over to the longest-standing other member, or
  -- delete the group if nobody else is in it.
  for v_group in
    select id from public.grupos where owner_id = v_uid
  loop
    select gm.user_id into v_heir
    from public.grupo_miembros gm
    where gm.group_id = v_group.id and gm.user_id <> v_uid
    order by gm.joined_at, gm.user_id
    limit 1;

    if v_heir is null then
      delete from public.grupos where id = v_group.id;
    else
      update public.grupos set owner_id = v_heir where id = v_group.id;
      update public.grupo_miembros
      set role = 'owner'
      where group_id = v_group.id and user_id = v_heir;
    end if;
  end loop;

  -- Tables they created in groups that live on pass to the group owner.
  update public.tablas t
  set creator_id = g.owner_id
  from public.grupos g
  where g.id = t.group_id and t.creator_id = v_uid;

  -- Anything left (tables outside any group) goes.
  delete from public.tablas where creator_id = v_uid;

  delete from public.grupo_miembros where user_id = v_uid;
  delete from public.notificaciones where user_id = v_uid;
  delete from public.push_subscriptions where user_id = v_uid;

  update public.perfiles
  set deleted_at = now(), avatar_url = null
  where id = v_uid;

  delete from auth.users where id = v_uid;
end;
$$;

revoke all on function public.delete_my_account() from public, anon;
grant execute on function public.delete_my_account() to authenticated;
