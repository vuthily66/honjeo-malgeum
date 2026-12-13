import type { DerivedWeather, RegionId, WeatherSnapshot } from '../types/weather';
import { deriveWeather } from './weatherLogic';
import type { Report, ReportKind } from './community';

/**
 * 날씨 정확도 보정 — 기상청 권역 대표값보다 현장에 가까운 정보를 우선합니다.
 *   1) 내가 최근 1시간 안에 남긴 제보 (지금 눈으로 본 하늘)
 *   2) 내 GPS 위치 격자(5km)의 기상청 실황 (실시간 모드일 때)
 *   3) 권역 대표 지점의 기상청 실황 / 시뮬레이션
 */

/** 내 제보를 반영하는 시간 */
export const REPORT_OVERRIDE_MS = 60 * 60_000;

/** 권역마다 최근 1시간 안의 내 제보 중 가장 최근 것 */
export function myActiveReports(reports: readonly Report[], now: Date): Partial<Record<RegionId, Report>> {
  const result: Partial<Record<RegionId, Report>> = {};
  for (const report of reports) {
    if (!report.mine) continue;
    const age = now.getTime() - Date.parse(report.createdAt);
    // 화면 시계(now)는 1분마다 갱신되므로 방금 올린 제보는 now보다 조금 뒤일 수 있음 → 5분까지는 허용
    if (age < -5 * 60_000 || age > REPORT_OVERRIDE_MS) continue;
    const previous = result[report.regionId];
    if (!previous || previous.createdAt < report.createdAt) result[report.regionId] = report;
  }
  return result;
}

/** 제보한 하늘로 날씨를 바꿉니다 (기온·습도는 그대로) */
export function applyReport(weather: DerivedWeather, kind: ReportKind): DerivedWeather {
  const reading = { ...weather };
  if (kind === 'rain') {
    if (reading.precipType === 'none') reading.precipType = 'rain';
    reading.rain1h = Math.max(reading.rain1h, 1);
    reading.sky = 'overcast';
  } else if (kind === 'sunny') {
    reading.precipType = 'none';
    reading.rain1h = 0;
    reading.sky = 'clear';
    reading.windSpeed = Math.min(reading.windSpeed, 8.9);
  } else if (kind === 'cloudy') {
    reading.precipType = 'none';
    reading.rain1h = 0;
    reading.sky = 'overcast';
    reading.windSpeed = Math.min(reading.windSpeed, 8.9);
  } else {
    reading.windSpeed = Math.max(reading.windSpeed, 10);
  }
  return { ...deriveWeather(reading), approximate: weather.approximate, adjustedBy: 'myReport' };
}

export interface Adjustments {
  /** 권역별 내 제보 */
  reports: Partial<Record<RegionId, Report>>;
  /** 내 GPS 위치 격자의 실황 (그 위치가 속한 권역) */
  here: { regionId: RegionId; weather: DerivedWeather } | null;
}

/** 스냅샷의 권역 날씨에 보정을 적용 (바뀐 것이 없으면 같은 객체) */
export function adjustSnapshot(snapshot: WeatherSnapshot, { reports, here }: Adjustments): WeatherSnapshot {
  const ids = Object.keys(reports) as RegionId[];
  if (ids.length === 0 && !here) return snapshot;
  const regions = { ...snapshot.regions };
  if (here) regions[here.regionId] = { ...here.weather, adjustedBy: 'gps' };
  for (const id of ids) regions[id] = applyReport(regions[id], reports[id]!.kind);
  return { ...snapshot, regions };
}

/** 관광지 날씨에도 그 권역의 내 제보를 적용 */
export function adjustSpot(weather: DerivedWeather, regionId: RegionId, reports: Partial<Record<RegionId, Report>>): DerivedWeather {
  const report = reports[regionId];
  return report ? applyReport(weather, report.kind) : weather;
}
