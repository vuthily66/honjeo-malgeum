import type { Spot } from '../data/jeju';
import { LOCAL_ART } from '../data/localSpots';

/** 번갈아 보여 줄 종류: 분류마다 이름난 곳과 로컬 명소를 따로 봄 → 목록 앞쪽에 둘 다 나옴 */
export const spotKind = ({ id, category }: Pick<Spot, 'id' | 'category'>) => `${category}|${id in LOCAL_ART}`;

/**
 * 순위(rankOf)는 그대로 지키고, 순위가 같은 것끼리만 종류(keyOf)를 번갈아 놓습니다.
 * 예: 모두 ‘좋음’이면 해변만 줄줄이 나오지 않고 해변 · 오름 · 숲길 · 실내 순으로 섞임
 */
export function mixKinds<T>(sorted: readonly T[], rankOf: (item: T) => number, keyOf: (item: T) => string): T[] {
  const seen = new Map<string, number>();
  return sorted
    .map((item, index) => {
      const key = `${rankOf(item)}|${keyOf(item)}`;
      const turn = seen.get(key) ?? 0;
      seen.set(key, turn + 1);
      return { item, index, turn, rank: rankOf(item) };
    })
    .sort((a, b) => a.rank - b.rank || a.turn - b.turn || a.index - b.index)
    .map(({ item }) => item);
}
