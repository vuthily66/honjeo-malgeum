/**
 * 앱을 닫아도 오는 알림의 서버 설정을 한 번에 합니다 (supabase/PUSH-SETUP.md 2~5단계)
 *
 *   npx supabase login                     먼저 한 번 로그인
 *   node scripts/setup-push.mjs 프로젝트ID
 *
 * 비밀 값은 여기서 새로 만들어 Supabase에만 넣고, 화면·프로젝트 폴더에는 남기지 않습니다. 화면에는 공개 키만 보여 줍니다.
 * 공개 키는 src/lib/pushKey.ts 에 써 넣습니다. 다시 실행하면 키가 새로 바뀌므로 앱도 다시 배포해야 합니다.
 */
import { spawnSync } from 'node:child_process';
import { createECDH, randomBytes } from 'node:crypto';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ref = process.argv[2] ?? '';
if (!/^[a-z0-9]{20}$/.test(ref)) {
  console.error('프로젝트ID를 넣어 주세요. 예: node scripts/setup-push.mjs abcdefghijklmnopqrst');
  process.exit(1);
}
const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const url = `https://${ref}.supabase.co/functions/v1/weather-push`;

function supabase(title, ...args) {
  console.log(`\n▶ ${title}`);
  // Windows에서는 npx가 .cmd라 셸로 실행해야 함. 값은 모두 여기서 정한 것이고 경로만 따옴표로 묶음
  const command = ['npx', '-y', 'supabase', ...args, `--remote=${ref}`, '--yes'].map((arg) => (/[\s\\]/.test(arg) ? `"${arg}"` : arg)).join(' ');
  const { status } = spawnSync(command, { shell: true, cwd: root, stdio: ['ignore', 'inherit', 'inherit'] });
  if (status !== 0) throw new Error(`‘${title}’에서 멈췄어요. 위의 오류 문구를 확인해 주세요.`);
}

const temp = mkdtempSync(path.join(tmpdir(), 'push-setup-'));
try {
  const keys = createECDH('prime256v1');
  keys.generateKeys();
  const publicKey = keys.getPublicKey('base64url');
  // 앞자리가 0이면 짧게 나오므로 32바이트로 맞춤
  const privateKey = Buffer.concat([Buffer.alloc(32), keys.getPrivateKey()]).subarray(-32).toString('base64url');
  const cronSecret = randomBytes(32).toString('hex');

  const envFile = path.join(temp, 'secrets.env');
  writeFileSync(envFile, `VAPID_PUBLIC_KEY=${publicKey}\nVAPID_PRIVATE_KEY=${privateKey}\nCRON_SECRET=${cronSecret}\n`, { mode: 0o600 });
  const vaultFile = path.join(temp, 'vault.sql');
  writeFileSync(
    vaultFile,
    `do $$
declare
  v record;
  v_id uuid;
begin
  for v in select * from (values ('weather_push_url', '${url}'), ('weather_push_secret', '${cronSecret}')) as t (name, secret) loop
    select id into v_id from vault.secrets where name = v.name;
    if v_id is null then perform vault.create_secret(v.secret, v.name);
    else perform vault.update_secret(v_id, v.secret);
    end if;
  end loop;
end $$;
`,
    { mode: 0o600 },
  );

  supabase('비밀 값 저장', 'secrets', 'set', '--env-file', envFile);
  supabase('함수 올리기', 'functions', 'deploy', 'weather-push', '--no-verify-jwt', '--use-api');
  supabase('예약에 쓸 값 저장', 'db', 'query', '--file', vaultFile);
  supabase('15분마다 확인하는 예약 켜기', 'db', 'query', '--file', path.join('supabase', 'push-schedule.sql'));

  console.log('\n▶ 함수 시험');
  let result = '';
  // 새 비밀 값이 함수에 퍼지는 데 몇 초 걸릴 수 있음
  for (let attempt = 0; attempt < 6; attempt++) {
    if (attempt > 0) await new Promise((resolve) => setTimeout(resolve, 5000));
    const response = await fetch(url, { method: 'POST', headers: { 'x-cron-secret': cronSecret }, signal: AbortSignal.timeout(60_000) }).catch(() => null);
    result = response ? `${response.status} ${(await response.text()).slice(0, 300)}` : '응답 없음';
    if (response?.ok) break;
  }
  console.log(result);
  if (!result.startsWith('200')) throw new Error('설정은 저장했지만 함수가 정상으로 답하지 않았어요.');

  const keyFile = path.join(root, 'src', 'lib', 'pushKey.ts');
  writeFileSync(keyFile, readFileSync(keyFile, 'utf8').replace(/VAPID_PUBLIC_KEY = '[^']*'/, `VAPID_PUBLIC_KEY = '${publicKey}'`));
  console.log('\n✅ 서버 설정이 끝났어요. 새 공개 키를 src/lib/pushKey.ts 에 넣었으니 앱을 다시 배포하세요.');
} catch (error) {
  console.error(`\n❌ ${error instanceof Error ? error.message : error}`);
  process.exitCode = 1;
} finally {
  rmSync(temp, { recursive: true, force: true });
}
