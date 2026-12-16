-- 혼저맑음 커뮤니티 제보 공유 (Supabase)
-- Supabase 대시보드 > SQL Editor 에 전체를 붙여 넣고 한 번 실행하세요. 다시 실행해도 안전합니다.
--
-- 보안: 표는 모두 RLS로 잠그고 권한도 주지 않습니다. 앱은 아래 함수로만 읽고 쓰며,
-- 작성자는 언제나 로그인한 본인(auth.uid())으로 정해집니다. 다른 사람의 회원 번호는 내보내지 않습니다.

create table if not exists public.profiles (
  user_id uuid primary key references auth.users (id) on delete cascade,
  nickname text not null check (char_length(nickname) between 1 and 20),
  created_at timestamptz not null default now()
);

create table if not exists public.reports (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (user_id) on delete cascade,
  region_id text not null check (region_id in ('jeju-city', 'aewol-hallim', 'seongsan-gujwa', 'seogwipo-jungmun', 'pyoseon-namwon', 'hallasan')),
  kind text not null check (kind in ('sunny', 'cloudy', 'rain', 'wind')),
  note text not null default '' check (char_length(note) <= 80),
  created_at timestamptz not null default now()
);
create index if not exists reports_created_at on public.reports (created_at desc);
create index if not exists reports_user on public.reports (user_id, created_at desc);

create table if not exists public.report_flags (
  report_id uuid not null references public.reports (id) on delete cascade,
  user_id uuid not null references public.profiles (user_id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (report_id, user_id)
);

alter table public.profiles enable row level security;
alter table public.reports enable row level security;
alter table public.report_flags enable row level security;
revoke all on public.profiles, public.reports, public.report_flags from public, anon, authenticated;

-- 최근 24시간 제보 (로그인 없이도 볼 수 있음). 3명이 신고한 글과 내가 신고한 글은 빼고 보여 줍니다
create or replace function public.community_feed()
returns table (id uuid, region_id text, kind text, note text, nickname text, created_at timestamptz, mine boolean)
language sql stable security definer set search_path = ''
as $$
  select r.id, r.region_id, r.kind, r.note, p.nickname, r.created_at, coalesce(r.user_id = auth.uid(), false)
  from public.reports r
  join public.profiles p on p.user_id = r.user_id
  where r.created_at > now() - interval '24 hours'
    and (select count(*) from public.report_flags f where f.report_id = r.id) < 3
    and not exists (select 1 from public.report_flags f where f.report_id = r.id and f.user_id = auth.uid())
  order by r.created_at desc
  limit 100;
$$;

create or replace function public.my_nickname()
returns text
language sql stable security definer set search_path = ''
as $$
  select nickname from public.profiles where user_id = auth.uid();
$$;

create or replace function public.set_nickname(p_nickname text)
returns text
language plpgsql security definer set search_path = ''
as $$
declare
  v_name text := btrim(regexp_replace(coalesce(p_nickname, ''), '\s+', ' ', 'g'));
begin
  if auth.uid() is null then raise exception 'LOGIN_REQUIRED'; end if;
  if char_length(v_name) not between 1 and 20 then raise exception 'BAD_NICKNAME'; end if;
  insert into public.profiles (user_id, nickname) values (auth.uid(), v_name)
  on conflict (user_id) do update set nickname = excluded.nickname;
  return v_name;
end;
$$;

-- 제보 올리기: 같은 권역은 10분에 한 번, 하루 30건까지. 7일 지난 제보는 이때 함께 지웁니다
create or replace function public.post_report(p_region text, p_kind text, p_note text)
returns uuid
language plpgsql security definer set search_path = ''
as $$
declare
  v_user uuid := auth.uid();
  v_id uuid;
begin
  if v_user is null then raise exception 'LOGIN_REQUIRED'; end if;
  if not exists (select 1 from public.profiles where user_id = v_user) then raise exception 'NICKNAME_REQUIRED'; end if;
  -- 동시에 여러 번 눌러도 한 건씩 처리
  perform pg_advisory_xact_lock(hashtextextended(v_user::text, 0));
  if exists (
    select 1 from public.reports
    where user_id = v_user and region_id = p_region and created_at > now() - interval '10 minutes'
  ) then raise exception 'COOLDOWN'; end if;
  if (select count(*) from public.reports where user_id = v_user and created_at > now() - interval '24 hours') >= 30 then
    raise exception 'DAILY_LIMIT';
  end if;
  delete from public.reports where created_at < now() - interval '7 days';
  insert into public.reports (user_id, region_id, kind, note)
  values (v_user, p_region, p_kind, btrim(coalesce(p_note, '')))
  returning id into v_id;
  return v_id;
end;
$$;

create or replace function public.delete_report(p_id uuid)
returns void
language sql security definer set search_path = ''
as $$
  delete from public.reports where id = p_id and user_id = auth.uid();
$$;

create or replace function public.flag_report(p_id uuid)
returns void
language plpgsql security definer set search_path = ''
as $$
begin
  if auth.uid() is null then raise exception 'LOGIN_REQUIRED'; end if;
  if not exists (select 1 from public.profiles where user_id = auth.uid()) then raise exception 'NICKNAME_REQUIRED'; end if;
  insert into public.report_flags (report_id, user_id)
  select id, auth.uid() from public.reports where id = p_id and user_id <> auth.uid()
  on conflict do nothing;
end;
$$;

-- 회원 탈퇴: 계정과 닉네임·제보·신고 기록을 모두 지웁니다
create or replace function public.delete_my_account()
returns void
language plpgsql security definer set search_path = ''
as $$
begin
  if auth.uid() is null then raise exception 'LOGIN_REQUIRED'; end if;
  delete from auth.users where id = auth.uid();
end;
$$;

revoke execute on function
  public.community_feed(), public.my_nickname(), public.set_nickname(text), public.post_report(text, text, text),
  public.delete_report(uuid), public.flag_report(uuid), public.delete_my_account()
from public, anon, authenticated;
grant execute on function public.community_feed() to anon, authenticated;
grant execute on function
  public.my_nickname(), public.set_nickname(text), public.post_report(text, text, text),
  public.delete_report(uuid), public.flag_report(uuid), public.delete_my_account()
to authenticated;
