// Game rules: pure functions only, so they can be unit tested with plain Node.
import type { Challenge, Snapshot } from './types';
import { GUARD_WINDOW_WEEKENDS, STARTER_IDS } from './items.ts';
import { dayKey, shiftDay, weekStart } from './days.ts';
import { allBattles } from './boss.ts';
import { boostOn, skillLevels, skillState, type SkillLevels } from './skills.ts';
import { BRACE_COINS, BRACE_XP, braceWeeks, fitnessCoins, paidSessionIds, perfectWeeks, QUEST_SUBJECTS, WEEK_BONUS_COINS, WEEK_BONUS_XP, WEEKLY_START } from './weekly.ts';

export { dayKey } from './days.ts';
export { boostOn, skillLevels, skillState, type SkillLevels, type SkillState } from './skills.ts';

export const XP_PER_LEVEL = 500;
export const XP_PER_CORRECT = 10;
export const HIGH_SCORE_BONUS_XP = 20;
export const DAILY_BONUS_XP = 50;
export const DAILY_BONUS_COINS = 15;

export function owns(s: Pick<Snapshot, 'purchases'>, itemId: string): boolean {
  return STARTER_IDS.includes(itemId) || s.purchases.some((p) => p.itemId === itemId);
}

/** Old rule for quizzes before the weekly system: 10 XP per correct answer, +20 at 80%, 1 coin each. */
export function quizReward(correct: number, total: number): { xp: number; coins: number } {
  if (total <= 0) return { xp: 0, coins: 0 };
  const bonus = correct / total >= 0.8 ? HIGH_SCORE_BONUS_XP : 0;
  return { xp: correct * XP_PER_CORRECT + bonus, coins: correct };
}

/** Days before the weekly system that earned the old daily bonus: 2 quizzes and an approved challenge. */
export function legacyBonusDays(s: Pick<Snapshot, 'attempts' | 'submissions'>): string[] {
  const quizzes = new Map<string, number>();
  for (const a of s.attempts) quizzes.set(dayKey(a.createdAt), (quizzes.get(dayKey(a.createdAt)) ?? 0) + 1);
  const fit = new Set(s.submissions.filter((x) => x.status === 'approved').map((x) => dayKey(x.createdAt)));
  return [...fit].filter((d) => d < WEEKLY_START && (quizzes.get(d) ?? 0) >= 2).sort();
}

export function rankTitle(level: number): string {
  if (level >= 15) return 'Legend';
  if (level >= 10) return 'Knight';
  if (level >= 5) return 'Explorer';
  return 'Rookie';
}

/**
 * Weekends in a row that Ezy played. A quiz or a fitness challenge on any day of the week (Monday to Sunday)
 * counts for that week's weekend, and the running week cannot break the streak before it ends.
 */
export function streak(s: Pick<Snapshot, 'attempts' | 'submissions'> & Partial<Pick<Snapshot, 'purchases'>>, now = new Date()): number {
  const guard = s.purchases ? skillState({ attempts: s.attempts, submissions: s.submissions, purchases: s.purchases }, 'guard', now) : null;
  const active = new Set([
    ...s.attempts.map((a) => weekStart(dayKey(a.createdAt))),
    ...s.submissions.filter((x) => x.status !== 'rejected').map((x) => weekStart(dayKey(x.createdAt))),
  ]);
  let week = weekStart(dayKey(now));
  if (!active.has(week)) week = shiftDay(week, -7);
  // Streak Guard: one missed weekend inside each window of weekends does not break the streak.
  let n = 0;
  let lastSkip = -Infinity;
  for (;;) {
    const lv = guard?.levelOn(week) ?? 0;
    if (active.has(week)) {
      n += 1;
    } else if (lv > 0 && n > 0 && n - lastSkip >= GUARD_WINDOW_WEEKENDS[lv - 1] && active.has(shiftDay(week, -7))) {
      lastSkip = n;
    } else {
      break;
    }
    week = shiftDay(week, -7);
  }
  return n;
}

