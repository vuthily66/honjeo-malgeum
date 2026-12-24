-- 혼저맑음: 장소 후기 (표 2개 + 함수 4개)
-- 먼저 supabase/schema.sql 이 실행돼 있어야 합니다 (닉네임 표 profiles 를 씁니다).
-- Supabase 대시보드 > SQL Editor 에 전체를 붙여 넣고 한 번 실행하세요. 다시 실행해도 안전합니다. 기존 표는 바꾸지 않습니다.
--
-- 보안: 표는 RLS로 잠그고 권한도 주지 않습니다. 앱은 아래 함수로만 읽고 쓰며, 작성자는 언제나 로그인한 본인입니다.
-- 회원 탈퇴(delete_my_account)하면 후기와 신고 기록도 함께 지워집니다.

create table if not exists public.place_reviews (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (user_id) on delete cascade,
  -- 앱의 낮·밤 관광지(day:hyeopjae · night:saeyeongyo) 또는 검색한 장소(tour:126437 · kakao:12345)
  place_key text not null check (place_key ~ '^((day|night):[a-z0-9-]{1,60}|(tour|kakao):[0-9]{1,20})$'),
  rating smallint not null check (rating between 1 and 5),
  body text not null check (char_length(body) between 2 and 300),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  -- 한 사람이 한 곳에 하나 (다시 쓰면 고쳐짐)
  unique (user_id, place_key)
);
create index if not exists place_reviews_place on public.place_reviews (place_key, updated_at desc);

create table if not exists public.review_flags (
  review_id uuid not null references public.place_reviews (id) on delete cascade,
  user_id uuid not null references public.profiles (user_id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (review_id, user_id)
);

alter table public.place_reviews enable row level security;
alter table public.review_flags enable row level security;
revoke all on public.place_reviews, public.review_flags from public, anon, authenticated;

-- 한 장소의 후기 (로그인 없이도 볼 수 있음). 3명이 신고한 글과 내가 신고한 글은 빼고, 내 글은 늘 맨 앞에.
-- total · average 는 보이는 후기 전체의 개수와 평균 별점
create or replace function public.get_reviews(p_place text)
returns table (id uuid, rating smallint, body text, nickname text, updated_at timestamptz, mine boolean, total bigint, average numeric)
language sql stable security definer set search_path = ''
as $$
  select r.id, r.rating, r.body, p.nickname, r.updated_at, coalesce(r.user_id = auth.uid(), false),
         count(*) over (), round(avg(r.rating) over (), 1)
  from public.place_reviews r
  join public.profiles p on p.user_id = r.user_id
  where r.place_key = p_place
    and (
      r.user_id = auth.uid()
      or (
        (select count(*) from public.review_flags f where f.review_id = r.id) < 3
        and not exists (select 1 from public.review_flags f where f.review_id = r.id and f.user_id = auth.uid())
      )
    )
  order by coalesce(r.user_id = auth.uid(), false) desc, r.updated_at desc
  limit 100;
$$;

-- 후기 올리기·고치기: 새 후기는 하루 20개까지
create or replace function public.save_review(p_place text, p_rating int, p_body text)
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
  perform pg_advisory_xact_lock(hashtextextended(v_user::text, 1));
  if not exists (select 1 from public.place_reviews where user_id = v_user and place_key = p_place)
     and (select count(*) from public.place_reviews where user_id = v_user and created_at > now() - interval '24 hours') >= 20 then
    raise exception 'DAILY_LIMIT';
  end if;
  insert into public.place_reviews as r (user_id, place_key, rating, body)
  values (v_user, p_place, p_rating, btrim(coalesce(p_body, '')))
  on conflict (user_id, place_key) do update set rating = excluded.rating, body = excluded.body, updated_at = now()
  returning r.id into v_id;
  return v_id;
end;
$$;

create or replace function public.delete_review(p_id uuid)
returns void
language sql security definer set search_path = ''
as $$
  delete from public.place_reviews where id = p_id and user_id = auth.uid();
$$;

create or replace function public.flag_review(p_id uuid)
returns void
language plpgsql security definer set search_path = ''
as $$
begin
  if auth.uid() is null then raise exception 'LOGIN_REQUIRED'; end if;
  if not exists (select 1 from public.profiles where user_id = auth.uid()) then raise exception 'NICKNAME_REQUIRED'; end if;
  insert into public.review_flags (review_id, user_id)
  select id, auth.uid() from public.place_reviews where id = p_id and user_id <> auth.uid()
  on conflict do nothing;
end;
$$;

revoke execute on function
  public.get_reviews(text), public.save_review(text, int, text), public.delete_review(uuid), public.flag_review(uuid)
from public, anon, authenticated;
grant execute on function public.get_reviews(text) to anon, authenticated;
grant execute on function public.save_review(text, int, text), public.delete_review(uuid), public.flag_review(uuid) to authenticated;
