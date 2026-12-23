-- 혼저맑음: 날씨 확인 예약 (오전 7시~오후 10시, 15분마다)
-- 먼저 supabase/PUSH-SETUP.md 의 1~4단계를 마친 뒤 SQL Editor에서 실행하세요. 다시 실행하면 같은 예약을 덮어씁니다.
-- 비밀 값은 이 파일에 쓰지 않습니다. Vault에 넣은 weather_push_url · weather_push_secret 을 읽습니다.

create extension if not exists pg_cron;
create extension if not exists pg_net;

-- 시각은 UTC: 22~23시·0~12시 = 한국 7시~21시 57분. 기상청 실황이 매시 10분 이후에 나와서 12분부터
select cron.schedule(
  'weather-push',
  '12,27,42,57 22-23,0-12 * * *',
  $$
  select net.http_post(
    url := (select decrypted_secret from vault.decrypted_secrets where name = 'weather_push_url'),
    headers := jsonb_build_object(
      'content-type', 'application/json',
      'x-cron-secret', (select decrypted_secret from vault.decrypted_secrets where name = 'weather_push_secret')
    ),
    body := '{}'::jsonb,
    timeout_milliseconds := 60000
  );
  $$
);

-- 멈추려면:  select cron.unschedule('weather-push');