/** Extra XP and coins (as fractions) that skills add to a quiz on a given day. */
export function quizBoost(lv: SkillLevels, day: string, subject: string, highScore: boolean): { xp: number; coins: number } {
  const subjectXp = subject === 'Maths' ? 'xpMaths' : subject === 'Science' ? 'xpScience' : subject === 'English' || subject === 'Arabic' ? 'xpLanguage' : null;
  return {
    xp: boostOn(lv, 'xpAll', day) + boostOn(lv, 'xpQuiz', day) + (subjectXp ? boostOn(lv, subjectXp, day) : 0)
      + (highScore ? boostOn(lv, 'xpHighScore', day) : 0),
    coins: boostOn(lv, 'coinsQuiz', day) + boostOn(lv, 'coinsAll', day),
  };
}

/** Extra XP and coins (as fractions) that skills add to an approved fitness challenge. */
export function fitnessBoost(lv: SkillLevels, day: string): { xp: number; coins: number } {
  return {
    xp: boostOn(lv, 'xpAll', day) + boostOn(lv, 'xpFitness', day),
    coins: boostOn(lv, 'coinsFitness', day) + boostOn(lv, 'coinsAll', day),
  };
}

export interface Stats {
  xp: number;
  coins: number;
  level: number;
  xpInLevel: number;
  title: string;
  /** Weekends in a row. */
  streak: number;
}

/**
 * XP and coins from the full history. Coins per week, without the boss and skills, add up to at most 1,040:
 * 480 from quest questions (4 subjects x 30 x 4), 400 from 5 fitness sessions (x 80, less when the target is not reached), 60 for wearing the
 * Myobrace all week and 100 for a perfect week.
 * Coin skills add their percentage on top.
 */
export function computeStats(s: Snapshot, now = new Date()): Stats {
  const byId = new Map<string, Challenge>(s.challenges.map((c) => [c.id, c]));
  const legacyDays = legacyBonusDays(s);
  let xp = legacyDays.length * DAILY_BONUS_XP;
  let coins = legacyDays.length * DAILY_BONUS_COINS;
  const lv = skillLevels(s, now);
  for (const a of s.attempts) {
    const b = quizBoost(lv, dayKey(a.createdAt), a.subject, a.total > 0 && a.correct / a.total >= 0.8);
    xp += a.xp + Math.round(a.xp * b.xp);
    coins += a.coins + Math.ceil(a.coins * b.coins);
  }
  const paid = paidSessionIds(s);
  for (const sub of s.submissions) {
    const c = byId.get(sub.challengeId);
    if (sub.status === 'approved' && c) {
      const b = fitnessBoost(lv, dayKey(sub.createdAt));
      xp += c.xp + Math.round(c.xp * b.xp);
      const base = dayKey(sub.createdAt) < WEEKLY_START ? c.coins : paid.has(sub.id) ? fitnessCoins(sub.value, sub.target) : 0;
      coins += base + Math.ceil(base * b.coins);
    }
  }
  const braced = braceWeeks(s, now).length;
  xp += braced * BRACE_XP;
  coins += braced * BRACE_COINS;
  for (const w of perfectWeeks(s, QUEST_SUBJECTS, now)) {
    xp += WEEK_BONUS_XP;
    coins += WEEK_BONUS_COINS + boostOn(lv, 'coinsPerfectWeek', w);
  }
  // Boss: a win drops a chest of coins and XP.
  for (const b of allBattles(s, now)) {
    if (b.status === 'won') {
      xp += b.boss.xp;
      coins += b.boss.coins + Math.round(b.boss.coins * boostOn(lv, 'chest', b.week));
    }
  }
  for (const p of s.purchases) coins -= p.price;
  // Pending redemptions reserve coins; rejected ones give them back.
  for (const r of s.redemptions) if (r.status !== 'rejected') coins -= r.price;
  const level = Math.floor(xp / XP_PER_LEVEL); // a new hero starts at level 0
  return { xp, coins, level, xpInLevel: xp % XP_PER_LEVEL, title: rankTitle(level), streak: streak(s, now) };
}

export interface TopicRef {
  subject: string;
  topic: string;
}

export function formatValue(kind: Challenge['kind'], v: number): string {
  if (kind === 'timed') {
    const m = Math.floor(v / 60);
    const sec = Math.round(v % 60);
    return m ? `${m}:${String(sec).padStart(2, '0')} min` : `${sec} sec`;
  }
  if (kind === 'distance') return `${v.toLocaleString('en-US', { maximumFractionDigits: 2 })} km`;
  return `${v} reps`;
}

export function shuffle<T>(xs: T[], rand = Math.random): T[] {
  const a = [...xs];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}
