import type { RegionId } from '../types/weather';
import { useI18n } from '../i18n/context';
import { cn } from '../lib/cn';

/** 장소 이름 아래 작은 회색 글씨의 한국어 원래 이름 (택시·국내 지도 앱에 보여 주기용). 한국어가 없으면 이름만 */
export function PlaceName({ name, korean, className }: { name: string; korean: string; className?: string }) {
  return (
    <>
      {name}
      {korean && (
        <span lang="ko" className={cn('block text-xs font-medium leading-tight text-slate-500 [word-break:keep-all]', className)}>
          {korean}
        </span>
      )}
    </>
  );
}

export function RegionLabel({ id, className }: { id: RegionId; className?: string }) {
  const { place } = useI18n();
  return <PlaceName name={place.region(id).name} korean={place.korean.region(id)} className={className} />;
}
