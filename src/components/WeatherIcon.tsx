import {
  Cloud,
  CloudDrizzle,
  CloudMoon,
  CloudRain,
  CloudRainWind,
  CloudSnow,
  CloudSun,
  Moon,
  Sun,
  Wind,
  type LucideIcon,
} from 'lucide-react';
import type { DerivedWeather } from '../types/weather';
import { STRONG_WIND_MS } from '../lib/weatherLogic';
import { TONE_STYLES } from '../lib/styles';
import { cn } from '../lib/cn';

function pickIcon(weather: DerivedWeather, night: boolean): LucideIcon {
  switch (weather.condition) {
    case 'clear':
      return night ? Moon : Sun;
    case 'partlyCloudy':
      return night ? CloudMoon : CloudSun;
    case 'overcast':
      return Cloud;
    case 'windy':
      return Wind;
    case 'snow':
      return CloudSnow;
    case 'rain':
      if (weather.precipType === 'drizzle') return CloudDrizzle;
      return weather.windSpeed >= STRONG_WIND_MS ? CloudRainWind : CloudRain;
  }
}

interface WeatherIconProps {
  weather: DerivedWeather;
  night?: boolean;
  className?: string;
  /** 날씨 톤 색을 입힐지 여부 */
  colored?: boolean;
  strokeWidth?: number;
}

export function WeatherIcon({ weather, night = false, className, colored = true, strokeWidth = 2 }: WeatherIconProps) {
  const Icon = pickIcon(weather, night);
  const sunny = weather.condition === 'clear' && !night;
  return (
    <Icon
      aria-hidden
      strokeWidth={strokeWidth}
      className={cn(colored && TONE_STYLES[weather.tone].icon, colored && sunny && 'fill-amber-300/50', className)}
    />
  );
}
