-- Security hardening before the first public deployment.
--
-- 1. Scoring rules are immutable from the API. The app never updates
--    `tablas` directly (settings go through `update_table_settings`), so the
--    column UPDATE grants only let a creator rewrite `point_system` or
--    `max_point` after members had entered.
-- 2. Row evidence paths must point at this table's folder, and new paths must
--    be files the caller uploaded and that no other row references.
-- 3. Evidence files can be deleted by their uploader, or by any member once no
--    row references them any more (the app removes the reference first, then
--    the file). Members can no longer wipe evidence that is still in use.
-- 4. Public image buckets can no longer be listed by anyone. Public URLs keep
--    working because they bypass RLS; owners keep SELECT on their own folder,
--    which Storage needs for remove().
-- 5. Avatar and cover URLs must be public URLs of the owner's own folder in
--    this project's buckets, not arbitrary external addresses.

------------------------------------------------------------------------------
-- 1. Lock scoring rules
------------------------------------------------------------------------------

revoke update (name, point_system, max_point, design_url)
  on public.tablas from authenticated;

------------------------------------------------------------------------------
-- 2. Validate evidence paths on rows
------------------------------------------------------------------------------

create or replace function public.validate_table_row()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
  v_system public.point_system;
  v_max_point integer;
  v_closed boolean;
  v_group_id uuid;
  v_info_format public.entry_info_format;
  v_uid uuid := (select auth.uid());
  v_path text;
  v_previous text[] := case
    when tg_op = 'UPDATE' then coalesce(old.evidence_paths, '{}')
    else '{}'
  end;
begin
  if cardinality(new.user_ids) <> (
    select count(distinct participant_id)
    from unnest(new.user_ids) as ids(participant_id)
  ) then
    raise exception 'Una persona no puede repetirse dentro de la misma fila';
  end if;

  if cardinality(new.evidence_paths) > 3 then
    raise exception 'Cada registro admite un máximo de tres evidencias';
  end if;

  if cardinality(new.evidence_paths) <> (
    select count(distinct p) from unnest(new.evidence_paths) as e(p)
  ) then
    raise exception 'Una evidencia no puede repetirse en el mismo registro';
  end if;

  foreach v_path in array coalesce(new.evidence_paths, '{}') loop
    if v_path !~ (
      '^[0-9a-f-]{36}/' || new.table_id::text || '/[0-9a-f-]{36}\.webp$'
    ) then
      raise exception 'Ruta de evidencia no válida';
    end if;

    if not (v_path = any (v_previous)) then
      -- Service-role maintenance (no auth.uid()) may attach any valid path.
      if v_uid is not null and split_part(v_path, '/', 1) <> v_uid::text then
        raise exception 'Solo puedes adjuntar evidencias que hayas subido';
      end if;

      if exists (
        select 1
        from public.tabla_filas f
        where f.table_id = new.table_id
          and f.id is distinct from new.id
          and v_path = any (f.evidence_paths)
      ) then
        raise exception 'Esa evidencia ya pertenece a otro registro';
      end if;
    end if;
  end loop;

  if exists (
    select 1
    from unnest(new.user_ids) as ids(participant_id)
    left join public.perfiles p on p.id = participant_id
    where p.id is null
  ) then
    raise exception 'Todos los participantes deben tener un perfil';
  end if;

  select point_system, max_point, closed, group_id, info_format
  into v_system, v_max_point, v_closed, v_group_id, v_info_format
  from public.tablas
  where id = new.table_id;

  if not found then
    raise exception 'Tabla no encontrada';
  end if;

  if exists (
    select 1
    from unnest(new.user_ids) as ids(participant_id)
    left join public.grupo_miembros gm
      on gm.group_id = v_group_id and gm.user_id = participant_id
    where gm.user_id is null
  ) then
    raise exception 'Todos los participantes deben pertenecer al grupo';
  end if;

  if v_closed then
    raise exception 'No se puede modificar una tabla cerrada';
  end if;

  if v_info_format = 'number' then
    if new.numeric_value is null then
      raise exception 'Este registro necesita una cantidad numérica';
    end if;
    new.notes = null;
  else
    new.numeric_value = null;
  end if;

  if v_system = 'EC' then
    if (
      new.points_receivable is null
      or new.points_receivable < 0
      or new.points_receivable > v_max_point
    ) then
      raise exception 'Los puntos EC deben estar entre 0 y el máximo';
    end if;
    new.position = null;
  else
    new.points_receivable = null;
    if v_info_format = 'text' and v_system = 'WtA'
      and new.position is not null and new.position <> 1 then
      raise exception 'WtA solo admite la posición ganadora';
    elsif v_info_format = 'text' and v_system = 'Pod' and new.position is null then
      raise exception 'Las filas de Pod necesitan una posición';
    end if;
  end if;

  return new;
end;
$$;

------------------------------------------------------------------------------
-- 3. Evidence deletion
------------------------------------------------------------------------------

create or replace function public.can_delete_table_evidence(p_object_name text)
returns boolean
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_parts text[];
  v_table_id uuid;
begin
  if not public.can_modify_table_evidence(p_object_name) then
    return false;
  end if;

  v_parts := storage.foldername(p_object_name);
  if v_parts[1] = (select auth.uid())::text then
    return true;
  end if;

  v_table_id := v_parts[2]::uuid;
  return not exists (
    select 1
    from public.tabla_filas f
    where f.table_id = v_table_id
      and p_object_name = any (f.evidence_paths)
  );
end;
$$;

revoke all on function public.can_delete_table_evidence(text)
  from public, anon;
grant execute on function public.can_delete_table_evidence(text)
  to authenticated;

drop policy if exists "Members delete table evidence" on storage.objects;

create policy "Members delete table evidence"
on storage.objects for delete
to authenticated
using (
  bucket_id = 'tabla_evidencias'
  and public.can_delete_table_evidence(name)
);

------------------------------------------------------------------------------
-- 4. Public buckets are not listable
------------------------------------------------------------------------------

drop policy if exists "Public images are readable" on storage.objects;

create policy "Users read images in their folder"
on storage.objects for select
to authenticated
using (
  bucket_id in ('avatars', 'tablas_disenos')
  and (storage.foldername(name))[1] = (select auth.uid())::text
);

------------------------------------------------------------------------------
-- 5. Image URLs must point at the owner's folder in this project's storage
------------------------------------------------------------------------------

create or replace function public.is_own_public_image_url(
  p_url text,
  p_bucket text,
  p_owner uuid
)
returns boolean
language sql
immutable
set search_path = ''
as $$
  select p_url is null or p_url ~ (
    '^https?://[^/?#@]+/storage/v1/object/public/'
    || p_bucket || '/' || p_owner::text || '/[0-9a-f-]{36}\.(webp|png|jpe?g)$'
  );
$$;

create or replace function public.validate_profile_image()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if not public.is_own_public_image_url(new.avatar_url, 'avatars', new.id) then
    raise exception 'La imagen de perfil no es válida';
  end if;
  return new;
end;
$$;

drop trigger if exists perfiles_validate_image on public.perfiles;
create trigger perfiles_validate_image
before insert or update of avatar_url on public.perfiles
for each row execute procedure public.validate_profile_image();

create or replace function public.validate_table_image()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if not public.is_own_public_image_url(
    new.design_url, 'tablas_disenos', new.creator_id
  ) then
    raise exception 'La portada no es válida';
  end if;
  return new;
end;
$$;

drop trigger if exists tablas_validate_image on public.tablas;
create trigger tablas_validate_image
before insert or update of design_url on public.tablas
for each row execute procedure public.validate_table_image();
