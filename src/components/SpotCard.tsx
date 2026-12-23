import { Car, Info, Lightbulb } from 'lucide-react';
import type { DerivedWeather, SpotAssessment } from '../types/weather';
import type { Spot } from '../data/jeju';
import { useI18n } from '../i18n/context';
import { assessText, suitabilityText } from '../i18n/labels';
import { CATEGORY_STYLES, SUITABILITY_EMOJI, SUITABILITY_STYLES } from '../lib/styles';
import { cn } from '../lib/cn';
import { SpotCardFrame, SpotWeather } from './SpotCardFrame';
import { CardArrival } from './ArrivalInfo';
import { DirectionsMenu } from './DirectionsMenu';
import { CctvButton, PriceTag, SpotActions, SpotFacts } from './SpotActions';
import { spotInfo } from '../data/spotInfo';
import { dayTarget } from '../lib/booking';
import { spotPhoto } from '../data/photos';

interface SpotCardProps {
  spot: Spot;
  weather: DerivedWeather;
  assessment: SpotAssessment;
  /** 현재 위치 권역에서 자동차 이동 시간(분), 같은 권역이면 0 */
  minutes: number;
  month: number;
  night: boolean;
  onOpenCctv: () => void;
}

export function SpotCard({ spot, weather, assessment, minutes, month, night, onOpenCctv }: SpotCardProps) {
  const { t, place } = useI18n();
  const text = place.spot(spot.id);
  const category = CATEGORY_STYLES[spot.category];
  const suitability = SUITABILITY_STYLES[assessment.level];
  const target = dayTarget(spot, weather);
  const info = spotInfo(spot.id);
  const seasonal = spot.seasonal && spot.seasonal.months.includes(month) ? (text.seasonal ?? spot.seasonal.text) : null;

  return (
    <SpotCardFrame
      photo={spotPhoto(spot.id, spot.regionId)}
      category={{ icon: category.icon, label: t.category[spot.category], chip: category.chip }}
      badge={{ icon: Car, label: minutes === 0 ? t.spotCard.inRegion : t.common.byCar(minutes), chip: 'bg-white text-slate-700 ring-slate-200' }}
      name={text.name}
      description={text.description}
      actions={
        <SpotActions target={target}>
          <CctvButton onClick={onOpenCctv} />
          <DirectionsMenu name={spot.name} position={spot.position} compact />
        </SpotActions>
      }
    >
      <SpotFacts target={target} info={info} />
      <PriceTag target={target} info={info} />
      <SpotWeather weather={weather} night={night} />
      <CardArrival target={target} />

      <div className={cn('rounded-2xl px-3 py-2 ring-1', suitability.badge)}>
        <p className="text-sm font-extrabold">
          {SUITABILITY_EMOJI[assessment.level]} {suitabilityText(assessment, t)}
        </p>
        <p className="mt-0.5 text-xs">{assessText(assessment, t)}</p>
      </div>

      {(seasonal || text.tip || weather.approximate) && (
        <div className="space-y-1.5 text-xs text-slate-600">
          {seasonal && <p className="font-bold text-rose-700">{seasonal}</p>}
          {text.tip && (
            <p className="flex items-start gap-1.5">
              <Lightbulb aria-hidden className="mt-px size-3.5 shrink-0 text-amber-500" />
              {text.tip}
            </p>
          )}
          {weather.approximate && (
            <p className="flex items-start gap-1.5">
              <Info aria-hidden className="mt-px size-3.5 shrink-0" />
              {t.spotCard.approximate}
            </p>
          )}
        </div>
      )}
    </SpotCardFrame>
  );
}
