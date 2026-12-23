-- 혼저맑음: 앱을 닫아도 오는 날씨 변동 알림 (표 1개 + 함수 2개)
-- Supabase 대시보드 > SQL Editor 에 전체를 붙여 넣고 한 번 실행하세요. 다시 실행해도 안전합니다. 기존 표는 바꾸지 않습니다.
--
-- 보안: 표는 RLS로 잠그고 브라우저에는 권한을 주지 않습니다. 앱은 아래 함수로만 저장·삭제하며 읽을 수는 없습니다.
-- 로그인과 이어지지 않습니다. 알림 주소(endpoint)는 그 기기의 브라우저만 아는 긴 임의 주소라 열쇠 역할을 합니다.

create table if not exists public.push_subscriptions (
  id uuid primary key default gen_random_uuid(),
  -- 서버가 이 주소로 요청을 보내므로 브라우저 회사의 알림 서버만 허용 (supabase/functions/weather-push/logic.ts 와 같은 목록)
  endpoint text not null unique check (
    char_length(endpoint) <= 1000
    and endpoint ~ '^https://(fcm\.googleapis\.com|updates\.push\.services\.mozilla\.com|web\.push\.apple\.com|[a-z0-9.-]+\.notify\.windows\.com)/'
  ),
  p256dh text not null check (p256dh ~ '^[A-Za-z0-9_-]{80,100}$'),
  auth text not null check (auth ~ '^[A-Za-z0-9_-]{16,40}$'),
  lang text not null check (lang in ('ko', 'en', 'vi', 'zh', 'ja', 'ru')),
  better boolean not null,
  worse boolean not null,
  -- [{ key, name, nx, ny }] 찜한 곳과 기상청 격자
  places jsonb not null,
  -- { key: { wet, windy, clear, observedAt } } 마지막으로 비교한 날씨 (서버 함수만 고침)
  states jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  -- 앱을 마지막으로 연 때. 90일이 지나면 서버 함수가 지움
  updated_at timestamptz not null default now()
);

alter table public.push_subscriptions enable row level security;
revoke all on public.push_subscriptions from public, anon, authenticated;
grant select, update, delete on public.push_subscriptions to service_role;

create or replace function public.save_push(
  p_endpoint text, p_p256dh text, p_auth text, p_lang text, p_better boolean, p_worse boolean, p_places jsonb
)
returns void
language plpgsql security definer set search_path = ''
as $$
declare
  v_places jsonb;
begin
  if jsonb_typeof(p_places) is distinct from 'array' then raise exception 'BAD_PLACES'; end if;
  if jsonb_array_length(p_places) not between 1 and 20 then raise exception 'BAD_PLACES'; end if;
  -- 필요한 네 칸만, 제주 격자 안의 값만 저장
  select jsonb_agg(jsonb_build_object('key', x->>'key', 'name', x->>'name', 'nx', (x->>'nx')::int, 'ny', (x->>'ny')::int))
    into v_places
  from jsonb_array_elements(p_places) x
  where x->>'key' ~ '^(region|day|night):[a-z0-9-]{1,60}$'
    and char_length(x->>'name') between 1 and 80
    and x->>'nx' ~ '^[0-9]{2}$' and (x->>'nx')::int between 44 and 62
    and x->>'ny' ~ '^[0-9]{2}$' and (x->>'ny')::int between 28 and 42;
  if v_places is null or jsonb_array_length(v_places) <> jsonb_array_length(p_places) then raise exception 'BAD_PLACES'; end if;

  -- 무료 한도와 도배를 막는 상한 (이미 저장된 기기는 계속 고칠 수 있음)
  if not exists (select 1 from public.push_subscriptions where endpoint = p_endpoint)
     and (select count(*) from public.push_subscriptions) >= 5000 then
    raise exception 'PUSH_FULL';
  end if;

  insert into public.push_subscriptions (endpoint, p256dh, auth, lang, better, worse, places)
  values (p_endpoint, p_p256dh, p_auth, p_lang, p_better, p_worse, v_places)
  on conflict (endpoint) do update set
    p256dh = excluded.p256dh, auth = excluded.auth, lang = excluded.lang,
    better = excluded.better, worse = excluded.worse, places = excluded.places, updated_at = now();
end;
$$;

create or replace function public.remove_push(p_endpoint text)
returns void
language sql security definer set search_path = ''
as $$
  delete from public.push_subscriptions where endpoint = p_endpoint;
$$;

revoke execute on function public.save_push(text, text, text, text, boolean, boolean, jsonb), public.remove_push(text)
from public, anon, authenticated;
grant execute on function public.save_push(text, text, text, text, boolean, boolean, jsonb), public.remove_push(text)
to anon, authenticated;
