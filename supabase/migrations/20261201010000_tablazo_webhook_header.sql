-- The app is now called Tablazo. The push dispatcher sends its webhook secret
-- in `x-tablazo-webhook-secret`, which is the header the send-push Edge
-- Function now checks. Deploy this migration and the function together.

create or replace function private.dispatch_web_push()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_url text;
  v_secret text;
begin
  select webhook_url, webhook_secret
  into v_url, v_secret
  from private.push_delivery_config
  where singleton = true;

  if v_url is null or v_secret is null then
    return new;
  end if;

  perform net.http_post(
    url := v_url,
    headers := jsonb_build_object(
      'Content-Type', 'application/json',
      'x-tablazo-webhook-secret', v_secret
    ),
    body := jsonb_build_object(
      'type', 'INSERT',
      'schema', 'public',
      'table', 'notificaciones',
      'record', to_jsonb(new)
    ),
    timeout_milliseconds := 5000
  );

  return new;
end;
$$;
