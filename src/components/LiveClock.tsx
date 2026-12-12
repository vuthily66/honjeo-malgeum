import { useNow } from '../hooks/useNow';
import { formatKstDateTime } from '../lib/format';

/** 1초마다 갱신되는 KST 시계 (부모 전체가 매초 다시 그려지지 않도록 분리) */
export function LiveClock({ className }: { className?: string }) {
  const now = useNow(1000);
  return (
    <time dateTime={now.toISOString()} className={className}>
      {formatKstDateTime(now)}
    </time>
  );
}
