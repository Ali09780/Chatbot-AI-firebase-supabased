create table if not exists public.users (
  uid text primary key,
  email text,
  name text,
  photo_url text,
  role text not null default 'user'
    check (role in ('user', 'admin', 'superadmin')),
  status text not null default 'active',
  provider text not null default 'password',
  permissions jsonb not null default '{}'::jsonb,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.chats (
  id text primary key,
  uid text not null references public.users(uid) on delete cascade,
  title text not null default 'New chat',
  preview text not null default '',
  message_count integer not null default 0 check (message_count >= 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists chats_uid_updated_at_idx
  on public.chats (uid, updated_at desc);

create table if not exists public.messages (
  id text not null,
  chat_id text not null references public.chats(id) on delete cascade,
  message_order bigint not null check (message_order >= 0),
  role text not null check (role in ('user', 'assistant')),
  content text not null,
  created_at timestamptz not null default now(),
  primary key (chat_id, id),
  unique (chat_id, message_order)
);

create index if not exists messages_chat_order_idx
  on public.messages (chat_id, message_order);

alter table public.users enable row level security;
alter table public.chats enable row level security;
alter table public.messages enable row level security;

revoke all on public.users, public.chats, public.messages
  from public, anon, authenticated;
grant usage on schema public to service_role;
grant all on public.users, public.chats, public.messages to service_role;

create or replace function public.append_chat_messages(
  p_chat_id text,
  p_uid text,
  p_messages jsonb
)
returns setof public.messages
language plpgsql
security definer
set search_path = pg_catalog, public
as $$
declare
  v_chat public.chats%rowtype;
  v_message jsonb;
  v_inserted public.messages%rowtype;
  v_first_user_content text;
  v_last_content text;
  v_order bigint;
  v_index integer := 0;
  v_count integer;
begin
  if jsonb_typeof(p_messages) is distinct from 'array' then
    raise exception 'MESSAGES_MUST_BE_A_NONEMPTY_ARRAY'
      using errcode = '22023';
  end if;

  if jsonb_array_length(p_messages) = 0 then
    raise exception 'MESSAGES_MUST_BE_A_NONEMPTY_ARRAY'
      using errcode = '22023';
  end if;

  select *
  into v_chat
  from public.chats
  where id = p_chat_id and uid = p_uid
  for update;

  if not found then
    raise exception 'CHAT_NOT_FOUND' using errcode = 'P0002';
  end if;

  v_count := jsonb_array_length(p_messages);
  v_order := v_chat.message_count;

  for v_message in
    select value from jsonb_array_elements(p_messages)
  loop
    if jsonb_typeof(v_message) is distinct from 'object'
      or v_message->>'role' is distinct from 'user'
        and v_message->>'role' is distinct from 'assistant'
      or jsonb_typeof(v_message->'content') is distinct from 'string'
      or coalesce(length(btrim(v_message->>'content')), 0) = 0 then
      raise exception 'INVALID_CHAT_MESSAGE' using errcode = '22023';
    end if;

    if v_index = 0 and v_message->>'role' = 'user' then
      v_first_user_content := v_message->>'content';
    end if;
    v_last_content := v_message->>'content';

    insert into public.messages (
      id, chat_id, message_order, role, content
    )
    values (
      case
        when length((v_order + v_index)::text) < 12
          then lpad((v_order + v_index)::text, 12, '0')
        else (v_order + v_index)::text
      end,
      p_chat_id,
      v_order + v_index,
      v_message->>'role',
      v_message->>'content'
    )
    returning * into v_inserted;

    return next v_inserted;
    v_index := v_index + 1;
  end loop;

  update public.chats
  set
    title = case
      when title = 'New chat' and v_first_user_content is not null
        then rtrim(left(v_first_user_content, 57))
          || case when length(v_first_user_content) > 57 then '...' else '' end
      else title
    end,
    preview = left(v_last_content, 200),
    updated_at = now(),
    message_count = v_order + v_count
  where id = p_chat_id;

  return;
end;
$$;

revoke all on function public.append_chat_messages(text, text, jsonb)
  from public, anon, authenticated;
grant execute on function public.append_chat_messages(text, text, jsonb)
  to service_role;
