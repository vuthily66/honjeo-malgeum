# 앱을 닫아도 오는 날씨 알림 켜기

순서대로 한 번만 하면 됩니다. **마지막 6단계를 하기 전까지는 앱 화면이 바뀌지 않습니다.**
비밀 키(VAPID_PRIVATE_KEY, CRON_SECRET)는 채팅, GitHub, Vercel에 넣지 마세요. 아래 스크립트가 Supabase에만 넣습니다.

## 1. 표 만들기

Supabase 대시보드 → **SQL Editor** → `supabase/push.sql` 전체를 붙여 넣고 **Run**.
새 표 `push_subscriptions` 하나와 함수 두 개가 생깁니다. 기존 표는 바뀌지 않습니다.

## 2~5. 키 만들기, 함수 올리기, 예약 켜기 (한 번에)

먼저 Supabase에 로그인합니다. 브라우저가 열리면 안내대로 확인합니다.

```powershell
npx -y supabase login
```

이 프로젝트 폴더에서 실행합니다. `프로젝트ID` 는 Supabase 주소 `https://프로젝트ID.supabase.co` 의 앞부분입니다.

```powershell
node scripts/setup-push.mjs 프로젝트ID
```

비밀 값을 새로 만들어 화면에 보이지 않게 Supabase에 넣고, 함수를 올리고, 오전 7시부터 밤 10시 전까지 15분마다 확인하는 예약을 켭니다.
끝나면 **공개 키**를 `src/lib/pushKey.ts` 에 써 넣습니다. 다시 실행하면 키가 바뀌므로 6단계도 다시 해야 합니다.
앱 주소가 바뀌었다면 Edge Functions → Secrets 에 `APP_URL` 도 넣습니다(기본값 `https://honjeo-malgeum.vercel.app`).

## 6. 앱에서 보이게 하기

바뀐 `src/lib/pushKey.ts` 를 커밋하고 앱을 다시 배포합니다.
Vercel에는 `VITE_SUPABASE_URL` 과 `VITE_SUPABASE_KEY` 가 이미 있어야 합니다.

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

예약을 멈추고, `src/lib/pushKey.ts` 의 키를 빈 문자열로 바꾼 뒤 다시 배포합니다.

```sql
select cron.unschedule('weather-push');
delete from public.push_subscriptions;
```
