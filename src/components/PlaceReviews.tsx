import { useCallback, useEffect, useId, useState, type FormEvent } from 'react';
import { Flag, PenLine, Star, Trash2 } from 'lucide-react';
import { useI18n } from '../i18n/context';
import { useFormat } from '../i18n/formatters';
import { cn } from '../lib/cn';
import { REVIEW_MAX, REVIEW_MIN, deleteReview, flagReview, isPlaceKey, loadReviews, saveReview, type Review, type ReviewList } from '../lib/reviews';
import { SHARING, useAccount } from '../lib/share';
import { ShareAccount } from './ShareAccount';

/** 처음에 보여 주는 후기 수 */
const FIRST = 3;
const SMALL =
  'inline-flex min-h-9 items-center gap-1 rounded-full px-2.5 text-xs font-semibold text-slate-500 transition hover:bg-slate-100 hover:text-slate-800 focus-visible:outline-2 focus-visible:outline-sky-500 disabled:opacity-50';

/** 장소 상세의 후기: 평균 별점 · 목록 · 쓰기. 서버 설정이 없거나 데모 모드면 나오지 않음 */
export function PlaceReviews({ placeKey }: { placeKey: string }) {
  return SHARING && isPlaceKey(placeKey) ? <Reviews key={placeKey} placeKey={placeKey} /> : null;
}

function Reviews({ placeKey }: { placeKey: string }) {
  const { t } = useI18n();
  const format = useFormat();
  const account = useAccount();
  const userId = account.user?.id;
  const checking = account.user === undefined;
  // undefined: 불러오는 중, null: 후기 표를 아직 만들지 않음
  const [list, setList] = useState<ReviewList | null | undefined>(undefined);
  const [failed, setFailed] = useState(false);
  const [writing, setWriting] = useState(false);
  const [all, setAll] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');

  const load = useCallback(async () => {
    try {
      setList(await loadReviews(placeKey));
      setFailed(false);
    } catch {
      setFailed(true);
    }
  }, [placeKey]);

  // 로그인 상태가 정해진 뒤에 받아야 ‘내 후기’를 알 수 있음
  useEffect(() => {
    if (!checking) void load();
  }, [checking, userId, load]);

  if (list === null) return null;

  const mine = list?.reviews.find((review) => review.mine);
  const run = async (action: () => Promise<unknown>, done: string) => {
    setBusy(true);
    setMessage('');
    try {
      await action();
      setWriting(false);
      setMessage(done);
      await load();
    } catch (error) {
      setMessage(error instanceof Error && error.message === 'DAILY_LIMIT' ? t.reviews.dailyLimit : t.share.failed);
    } finally {
      setBusy(false);
    }
  };

  return (
    <section aria-label={t.reviews.title}>
      <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
        <h3 className="text-sm font-extrabold text-slate-900">{t.reviews.title}</h3>
        {!!list?.total && (
          <p className="inline-flex items-center gap-1 text-sm font-bold tabular-nums text-slate-900">
            <Star aria-hidden className="size-4 fill-amber-400 text-amber-500" />
            <span aria-hidden>{list.average.toFixed(1)}</span>
            <span className="sr-only">{t.reviews.stars(list.average)}</span>
            <span className="text-xs font-semibold text-slate-500">{t.reviews.count(list.total)}</span>
          </p>
        )}
        {list && !writing && (
          <button
            type="button"
            onClick={() => {
              setMessage('');
              setWriting(true);
            }}
            className="ml-auto inline-flex min-h-11 items-center gap-1.5 rounded-full px-3 text-sm font-bold text-sky-700 ring-1 ring-sky-200 transition hover:bg-sky-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-500"
          >
            <PenLine aria-hidden className="size-4" />
            {mine ? t.reviews.edit : t.reviews.write}
          </button>
        )}
      </div>

      {writing &&
        (account.user && account.nickname ? (
          <ReviewForm
            initial={mine}
            busy={busy}
            onSave={(rating, body) => void run(() => saveReview(placeKey, rating, body), t.reviews.saved)}
            onCancel={() => setWriting(false)}
          />
        ) : (
          <div className="mt-2">
            <ShareAccount share={account} onToast={setMessage} prompt={t.reviews.loginPrompt} />
          </div>
        ))}
      <p role="status" className={cn('text-xs font-semibold text-slate-700', message && 'mt-2')}>
        {message}
      </p>

      {failed && !list ? (
        <p className="mt-2 text-xs text-slate-600">
          {t.reviews.loadFailed}{' '}
          <button type="button" onClick={() => void load()} className="min-h-9 font-bold text-sky-700 underline">
            {t.common.retry}
          </button>
        </p>
      ) : !list ? (
        <p className="mt-2 text-xs text-slate-500">{t.find.loading}</p>
      ) : list.reviews.length === 0 ? (
        !writing && <p className="mt-2 text-sm text-slate-600">{t.reviews.none}</p>
      ) : (
        <ul className="mt-1 divide-y divide-slate-100">
          {(all ? list.reviews : list.reviews.slice(0, FIRST)).map((review) => (
            <li key={review.id} className="py-2.5">
              <div className="flex flex-wrap items-center gap-x-2">
                <Stars rating={review.rating} />
                <span className="text-xs font-bold text-slate-900 [overflow-wrap:anywhere]">{review.mine ? t.reviews.mine(review.author) : review.author}</span>
                <time dateTime={review.updatedAt} className="text-xs text-slate-500">
                  {format.date(review.updatedAt)}
                </time>
                {review.mine ? (
                  <button type="button" disabled={busy} onClick={() => void run(() => deleteReview(review.id), t.reviews.deleted)} className={cn(SMALL, 'ml-auto')}>
                    <Trash2 aria-hidden className="size-3.5" />
                    {t.reviews.remove}
                  </button>
                ) : (
                  account.nickname && (
                    <button type="button" disabled={busy} onClick={() => void run(() => flagReview(review.id), t.reviews.flagged)} className={cn(SMALL, 'ml-auto')}>
                      <Flag aria-hidden className="size-3.5" />
                      {t.share.flag}
                    </button>
                  )
                )}
              </div>
              <p className="mt-1 whitespace-pre-line text-sm leading-relaxed text-slate-700 [overflow-wrap:anywhere]">{review.body}</p>
            </li>
          ))}
        </ul>
      )}
      {list && !all && list.reviews.length > FIRST && (
        <button type="button" onClick={() => setAll(true)} className="min-h-11 w-full rounded-full text-sm font-bold text-sky-700 hover:bg-sky-50 focus-visible:outline-2 focus-visible:outline-sky-500">
          {t.reviews.more(list.reviews.length - FIRST)}
        </button>
      )}
    </section>
  );
}

