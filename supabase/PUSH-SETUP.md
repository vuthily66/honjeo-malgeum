# 앱을 닫아도 오는 날씨 알림 켜기

순서대로 한 번만 하면 됩니다. **마지막 6단계를 하기 전까지는 앱 화면이 바뀌지 않습니다.**
비밀 키(Private Key, CRON_SECRET)는 채팅, GitHub, Vercel에 넣지 마세요. Supabase에만 넣습니다.

## 1. 표 만들기

Supabase 대시보드 → **SQL Editor** → `supabase/push.sql` 전체를 붙여 넣고 **Run**.
새 표 `push_subscriptions` 하나와 함수 두 개가 생깁니다. 기존 표는 바뀌지 않습니다.

## 2. 키 만들기

PowerShell에서 알림용 키 한 쌍을 만듭니다.

```powershell
npx web-push generate-vapid-keys
```

예약 실행용 비밀 값도 하나 만듭니다.

```powershell
[guid]::NewGuid().ToString('N') + [guid]::NewGuid().ToString('N')
```

나온 값 세 개(Public Key, Private Key, 긴 비밀 값)를 메모장에 잠깐 적어 두세요.

## 3. 함수에 비밀 값 넣기

Supabase → **Edge Functions** → **Secrets** 에 추가합니다.

| 이름 | 값 |
|---|---|
| `VAPID_PUBLIC_KEY` | Public Key |
| `VAPID_PRIVATE_KEY` | Private Key |
| `CRON_SECRET` | 긴 비밀 값 |

앱 주소가 바뀌었다면 `APP_URL` 도 넣습니다(기본값 `https://honjeo-malgeum.vercel.app`).

## 4. 함수 올리기

이 프로젝트 폴더에서 실행합니다. `프로젝트ID` 는 Supabase 주소 `https://프로젝트ID.supabase.co` 의 앞부분입니다.

```powershell
npx supabase login
```

```powershell
npx supabase functions deploy weather-push --use-api --project-ref 프로젝트ID
```

그다음 SQL Editor에서 두 값을 Vault에 넣습니다. 대괄호 부분만 바꾸세요. (이미 넣었다면 이름이 겹친다는 오류가 납니다.)

```sql
select vault.create_secret('https://[프로젝트ID].supabase.co/functions/v1/weather-push', 'weather_push_url');
select vault.create_secret('[CRON_SECRET에 넣은 값]', 'weather_push_secret');
```

## 5. 예약 켜기

SQL Editor에서 `supabase/push-schedule.sql` 을 실행합니다. 오전 7시부터 밤 10시 전까지 15분마다 확인합니다.

## 6. 앱에서 보이게 하기

Vercel → 프로젝트 → **Settings → Environment Variables** 에 `VITE_VAPID_PUBLIC_KEY` = **Public Key** 를 넣고 다시 배포합니다.
`VITE_SUPABASE_URL` 과 `VITE_SUPABASE_KEY` 는 이미 있어야 합니다.

## 7. 확인하기

1. 휴대폰으로 앱을 열고(아이폰은 홈 화면에 추가한 앱) 한 곳을 찜한 뒤 **앱을 닫아도 알림 받기** 를 켭니다.
2. SQL Editor에서 저장됐는지 봅니다. `1` 이상이면 됩니다.

   ```sql
   select count(*) from public.push_subscriptions;
   ```

3. 실제 변화를 기다리지 않고 시험하려면, 찜한 곳에 3시간 전 비가 왔던 것으로 기록을 바꿉니다. 지금 비가 오지 않으면 다음 확인 때(최대 15분) "비·눈이 그쳤어요"가 옵니다.
   **다른 사용자에게 틀린 알림이 가지 않게, 저장된 기기가 내 것 하나일 때만** 실행하세요. 둘 이상이면 아무것도 바꾸지 않습니다.

   ```sql
   update public.push_subscriptions s
   set states = (
     select jsonb_object_agg(p->>'key', jsonb_build_object('wet', true, 'windy', false, 'clear', false, 'observedAt', now() - interval '3 hours'))
     from jsonb_array_elements(s.places) p
   )
   where (select count(*) from public.push_subscriptions) = 1;
   ```

4. 앱을 완전히 닫고 기다립니다.

### 안 올 때

- 예약 실행 결과: `select status_code, content, error_msg, created from net._http_response order by created desc limit 5;`
  - `200` 정상 · `401` CRON_SECRET과 Vault 값이 다름 · `503` Secrets에 빠진 값이 있음(`missing`에 이름이 나옴) · `404` 함수 주소가 틀림
  - `noWeather` 가 0보다 크면 앱의 날씨 중계가 응답하지 않은 것입니다.
- 자세한 기록: Edge Functions → weather-push → **Logs**

## 끄기

예약을 멈추고, Vercel에서 `VITE_VAPID_PUBLIC_KEY` 를 지운 뒤 다시 배포합니다.

```sql
select cron.unschedule('weather-push');
delete from public.push_subscriptions;
```
