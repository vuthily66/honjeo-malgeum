import { MapPin } from 'lucide-react';
import type { LatLng } from '../data/jeju';
import type { UserLocation } from '../hooks/useUserLocation';
import { haversineKm } from '../services/weatherApi';
import { cn } from '../lib/cn';
import { useI18n } from '../i18n/context';

/** 카카오맵 길찾기 링크 (목적지 이름은 한국어여야 카카오맵에서 정확히 보입니다) */
export const kakaoRouteUrl = (koreanName: string, [lat, lng]: LatLng) =>
  `https://map.kakao.com/link/to/${encodeURIComponent(koreanName)},${lat},${lng}`;

const formatKm = (km: number) => (km < 10 ? km.toFixed(1) : String(Math.round(km)));

/** [🗺️ 카카오맵 길찾기] 버튼 — 카카오 노란색은 밤 색상표에서도 그대로 보이도록 hex로 고정 */
export function KakaoLink({ name, position, compact = false, className }: { name: string; position: LatLng; compact?: boolean; className?: string }) {
  const { t } = useI18n();
  return (
    <a
      href={kakaoRouteUrl(name, position)}
      target="_blank"
      rel="noopener noreferrer"
      className={cn(
        'inline-flex items-center justify-center rounded-full bg-[#FEE500] font-bold text-[#191919] shadow-sm transition hover:bg-[#F5DC00] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-500',
        // compact: 카드의 버튼 3종 줄 (좁은 칸에서 두 줄로 접힘)
        compact ? 'min-h-11 gap-1 px-2 py-2 text-center text-xs leading-tight' : 'gap-1.5 px-4 py-2.5 text-sm',
        className,
      )}
    >
      <span aria-hidden>🗺️</span>
      {t.directions.kakao}
    </a>
  );
}

/** 지금 위치에서의 직선거리 (위치가 없으면 아무것도 안 그림) */
export function DistanceText({ position, from, className }: { position: LatLng; from: UserLocation | null; className?: string }) {
  const { t } = useI18n();
  if (!from) return null;
  const km = formatKm(haversineKm(from.position[0], from.position[1], position[0], position[1]));
  // 실제 GPS면 ‘내 위치에서’, 테스트 위치나 GPS를 못 써서 공항 기준이면 그 기준 장소를 밝힘
  const basis = from.fallback ? 'airport' : from.source;
  const text = basis === 'gps' ? t.directions.fromMe(km) : t.directions.fromPlace(km, t.map.gpsSources[basis]);
  return (
    <span title={t.directions.straightLine} className={cn('inline-flex items-center gap-1 text-xs font-semibold text-slate-600', className)}>
      <MapPin aria-hidden className="size-3.5 shrink-0 text-sky-600" />
      {text}
    </span>
  );
}

interface KakaoRouteProps {
  /** 한국어 장소 이름 */
  name: string;
  position: LatLng;
  /** 사용자 위치 (없으면 거리 표시 없이 버튼만) */
  from: UserLocation | null;
  className?: string;
}

/** [🗺️ 카카오맵 길찾기] 버튼 + 바로 옆에 지금 위치에서의 직선거리 */
export function KakaoRoute({ name, position, from, className }: KakaoRouteProps) {
  return (
    <div className={cn('flex flex-wrap items-center gap-x-2.5 gap-y-1.5', className)}>
      <KakaoLink name={name} position={position} />
      <DistanceText position={position} from={from} />
    </div>
  );
}
