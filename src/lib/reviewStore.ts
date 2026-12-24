import { storage } from './storage';
import type { ReviewItem } from './review';

const key = (childId: string) => `ezysquest:review:${childId}`;

export function loadReview(childId: string): ReviewItem[] {
  try {
    const v = JSON.parse(storage.getItem(key(childId)) ?? '[]');
    return Array.isArray(v) ? v : [];
  } catch {
    return [];
  }
}

export function saveReview(childId: string, list: ReviewItem[]) {
  storage.setItem(key(childId), JSON.stringify(list));
}
