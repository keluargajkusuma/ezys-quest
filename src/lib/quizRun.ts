// The order questions are asked in, with skipping. Pure functions, unit tested with Node.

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
