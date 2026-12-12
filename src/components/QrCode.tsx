import { useMemo } from 'react';
import { encodeQr } from '../lib/qr';
import { cn } from '../lib/cn';

interface QrCodeProps {
  text: string;
  /** 스크린 리더용 설명 */
  label: string;
  className?: string;
}

/** QR 코드 (SVG) — 밤 색상표에서도 스캐너가 읽도록 흰 바탕·검은 칸을 hex로 고정, 둘레 여백 4칸 */
export function QrCode({ text, label, className }: QrCodeProps) {
  const { size, path } = useMemo(() => {
    const modules = encodeQr(text);
    const parts: string[] = [];
    modules.forEach((row, y) =>
      row.forEach((dark, x) => {
        if (dark) parts.push(`M${x + 4} ${y + 4}h1v1h-1z`);
      }),
    );
    return { size: modules.length + 8, path: parts.join('') };
  }, [text]);

  return (
    <svg
      role="img"
      aria-label={label}
      viewBox={`0 0 ${size} ${size}`}
      shapeRendering="crispEdges"
      className={cn('block rounded-xl bg-[#ffffff]', className)}
    >
      <rect width={size} height={size} fill="#ffffff" />
      <path d={path} fill="#000000" />
    </svg>
  );
}
