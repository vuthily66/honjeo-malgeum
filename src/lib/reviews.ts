import { callDb } from './share';

/**
 * 장소 후기 (Supabase — supabase/reviews.sql). 보는 것은 누구나, 쓰기·신고는 로그인하고 닉네임을 정한 사람만.
 * 한 사람이 한 곳에 하나를 쓰고, 다시 쓰면 고쳐집니다.
 */
export const REVIEW_MIN = 2;
export const REVIEW_MAX = 300;

export interface Review {
  id: string;
  rating: number;
  body: string;
  author: string;
  updatedAt: string;
  mine: boolean;
}

export interface ReviewList {
  reviews: Review[];
  total: number;
  /** 평균 별점 (후기가 없으면 0) */
  average: number;
}

export interface ReviewRow {
  id: string;
  rating: number;
  body: string;
  nickname: string;
  updated_at: string;
  mine: boolean;
  total: number;
  average: number | string;
}

export const toReviewList = (rows: readonly ReviewRow[]): ReviewList => ({
  reviews: rows.map(({ id, rating, body, nickname, updated_at, mine }) => ({ id, rating, body, author: nickname, updatedAt: updated_at, mine })),
  total: Number(rows[0]?.total ?? 0),
  average: Number(rows[0]?.average ?? 0),
});

/** DB가 받는 장소 이름인지 (supabase/reviews.sql 의 place_key 규칙과 같음) */
export const isPlaceKey = (key: string) => /^((day|night):[a-z0-9-]{1,60}|(tour|kakao):[0-9]{1,20})$/.test(key);

/** reviews.sql 을 아직 실행하지 않았으면 null (화면에서 후기 칸을 숨김) */
export async function loadReviews(place: string): Promise<ReviewList | null> {
  try {
    return toReviewList(await callDb<ReviewRow[]>('get_reviews', { p_place: place }));
  } catch (error) {
    if (error instanceof Error && /could not find the function/i.test(error.message)) return null;
    throw error;
  }
}

export const saveReview = (place: string, rating: number, body: string) =>
  callDb<string>('save_review', { p_place: place, p_rating: rating, p_body: body });
export const deleteReview = (id: string) => callDb('delete_review', { p_id: id });
export const flagReview = (id: string) => callDb('flag_review', { p_id: id });
