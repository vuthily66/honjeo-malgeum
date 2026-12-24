import { useId, useState, type FormEvent } from 'react';
import { useI18n } from '../i18n/context';
import { withBase } from '../lib/basePath';
import { NICKNAME_MAX, deleteAccount, logout, saveNickname, startKakaoLogin, type ShareState } from '../lib/share';

const LINK =
  'rounded font-semibold text-slate-500 underline underline-offset-2 hover:text-slate-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-500 disabled:opacity-50';

/** 커뮤니티: 카카오 로그인 · 닉네임 · 로그아웃 · 탈퇴 */
export function ShareAccount({ share, onToast, prompt }: { share: Pick<ShareState, 'user' | 'nickname'>; onToast: (message: string) => void; prompt?: string }) {
  const { t } = useI18n();
  const [busy, setBusy] = useState(false);
  const [editing, setEditing] = useState(false);
  const [leaving, setLeaving] = useState(false);
  const { user, nickname } = share;

  const run = async (action: () => Promise<void>, done?: string) => {
    setBusy(true);
    try {
      await action();
      setEditing(false);
      setLeaving(false);
      if (done) onToast(done);
    } catch {
      onToast(t.share.failed);
    } finally {
      setBusy(false);
    }
  };

  if (user === undefined || (user && nickname === undefined)) return null;

  return (
    <section aria-label={t.share.account} className="rounded-3xl bg-white p-4 ring-1 ring-slate-200">
      {!user ? (
        <>
          <p className="text-sm font-semibold text-slate-700">{prompt ?? t.share.prompt}</p>
          {/* 카카오 로그인 버튼 색(#FEE500)은 카카오 디자인 가이드 */}
          <button
            type="button"
            disabled={busy}
            onClick={() => void run(startKakaoLogin)}
            className="mt-3 w-full rounded-xl bg-[#FEE500] px-5 py-3 text-sm font-extrabold text-[#191919] transition hover:brightness-95 disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-500"
          >
            {t.share.kakao}
          </button>
          <p className="mt-2 text-2xs leading-snug text-slate-500">
            {t.share.consent}{' '}
            <a className={LINK} href={withBase('terms.html')} target="_blank" rel="noopener">
              {t.share.terms}
            </a>
            {' · '}
            <a className={LINK} href={withBase('privacy.html')} target="_blank" rel="noopener">
              {t.share.privacy}
            </a>
          </p>
        </>
      ) : nickname === null || editing ? (
        <NicknameForm
          initial={nickname ?? user.suggestedName}
          busy={busy}
          onSave={(name) => void run(() => saveNickname(name))}
          onCancel={nickname === null ? undefined : () => setEditing(false)}
        />
      ) : (
        <p className="text-sm font-semibold text-slate-700">{t.share.signedIn(nickname ?? '')}</p>
      )}

      {user && (
        <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2 text-xs">
          {nickname !== null && !editing && (
            <button type="button" className={LINK} onClick={() => setEditing(true)}>
              {t.share.changeNickname}
            </button>
          )}
          <button type="button" className={LINK} disabled={busy} onClick={() => void run(logout)}>
            {t.share.logout}
          </button>
          {!leaving && (
            <button type="button" className={LINK} onClick={() => setLeaving(true)}>
              {t.share.leave}
            </button>
          )}
        </div>
      )}
      {user && leaving && (
        <div role="alert" className="mt-3 rounded-2xl bg-rose-50 p-3 text-sm text-rose-800 ring-1 ring-rose-200">
          <p>{t.share.leaveWarning}</p>
          <div className="mt-2 flex gap-2">
            <button
              type="button"
              disabled={busy}
              onClick={() => void run(deleteAccount, t.share.left)}
              className="rounded-full bg-rose-600 px-4 py-1.5 text-xs font-bold text-white disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rose-600"
            >
              {t.share.leaveYes}
            </button>
            <button
              type="button"
              onClick={() => setLeaving(false)}
              className="rounded-full bg-white px-4 py-1.5 text-xs font-bold text-slate-700 ring-1 ring-slate-200 focus-visible:outline-2 focus-visible:outline-sky-500"
            >
              {t.share.cancel}
            </button>
          </div>
        </div>
      )}
    </section>
  );
}

function NicknameForm({
  initial,
  busy,
  onSave,
  onCancel,
}: {
  initial: string;
  busy: boolean;
  onSave: (name: string) => void;
  onCancel?: () => void;
}) {
  const { t } = useI18n();
  const id = useId();
  const [name, setName] = useState(initial);
  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (name.trim()) onSave(name.trim());
  };
  return (
    <form onSubmit={submit}>
      <label htmlFor={id} className="text-sm font-extrabold text-slate-900">
        {t.share.nickname}
      </label>
      <p className="text-xs text-slate-500">{t.share.nicknameHint}</p>
      <div className="mt-2 flex gap-2">
        <input
          id={id}
          type="text"
          value={name}
          maxLength={NICKNAME_MAX}
          autoComplete="nickname"
          onChange={(event) => setName(event.target.value)}
          className="min-w-0 flex-1 rounded-xl bg-white px-3 py-2.5 text-sm text-slate-900 ring-1 ring-slate-200 focus-visible:outline-2 focus-visible:outline-sky-500"
        />
        <button
          type="submit"
          disabled={busy || !name.trim()}
          className="shrink-0 rounded-xl bg-sky-600 px-4 text-sm font-bold text-white disabled:opacity-45 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-500"
        >
          {t.share.save}
        </button>
        {onCancel && (
          <button type="button" onClick={onCancel} className={`shrink-0 text-xs ${LINK}`}>
            {t.share.cancel}
          </button>
        )}
      </div>
    </form>
  );
}
