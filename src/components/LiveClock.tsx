import { useNow } from '../hooks/useNow';
import { useI18n } from '../i18n/context';
import { formatKstDateTime } from '../i18n/labels';

/** 1초마다 갱신되는 KST 시계 (부모 전체가 매초 다시 그려지지 않도록 분리) */
export function LiveClock({ className, timeOnly = false }: { className?: string; timeOnly?: boolean }) {
  const now = useNow(1000);
  const { t } = useI18n();
  return (
    <time dateTime={now.toISOString()} className={className}>
      {timeOnly ? formatKstDateTime(now, t).slice(-8) : formatKstDateTime(now, t)}
    </time>
  );
}
