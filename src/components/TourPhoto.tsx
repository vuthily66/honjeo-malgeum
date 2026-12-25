import { useState } from 'react';
import { useI18n } from '../i18n/context';

/**
 * 관광공사 사진 한 장과 출처. 제3유형(변경 금지)이 많아 자르거나 모서리를 깎지 않고 전체를 보여 줍니다.
 * 못 불러오면 사진 칸을 없앱니다.
 */
export function TourPhoto({ src, type }: { src: string; type?: string }) {
  const { t } = useI18n();
  const [failed, setFailed] = useState(false);
  if (failed) return null;
  return (
    <figure className="mt-1">
      <img src={src} alt="" decoding="async" onError={() => setFailed(true)} className="mx-auto block h-auto max-h-[60dvh] max-w-full" />
      <figcaption className="mt-1.5 text-xs text-slate-600">
        {t.find.photoBy}
        {type && (
          <>
            {' · '}
            <a
              href={`https://www.kogl.or.kr/info/licenseType${type}.do`}
              target="_blank"
              rel="noopener noreferrer license"
              className="underline underline-offset-2 hover:text-sky-700 focus-visible:outline-2 focus-visible:outline-sky-500"
            >
              {t.find.photoType(type)}
            </a>
          </>
        )}
      </figcaption>
    </figure>
  );
}
