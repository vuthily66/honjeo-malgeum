import { Camera, ChevronDown } from 'lucide-react';
import { PHOTO_CREDITS, licenseUrl } from '../data/photos';
import { useI18n } from '../i18n/context';

/** 바닥글 ‘사진 출처’: CC BY·CC BY-SA 조건(저작자·라이선스·원본 링크 표시)을 지키기 위한 목록 */
export function PhotoCredits() {
  const { t } = useI18n();
  return (
    <details className="group mx-auto max-w-7xl px-4 pb-8 text-xs text-slate-500 sm:px-6 lg:px-8">
      <summary className="inline-flex cursor-pointer list-none items-center gap-1.5 rounded-full px-1 font-bold text-slate-600 hover:text-slate-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-500 [&::-webkit-details-marker]:hidden">
        <Camera aria-hidden className="size-3.5" />
        {t.home.photoCredits} ({PHOTO_CREDITS.length})
        <ChevronDown aria-hidden className="size-3.5 transition group-open:rotate-180" />
      </summary>
      <p className="mt-2 leading-relaxed">{t.home.creditsIntro}</p>
      <ul className="mt-2 grid gap-x-6 gap-y-1 sm:grid-cols-2 lg:grid-cols-3">
        {PHOTO_CREDITS.map((photo) => (
          <li key={photo.page} className="truncate">
            <a href={photo.page} target="_blank" rel="noreferrer" className="hover:text-sky-700 hover:underline">
              {photo.title}
            </a>{' '}
            — {photo.artist},{' '}
            <LicenseLink license={photo.license} />
          </li>
        ))}
      </ul>
    </details>
  );
}

/** 라이선스 이름을 원문 링크로 (모르는 라이선스는 글자만) */
function LicenseLink({ license }: { license: string }) {
  const href = licenseUrl(license);
  if (!href) return <>{license}</>;
  return (
    <a href={href} target="_blank" rel="noreferrer license" className="underline decoration-slate-300 underline-offset-2 hover:text-sky-700">
      {license}
    </a>
  );
}
