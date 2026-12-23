import type { ReactNode } from 'react';
import { ArrowUp, type LucideIcon } from 'lucide-react';
import type { DerivedWeather } from '../types/weather';
import type { Photo } from '../data/photos';
import { useI18n } from '../i18n/context';
import { precipLabel, precipSummary, skyLabel, windDirLabel, conditionLabel } from '../i18n/labels';
import { TONE_STYLES } from '../lib/styles';
import { round1 } from '../lib/format';
import { cn } from '../lib/cn';
import { PhotoImg } from './PhotoImg';
import { WeatherIcon } from './WeatherIcon';

const CHIP = 'inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-bold';

interface SpotCardFrameProps {
  photo: Photo;
  /** 사진 위에 덮는 밤 그늘 */
  photoShade?: string;
  category: { icon: LucideIcon; label: string; chip: string };
  /** 사진 오른쪽 위: 이동 시간(낮) · 영업 상태(밤) */
  badge?: { icon?: LucideIcon; label: string; chip: string };
  name: string;
  /** 이름 아래 한 줄: 권역 · 운영 시간 */
  subtitle?: ReactNode;
  description: string;
  dimmed?: boolean;
  /** 맨 아래 버튼 */
  actions: ReactNode;
  children?: ReactNode;
}

/** 관광지 카드의 공통 틀 (낮 · 밤 · 날씨 없음이 같은 모양) */
export function SpotCardFrame({ photo, photoShade, category, badge, name, subtitle, description, dimmed = false, actions, children }: SpotCardFrameProps) {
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
      </div>
      <div className="flex flex-1 flex-col gap-3 p-4">
        <div>
          <h3 className="text-lg font-extrabold leading-snug text-slate-900">{name}</h3>
          {subtitle && <p className="mt-0.5 text-xs font-semibold text-slate-500">{subtitle}</p>}
          <p className="mt-1 text-sm leading-relaxed text-slate-600">{description}</p>
        </div>
        {children}
        <div className="mt-auto pt-1">{actions}</div>
      </div>
    </article>
  );
}

/** 카드의 날씨 칸: 하늘·강수 한 줄 + 기온 · 체감 · 풍속 · 강수확률 */
export function SpotWeather({ weather, night, nightTrip = false }: { weather: DerivedWeather; night: boolean; nightTrip?: boolean }) {
  const { t } = useI18n();
  const tone = TONE_STYLES[weather.tone];
  // 밤 카드는 별·구름이 중요해서 비가 와도 하늘 상태를 함께 적음
  const title = nightTrip
    ? [skyLabel(weather.sky, t), weather.precipType !== 'none' && precipLabel(weather.precipType, t)].filter(Boolean).join(' · ')
    : conditionLabel(weather, t);
  const tiles = [
    { label: nightTrip ? t.night.nightTemp : t.spotCard.temp, value: `${round1(weather.temp)}°`, unit: '' },
    { label: t.spotCard.feels, value: `${round1(weather.feelsLike)}°`, unit: '' },
    { label: t.spotCard.wind, value: `${round1(weather.windSpeed)}`, unit: 'm/s' },
    { label: t.spotCard.pop, value: weather.pop != null ? `${weather.pop}` : '—', unit: weather.pop != null ? '%' : '' },
  ];
  return (
    <div className={cn('rounded-2xl border p-3', tone.surface)}>
      <div className="flex items-center gap-3">
        <WeatherIcon weather={weather} night={night} className="size-8 shrink-0" />
        <div className="min-w-0 flex-1">
          <p className={cn('text-sm font-extrabold', tone.text)}>{title}</p>
          <p className="text-xs leading-snug text-slate-600">
            {precipSummary(weather, t)} · {t.weather.humidity(Math.round(weather.humidity))} ·{' '}
            <span className="whitespace-nowrap">
              <ArrowUp aria-hidden className="mr-0.5 inline size-3" style={{ transform: `rotate(${(weather.windDir + 180) % 360}deg)` }} />
              {windDirLabel(weather.windDir, t)}
            </span>
          </p>
        </div>
      </div>
      <dl className="mt-2.5 grid grid-cols-4 gap-1 text-center">
        {tiles.map(({ label, value, unit }) => (
          <div key={label} className="flex min-w-0 flex-col justify-between">
            <dt className="text-2xs font-semibold leading-tight text-slate-600">{label}</dt>
            <dd className="mt-0.5 text-sm font-extrabold tabular-nums text-slate-900">
              {value}
              {unit && <span className="ml-px text-2xs font-bold text-slate-600">{unit}</span>}
            </dd>
          </div>
        ))}
      </dl>
    </div>
  );
}
