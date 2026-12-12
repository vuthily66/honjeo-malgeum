import type { Lang } from '../types';
import { ko, type Messages } from './ko';
import { en } from './en';
import { vi } from './vi';
import { zh } from './zh';
import { ja } from './ja';
import { ru } from './ru';

export type { Messages };

/** 6개 언어 사전. 모두 합쳐도 수십 kB라 한 번에 불러옵니다(음성 지명 인식에도 전 언어 이름을 씁니다) */
export const MESSAGES: Record<Lang, Messages> = { ko, en, vi, zh, ja, ru };