function Stars({ rating }: { rating: number }) {
  const { t } = useI18n();
  return (
    <span role="img" aria-label={t.reviews.stars(rating)} className="inline-flex">
      {[1, 2, 3, 4, 5].map((n) => (
        <Star key={n} aria-hidden className={cn('size-3.5', n <= rating ? 'fill-amber-400 text-amber-500' : 'text-slate-300')} />
      ))}
    </span>
  );
}

interface ReviewFormProps {
  initial?: Review;
  busy: boolean;
  onSave: (rating: number, body: string) => void;
  onCancel: () => void;
}

function ReviewForm({ initial, busy, onSave, onCancel }: ReviewFormProps) {
  const { t } = useI18n();
  const id = useId();
  const [rating, setRating] = useState(initial?.rating ?? 0);
  const [body, setBody] = useState(initial?.body ?? '');
  const ready = rating > 0 && body.trim().length >= REVIEW_MIN;
  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (ready && !busy) onSave(rating, body.trim());
  };
  return (
    <form onSubmit={submit} className="mt-2 rounded-2xl bg-slate-50 p-3 ring-1 ring-slate-200">
      <fieldset>
        <legend className="text-xs font-bold text-slate-700">{t.reviews.rating}</legend>
        <div className="-ml-2 flex">
          {[1, 2, 3, 4, 5].map((n) => (
            <label key={n} className="grid size-11 cursor-pointer place-items-center rounded-full has-focus-visible:outline-2 has-focus-visible:outline-sky-500">
              <input type="radio" name={`${id}-rating`} value={n} checked={rating === n} onChange={() => setRating(n)} aria-label={t.reviews.stars(n)} className="sr-only" />
              <Star aria-hidden className={cn('size-7', n <= rating ? 'fill-amber-400 text-amber-500' : 'text-slate-400')} />
            </label>
          ))}
        </div>
      </fieldset>
      <label htmlFor={`${id}-body`} className="mt-1 block text-xs font-bold text-slate-700">
        {t.reviews.body}
      </label>
      <textarea
        id={`${id}-body`}
        value={body}
        maxLength={REVIEW_MAX}
        rows={3}
        placeholder={t.reviews.placeholder}
        onChange={(event) => setBody(event.target.value)}
        // 휴대폰에서 누를 때 화면이 확대되지 않게 16px
        className="mt-1 w-full resize-none rounded-xl bg-white px-3 py-2.5 text-base text-slate-900 ring-1 ring-slate-200 placeholder:text-slate-500 focus-visible:outline-2 focus-visible:outline-sky-500"
      />
      <p className="mt-1 flex justify-between gap-3 text-xs text-slate-500">
        <span>{t.reviews.publicNote}</span>
        <span className="shrink-0 tabular-nums">
          {body.length}/{REVIEW_MAX}
        </span>
      </p>
      <div className="mt-2 flex gap-2">
        <button
          type="submit"
          disabled={busy || !ready}
          className="min-h-11 flex-1 rounded-full bg-sky-600 px-4 text-sm font-bold text-white transition hover:bg-sky-700 disabled:opacity-45 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-500"
        >
          {t.reviews.submit}
        </button>
        <button type="button" onClick={onCancel} className="min-h-11 rounded-full px-4 text-sm font-bold text-slate-600 hover:bg-slate-200 focus-visible:outline-2 focus-visible:outline-sky-500">
          {t.share.cancel}
        </button>
      </div>
    </form>
  );
}
