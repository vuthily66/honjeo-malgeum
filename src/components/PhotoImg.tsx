import { useState } from 'react';
import type { Photo } from '../data/photos';
import { cn } from '../lib/cn';

/**
 * 관광지·권역 사진 (public/photos). 늦게 불러오고, 못 불러오면 하늘색 그라디언트만 남깁니다.
 * 장식용이라 기본은 alt=""(옆에 이름이 늘 함께 나옴). 출처는 바닥글 ‘사진 출처’에 모아 표시합니다.
 */
export function PhotoImg({ photo, className, alt = '' }: { photo: Pick<Photo, 'src'>; className?: string; alt?: string }) {
  const [failed, setFailed] = useState(false);
  return (
    <span className={cn('block overflow-hidden bg-linear-to-br from-sky-200 via-sky-100 to-amber-100', className)}>
      {!failed && (
        <img
          src={photo.src}
          alt={alt}
          loading="lazy"
          decoding="async"
          draggable={false}
          onError={() => setFailed(true)}
          className="size-full object-cover"
        />
      )}
    </span>
  );
}
