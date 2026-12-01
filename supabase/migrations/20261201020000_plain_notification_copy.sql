-- Plain notification copy. The triggers still pass a Spanish title and body,
-- but both languages are now written here: one clear message per event,
-- no rotating jokes. The signature is unchanged so the triggers keep working.

create or replace function public.notify_group_members(
  p_group_id uuid,
  p_kind public.notification_kind,
  p_title text,
  p_body text,
  p_table_id uuid default null,
  p_actor_id uuid default null
)
returns void
language sql
security definer
set search_path = ''
as $$
  with notification_context as (
    select
      g.name as group_name,
      coalesce(t.name, '') as table_name,
      actor.username as actor_name
    from public.grupos g
    left join public.tablas t on t.id = p_table_id
    left join public.perfiles actor on actor.id = p_actor_id
    where g.id = p_group_id
  )
  insert into public.notificaciones (
    user_id,
    kind,
    group_id,
    table_id,
    actor_id,
    title,
    body
  )
  select
    gm.user_id,
    p_kind,
    p_group_id,
    p_table_id,
    p_actor_id,
    case when recipient.locale = 'en' then
      case p_kind
        when 'group_member_joined' then 'New member'
        when 'table_created' then 'New table'
        when 'table_row_created' then 'New entry'
        when 'table_closed' then 'Table closed'
        else p_title
      end
    else
      case p_kind
        when 'group_member_joined' then 'Nuevo miembro'
        when 'table_created' then 'Nueva tabla'
        when 'table_row_created' then 'Nuevo registro'
        when 'table_closed' then 'Tabla cerrada'
        else p_title
      end
    end,
    case when recipient.locale = 'en' then
      case p_kind
        when 'group_member_joined' then
          coalesce(c.actor_name, 'Someone') || ' joined ' || c.group_name || '.'
        when 'table_created' then
          coalesce(c.actor_name, 'Someone') || ' created “' || c.table_name || '” in ' || c.group_name || '.'
        when 'table_row_created' then
          coalesce(c.actor_name, 'Someone') || ' added an entry to “' || c.table_name || '”.'
        when 'table_closed' then
          '“' || c.table_name || '” is closed. The final results are in.'
        else p_body
      end
    else
      case p_kind
        when 'group_member_joined' then
          coalesce(c.actor_name, 'Alguien') || ' se ha unido a ' || c.group_name || '.'
        when 'table_created' then
          coalesce(c.actor_name, 'Alguien') || ' ha creado «' || c.table_name || '» en ' || c.group_name || '.'
        when 'table_row_created' then
          coalesce(c.actor_name, 'Alguien') || ' ha añadido un registro en «' || c.table_name || '».'
        when 'table_closed' then
          '«' || c.table_name || '» está cerrada. Ya hay resultado final.'
        else p_body
      end
    end
  from public.grupo_miembros gm
  join public.perfiles recipient on recipient.id = gm.user_id
  cross join notification_context c
  where gm.group_id = p_group_id
    and (p_actor_id is null or gm.user_id <> p_actor_id);
$$;
