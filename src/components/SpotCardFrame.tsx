import { PlaceName } from './PlaceName';
import type { ReactNode } from 'react';
import type { LucideIcon } from 'lucide-react';
import type { DerivedWeather } from '../types/weather';
import type { Photo } from '../data/photos';
import { useI18n } from '../i18n/context';
import { conditionLabel, precipLabel, skyLabel } from '../i18n/labels';
import { TONE_STYLES } from '../lib/styles';
import { cn } from '../lib/cn';
import type { FavoriteKey } from '../lib/favorites';
import { FavoriteButton } from './FavoriteButton';
import { PhotoImg } from './PhotoImg';
import { WeatherChips } from './WeatherChips';
import { WeatherIcon } from './WeatherIcon';

const CHIP = 'inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-bold';

interface SpotCardFrameProps {
  photo: Pick<Photo, 'src'>;
  /** 사진 위에 덮는 밤 그늘 */
  photoShade?: string;
  category: { icon: LucideIcon; label: string; chip: string };
  /** 사진 오른쪽 위: 이동 시간(낮) · 영업 상태(밤) */
  badge?: { icon?: LucideIcon; label: string; chip: string };
  /** 사진 아래쪽 뱃지: 방문 적합도 */
  verdict?: { label: string; chip: string };
  /** 찜 버튼 (사진 오른쪽 아래) */
  favorite: FavoriteKey;
  name: string;
  /** 한국어 원래 이름 (외국어 화면) */
  korean?: string;
  /** 이름 아래 한 줄: 권역 · 운영 시간 */
  subtitle?: ReactNode;
  description: string;
  dimmed?: boolean;
  /** 맨 아래 버튼 */
  actions: ReactNode;
  children?: ReactNode;
}

/** 관광지 카드의 공통 틀 (낮 · 밤 · 날씨 없음이 같은 모양) */
export function SpotCardFrame({ photo, photoShade, category, badge, verdict, favorite, name, korean = '', subtitle, description, dimmed = false, actions, children }: SpotCardFrameProps) {
  const CategoryIcon = category.icon;
  const BadgeIcon = badge?.icon;
  return (
    <article
      className={cn(
        'flex h-full flex-col overflow-hidden rounded-3xl bg-white shadow-soft ring-1 ring-slate-200',
        dimmed && 'opacity-70',
      )}
    >
      <div className="relative h-36 shrink-0">
        <PhotoImg photo={photo} className="absolute inset-0 size-full" />
        <span aria-hidden className={cn('absolute inset-0', photoShade ?? 'bg-linear-to-b from-black/35 to-transparent to-45%')} />
        <div className="absolute inset-x-3 top-3 flex flex-wrap items-center justify-between gap-2">
          <span className={cn(CHIP, 'ring-1', category.chip)}>
            <CategoryIcon aria-hidden className="size-3.5" />
            {category.label}
          </span>
          {badge && (
            <span className={cn(CHIP, 'ring-1', badge.chip)}>
              {BadgeIcon && <BadgeIcon aria-hidden className="size-3.5" />}
              {badge.label}
            </span>
          )}
        </div>
        {verdict && <span className={cn(CHIP, 'absolute bottom-3 left-3 mr-16 ring-1', verdict.chip)}>{verdict.label}</span>}
        <FavoriteButton id={favorite} name={name} className="absolute bottom-2 right-2" />
      </div>
      <div className="flex flex-1 flex-col gap-2.5 p-4">
        <div>
          <h3 className="text-lg font-extrabold leading-snug text-slate-900">
            <PlaceName name={name} korean={korean} />
          </h3>
          {subtitle && <p className="mt-0.5 text-xs font-semibold text-slate-500">{subtitle}</p>}
          <p className="mt-0.5 line-clamp-2 text-sm leading-snug text-slate-600">{description}</p>
        </div>
        {children}
        <div className="mt-auto pt-1">{actions}</div>
      </div>
    </article>
  );
}

/** 카드의 날씨 한 줄: 아이콘 · 기온 · 하늘 + 바람·강수 뱃지 (체감 온도는 상세정보에) */
export function SpotWeather({ weather, night, nightTrip = false }: { weather: DerivedWeather; night: boolean; nightTrip?: boolean }) {
  const { t } = useI18n();
  const tone = TONE_STYLES[weather.tone];
  // 밤 카드는 별·구름이 중요해서 비가 와도 하늘 상태를 함께 적음
  const title = nightTrip
    ? [skyLabel(weather.sky, t), weather.precipType !== 'none' && precipLabel(weather.precipType, t)].filter(Boolean).join(' · ')
    : conditionLabel(weather, t);
  return (
    <div className={cn('rounded-2xl border px-3 py-2', tone.surface)}>
      <div className="flex items-center gap-2">
        <WeatherIcon weather={weather} night={night} className="size-7 shrink-0" />
        <p className="text-lg font-extrabold leading-none tabular-nums text-slate-900">{Math.round(weather.temp)}°</p>
        <p className={cn('min-w-0 flex-1 text-sm font-extrabold leading-snug', tone.text)}>{title}</p>
      </div>
      <WeatherChips weather={weather} className="mt-1.5 [&>span]:bg-white/80" />
    </div>
  );
}
