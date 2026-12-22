import { dayKey, shiftDay } from './days.ts';
import type { Question } from './types.ts';

/** A question Ezy got wrong, due again from `due` (a day key) until answered correctly. */
export interface ReviewItem {
  id: string;
  topic: string;
  due: string;
}

export const QUIZ_LENGTH = 10;

/** A wrong answer comes back tomorrow; a right answer clears it. */
export function updateReview(list: ReviewItem[], results: { q: Question; right: boolean }[], now = new Date()): ReviewItem[] {
  const tomorrow = shiftDay(dayKey(now), 1);
  const out = new Map(list.map((r) => [r.id, r]));
  for (const { q, right } of results) {
    if (right) out.delete(q.id);
    else out.set(q.id, { id: q.id, topic: q.topic, due: tomorrow });
  }
  return [...out.values()];
}

export function dueIds(list: ReviewItem[], topic: string | null, now = new Date()): string[] {
  const today = dayKey(now);
  return list.filter((r) => r.due <= today && (topic === null || r.topic === topic)).map((r) => r.id);
}

export function shuffled<T>(xs: T[], rand = Math.random): T[] {
  const a = [...xs];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/** Reading questions keep their order; everything else gets its options in a new order. */
function mixOptions(q: Question, rand: () => number): Question {
  const order = shuffled(q.options.map((_, k) => k), rand);
  return { ...q, options: order.map((k) => q.options[k]), answerIndex: order.indexOf(q.answerIndex) };
}

/**
 * Builds one quiz: questions due for review come first, the rest are random,
 * then the order and each question's options are shuffled.
 */
export function buildQuiz(pool: Question[], due: string[], rand = Math.random, size = QUIZ_LENGTH): Question[] {
  const dueSet = new Set(due);
  const review = shuffled(pool.filter((q) => dueSet.has(q.id)), rand).slice(0, size);
  const rest = shuffled(pool.filter((q) => !dueSet.has(q.id)), rand).slice(0, size - review.length);
  return shuffled([...review, ...rest], rand).map((q) => mixOptions(q, rand));
}
