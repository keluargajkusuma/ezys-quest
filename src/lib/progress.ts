// Statistics about quiz results for parents: pure functions only, so they can be unit tested.
import type { QuizAttempt } from './types';
import { dayKey, shiftDay, weekStart } from './days.ts';

/** Below this average, a topic needs practice. */
export const PRACTICE_BELOW = 70;

/** Share of questions answered correctly, 0-100, or null when there are no quizzes. */
export function scoreOf(attempts: QuizAttempt[]): number | null {
  const total = attempts.reduce((t, a) => t + a.total, 0);
  return total ? Math.round((attempts.reduce((t, a) => t + a.correct, 0) / total) * 100) : null;
}

/** Quizzes of the last `days` calendar days, today included. null means all of them. */
export function inLastDays(attempts: QuizAttempt[], days: number | null, now = new Date()): QuizAttempt[] {
  if (days === null) return attempts;
  const from = shiftDay(dayKey(now), 1 - days);
  return attempts.filter((a) => dayKey(a.createdAt) >= from);
}

export interface TopicStat {
  subject: string;
  topic: string;
  tries: number;
  score: number;
  /** Score of the latest quiz. */
  last: number;
}

/** One entry per topic tried, weakest first. */
export function topicStats(attempts: QuizAttempt[]): TopicStat[] {
  const groups = new Map<string, QuizAttempt[]>();
  for (const a of attempts) {
    if (a.total > 0) groups.set(a.topic, [...(groups.get(a.topic) ?? []), a]);
  }
  return [...groups.values()]
    .map((xs) => {
      const latest = xs.reduce((m, a) => (a.createdAt > m.createdAt ? a : m));
      return { subject: latest.subject, topic: latest.topic, tries: xs.length, score: scoreOf(xs) ?? 0, last: scoreOf([latest]) ?? 0 };
    })
    .sort((a, b) => a.score - b.score || b.tries - a.tries || a.topic.localeCompare(b.topic));
}

export interface WeekStat {
  /** Monday of the week, as a day key. */
  start: string;
  quizzes: number;
  score: number | null;
}

/** The last `count` weeks, oldest first, ending with the current one. */
export function weeklyStats(attempts: QuizAttempt[], count: number, now = new Date()): WeekStat[] {
  const current = weekStart(dayKey(now));
  return Array.from({ length: count }, (_, i) => {
    const start = shiftDay(current, -7 * (count - 1 - i));
    const xs = attempts.filter((a) => weekStart(dayKey(a.createdAt)) === start);
    return { start, quizzes: xs.length, score: scoreOf(xs) };
  });
}
