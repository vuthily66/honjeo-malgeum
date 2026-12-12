import { Fragment, type ReactNode } from 'react';

const PLACEHOLDER = /\{(\w+)\}/g;

/**
 * '{name}은 {cond}' 같은 번역 문장의 자리표시자를 React 요소(강조 글씨 등)로 바꿉니다.
 * 언어마다 어순이 달라도 같은 자리표시자만 쓰면 그대로 동작합니다.
 */
export function fill(template: string, parts: Record<string, ReactNode>): ReactNode {
  const out: ReactNode[] = [];
  let last = 0;
  let index = 0;
  for (const match of template.matchAll(PLACEHOLDER)) {
    const start = match.index ?? 0;
    if (start > last) out.push(template.slice(last, start));
    const key = match[1];
    out.push(<Fragment key={index++}>{key in parts ? parts[key] : match[0]}</Fragment>);
    last = start + match[0].length;
  }
  if (last < template.length) out.push(template.slice(last));
  return <>{out}</>;
}

/** 자리표시자를 문자열로만 채울 때 (aria-label, 음성 안내 등) */
export function fillText(template: string, parts: Record<string, string | number>): string {
  return template.replace(PLACEHOLDER, (whole, key: string) => (key in parts ? String(parts[key]) : whole));
}
