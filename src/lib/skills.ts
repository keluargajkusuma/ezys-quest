// Skills: levels, training and rust, worked out from the full history (pure functions, unit tested with Node).
import type { Snapshot } from './types';
import {
  MAX_SKILL_LEVEL, RUST_AFTER_DAYS, SKILL_THRESHOLDS, SKILLS, skillById, skillItemId,
  type BoostKind, type SkillId, type TrainKind,
} from './items.ts';
import { dayKey, daysBetween, shiftDay } from './days.ts';

type History = Pick<Snapshot, 'attempts' | 'submissions' | 'purchases'>;

/**
 * A day earns the daily bonus when the child finished at least 2 quizzes
 * and had at least 1 fitness challenge approved that day.
 */
export function bonusDays(s: Pick<Snapshot, 'attempts' | 'submissions'>): string[] {
  const quizzes = new Map<string, number>();
  for (const a of s.attempts) quizzes.set(dayKey(a.createdAt), (quizzes.get(dayKey(a.createdAt)) ?? 0) + 1);
  const fit = new Set(s.submissions.filter((x) => x.status === 'approved').map((x) => dayKey(x.createdAt)));
  return [...fit].filter((d) => (quizzes.get(d) ?? 0) >= 2).sort();
}

/** Training points earned on each day, for one kind of training. */
function trainingByDay(s: Pick<Snapshot, 'attempts' | 'submissions'>, kind: TrainKind): Map<string, number> {
  const m = new Map<string, number>();
  const add = (day: string, n: number) => n > 0 && m.set(day, (m.get(day) ?? 0) + n);
  for (const a of s.attempts) {
    const d = dayKey(a.createdAt);
    if (kind === 'maths' && a.subject === 'Maths') add(d, a.correct);
    if (kind === 'science' && a.subject === 'Science') add(d, a.correct);
    const lang = a.subject === 'English' || a.subject === 'Arabic';
    if (kind === 'language' && lang) add(d, a.correct);
    if (kind === 'language2' && lang) add(d, a.correct * 2);
    if (kind === 'mathsci' && (a.subject === 'Maths' || a.subject === 'Science')) add(d, a.correct);
    if (kind === 'correct') add(d, a.correct);
    if (kind === 'highscore' && a.total && a.correct / a.total >= 0.8) add(d, 10);
  }
  if (kind === 'fitness') for (const x of s.submissions) if (x.status === 'approved') add(dayKey(x.createdAt), 10);
  if (kind === 'fullday') for (const d of bonusDays(s)) add(d, 15);
  if (kind === 'active') {
    const days = new Set([
      ...s.attempts.map((a) => dayKey(a.createdAt)),
      ...s.submissions.filter((x) => x.status === 'approved').map((x) => dayKey(x.createdAt)),
    ]);
    for (const d of days) add(d, 10);
  }
  return m;
}

export interface SkillState {
  id: SkillId;
  unlocked: boolean;
  /** Level that works right now: the paid level, unless rust pulled the points below it. */
  level: number;
  /** Highest level paid for. */
  paidLevel: number;
  points: number;
  /** Points needed for the next level, or null at the top. */
  nextAt: number | null;
  /** The next level can be paid for now. */
  canLevelUp: boolean;
  /** Days since Ezy last trained it. */
  idleDays: number;
  rusty: boolean;
  /** Level in effect at the start of each day, for boosts on past activity. */
  levelOn(day: string): number;
}

/** Level a skill reaches with these points, before payment caps it. */
function levelForPoints(points: number): number {
  let l = 1;
  while (l < MAX_SKILL_LEVEL && points >= SKILL_THRESHOLDS[l]) l += 1;
  return l;
}

/**
 * Points come from training, and after RUST_AFTER_DAYS idle days the skill
 * loses 10% of its points (at least 5) every day until Ezy trains it again.
 */
export function skillState(s: History, id: SkillId, now = new Date()): SkillState {
  const paid = (lv: number) => s.purchases.find((p) => p.itemId === skillItemId(id, lv));
  const unlock = paid(1);
  const today = dayKey(now);
  const def = skillById(id);
  if (!unlock || !def) {
    return { id, unlocked: false, level: 0, paidLevel: 0, points: 0, nextAt: SKILL_THRESHOLDS[0], canLevelUp: false, idleDays: 0, rusty: false, levelOn: () => 0 };
  }
  // Paid level on each day, so a level only counts from the day it was paid.
  const paidOn = (day: string) => {
    let l = 0;
    for (let lv = 1; lv <= MAX_SKILL_LEVEL; lv++) {
      const p = paid(lv);
      if (p && dayKey(p.createdAt) <= day) l = lv;
      else break;
    }
    return l;
  };
  const train = trainingByDay(s, def.train);
  const start = dayKey(unlock.createdAt);
  const levels = new Map<string, number>();
  let points = 0;
  let lastTrained = start;
  for (let day = start; day <= today; day = shiftDay(day, 1)) {
    levels.set(day, Math.min(paidOn(day), levelForPoints(points)));
    const got = train.get(day) ?? 0;
    if (got > 0) {
      points += got;
      lastTrained = day;
    } else if (daysBetween(lastTrained, day) >= RUST_AFTER_DAYS) {
      points = Math.max(0, points - Math.max(5, Math.ceil(points * 0.1)));
    }
  }
  const paidLevel = paidOn(today);
  const level = Math.min(paidLevel, levelForPoints(points));
  const nextAt = paidLevel < MAX_SKILL_LEVEL ? SKILL_THRESHOLDS[paidLevel] : null;
  const idleDays = daysBetween(lastTrained, today);
  return {
    id, unlocked: true, level, paidLevel, points, nextAt,
    canLevelUp: nextAt !== null && points >= nextAt,
    idleDays, rusty: idleDays >= RUST_AFTER_DAYS,
    levelOn: (day) => levels.get(day) ?? (day > today ? level : 0),
  };
}

/** Every skill's state, worked out once. */
export type SkillLevels = Map<SkillId, SkillState>;

export function skillLevels(s: History, now = new Date()): SkillLevels {
  return new Map(SKILLS.filter((d) => s.purchases.some((p) => p.itemId === skillItemId(d.id, 1)))
    .map((d) => [d.id, skillState(s, d.id, now)]));
}

/** The total of one kind of boost on a day, from every skill that gives it. */
export function boostOn(lv: SkillLevels, kind: BoostKind, day: string): number {
  let total = 0;
  for (const d of SKILLS) if (d.boost?.kind === kind) total += d.boost.per * (lv.get(d.id)?.levelOn(day) ?? 0);
  return total;
}
