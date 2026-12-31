// The order questions are asked in, with skipping. Pure functions, unit tested with Node.
import type { Question } from './types.ts';

export interface QuizRun {
  /** Question indexes still to solve. The first one is on screen. */
  queue: number[];
  /** How many tries each question took, by question index; null until it is solved. */
  tries: (number | null)[];
  /** Questions Ezy skipped at least once. */
  skipped: number[];
}

export function startRun(total: number): QuizRun {
  return { queue: Array.from({ length: total }, (_, k) => k), tries: Array(total).fill(null), skipped: [] };
}

/** The last open question cannot be skipped: there is nothing left to do before it. */
export const canSkip = (r: QuizRun) => r.queue.length > 1;

/** Moves the question on screen behind all the others, so only skipped questions come back at the end. */
export function skipQuestion(r: QuizRun): QuizRun {
  if (!canSkip(r)) return r;
  const [now, ...rest] = r.queue;
  return { ...r, queue: [...rest, now], skipped: r.skipped.includes(now) ? r.skipped : [...r.skipped, now] };
}

/** Notes the tries for the question on screen, which stays there until `nextQuestion`. */
export function solveQuestion(r: QuizRun, tries: number): QuizRun {
  return { ...r, tries: r.tries.map((t, k) => (k === r.queue[0] ? tries : t)) };
}

export const nextQuestion = (r: QuizRun): QuizRun => ({ ...r, queue: r.queue.slice(1) });

/** Tries of the solved questions, in question order. */
export const solvedTries = (r: QuizRun): number[] => r.tries.filter((t) => t !== null);

/** An unfinished quiz as kept on the phone, so leaving it never undoes a wrong answer. */
export interface SavedRun {
  /** Weekly quest and stage it belongs to; null for practice. */
  week: string | null;
  stage: number | null;
  /** The questions as asked, with their options in the order Ezy saw them. */
  questions: Question[];
  order: QuizRun;
  /** Wrong options picked, by question index. */
  wrongBy: Record<number, number[]>;
  /** Options Eagle Eye removed, by question index. */
  hiddenBy: Record<number, number[]>;
  eagleUsed: number;
}

/** True once leaving would lose something: an answer, a skip or an Eagle Eye. */
export const runStarted = (r: Pick<SavedRun, 'order' | 'wrongBy' | 'eagleUsed'>) =>
  r.eagleUsed > 0 || r.order.skipped.length > 0 || r.order.tries.some((t) => t !== null) || Object.keys(r.wrongBy).length > 0;

/** Reads a saved run back. Null when it is damaged or belongs to another week or stage. */
export function parseRun(raw: string | null, week: string | null, stage: number | null): SavedRun | null {
  try {
    const r = JSON.parse(raw ?? 'null') as SavedRun | null;
    if (!r || r.week !== week || r.stage !== stage) return null;
    const n = r.questions.length;
    const ok = n > 0 && r.order.tries.length === n && r.order.queue.length > 0 && r.order.queue.every((k) => k >= 0 && k < n)
      && Array.isArray(r.order.skipped) && !!r.wrongBy && !!r.hiddenBy && typeof r.eagleUsed === 'number';
    return ok ? r : null;
  } catch {
    return null;
  }
}
