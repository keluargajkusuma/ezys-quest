// Game rules: pure functions only, so they can be unit tested with plain Node.
import type { Challenge, Snapshot } from './types';
import {
  BRAIN_XP_PER_LEVEL, GUARD_WINDOW_DAYS, IRON_COINS_PER_LEVEL, MAX_SKILL_LEVEL, RUST_AFTER_DAYS,
  SKILL_THRESHOLDS, skillItemId, STARTER_IDS, type SkillId,
} from './items.ts';
import { dayKey, daysBetween, shiftDay } from './days.ts';
import { allBattles } from './boss.ts';

export { dayKey } from './days.ts';

export const XP_PER_LEVEL = 500;
export const XP_PER_CORRECT = 10;
export const HIGH_SCORE_BONUS_XP = 20;
export const DAILY_BONUS_XP = 50;
export const DAILY_BONUS_COINS = 15;

export function owns(s: Pick<Snapshot, 'purchases'>, itemId: string): boolean {
  return STARTER_IDS.includes(itemId) || s.purchases.some((p) => p.itemId === itemId);
}

type History = Pick<Snapshot, 'attempts' | 'submissions' | 'purchases'>;

/** Training points a skill earns on each day, from Ezy's activity. */
function trainingByDay(s: Pick<Snapshot, 'attempts' | 'submissions'>, id: SkillId): Map<string, number> {
  const m = new Map<string, number>();
  const add = (day: string, n: number) => n > 0 && m.set(day, (m.get(day) ?? 0) + n);
  if (id === 'eagle') for (const a of s.attempts) if (a.subject === 'Maths' || a.subject === 'Science') add(dayKey(a.createdAt), a.correct);
  if (id === 'second') for (const a of s.attempts) if (a.subject === 'English') add(dayKey(a.createdAt), a.correct * 2);
  if (id === 'brain') for (const a of s.attempts) if (a.total && a.correct / a.total >= 0.8) add(dayKey(a.createdAt), 10);
  if (id === 'iron') for (const x of s.submissions) if (x.status === 'approved') add(dayKey(x.createdAt), 10);
  if (id === 'guard') for (const d of bonusDays(s)) add(d, 15);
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
 * Works out a skill from the full history, so it needs no stored counters:
 * points come from training, and after RUST_AFTER_DAYS idle days the skill
 * loses 10% of its points (at least 5) every day until Ezy trains it again.
 */
export function skillState(s: History, id: SkillId, now = new Date()): SkillState {
  const paid = (lv: number) => s.purchases.find((p) => p.itemId === skillItemId(id, lv));
  const unlock = paid(1);
  const today = dayKey(now);
  if (!unlock) {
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
  const train = trainingByDay(s, id);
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



export function quizReward(correct: number, total: number): { xp: number; coins: number } {
  if (total <= 0) return { xp: 0, coins: 0 };
  const bonus = correct / total >= 0.8 ? HIGH_SCORE_BONUS_XP : 0;
  return { xp: correct * XP_PER_CORRECT + bonus, coins: correct };
}

export function rankTitle(level: number): string {
  if (level >= 15) return 'Legend';
  if (level >= 10) return 'Knight';
  if (level >= 5) return 'Explorer';
  return 'Rookie';
}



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

export function streak(s: Pick<Snapshot, 'attempts' | 'submissions'> & Partial<Pick<Snapshot, 'purchases'>>, now = new Date()): number {
  const guard = s.purchases ? skillState({ attempts: s.attempts, submissions: s.submissions, purchases: s.purchases }, 'guard', now) : null;
  const active = new Set([
    ...s.attempts.map((a) => dayKey(a.createdAt)),
    ...s.submissions.filter((x) => x.status !== 'rejected').map((x) => dayKey(x.createdAt)),
  ]);
  let day = dayKey(now);
  if (!active.has(day)) day = shiftDay(day, -1); // today not done yet keeps yesterday's streak alive
  // Streak Guard: one missed day inside each window of days does not break the streak.
  let n = 0;
  let lastSkip = -Infinity;
  for (;;) {
    const lv = guard?.levelOn(day) ?? 0;
    if (active.has(day)) {
      n += 1;
    } else if (lv > 0 && n > 0 && n - lastSkip >= GUARD_WINDOW_DAYS[lv - 1] && active.has(shiftDay(day, -1))) {
      lastSkip = n;
    } else {
      break;
    }
    day = shiftDay(day, -1);
  }
  return n;
}

export interface Stats {
  xp: number;
  coins: number;
  level: number;
  xpInLevel: number;
  title: string;
  streak: number;
}

export function computeStats(s: Snapshot, now = new Date()): Stats {
  const byId = new Map<string, Challenge>(s.challenges.map((c) => [c.id, c]));
  const bonuses = bonusDays(s).length;
  let xp = bonuses * DAILY_BONUS_XP;
  let coins = bonuses * DAILY_BONUS_COINS;
  const brain = skillState(s, 'brain', now);
  const iron = skillState(s, 'iron', now);
  for (const a of s.attempts) {
    xp += a.xp + Math.round(a.xp * brain.levelOn(dayKey(a.createdAt)) * BRAIN_XP_PER_LEVEL);
    coins += a.coins;
  }
  for (const sub of s.submissions) {
    const c = byId.get(sub.challengeId);
    if (sub.status === 'approved' && c) {
      xp += c.xp;
      coins += c.coins + Math.ceil(c.coins * iron.levelOn(dayKey(sub.createdAt)) * IRON_COINS_PER_LEVEL);
    }
  }
  // Weekly boss: a win drops a chest of coins and XP.
  for (const b of allBattles(s, now)) {
    if (b.status === 'won') {
      xp += b.boss.xp;
      coins += b.boss.coins;
    }
  }
  for (const p of s.purchases) coins -= p.price;
  // Pending redemptions reserve coins; rejected ones give them back.
  for (const r of s.redemptions) if (r.status !== 'rejected') coins -= r.price;
  const level = Math.floor(xp / XP_PER_LEVEL) + 1;
  return { xp, coins, level, xpInLevel: xp % XP_PER_LEVEL, title: rankTitle(level), streak: streak(s, now) };
}

export interface TopicRef {
  subject: string;
  topic: string;
}

export interface DailyQuests {
  quizzes: (TopicRef & { done: boolean })[];
  challenge: (Challenge & { done: boolean }) | null;
  doneCount: number;
  total: number;
}

/**
 * Picks today's quests. Choices only use activity from before today,
 * so finishing a quest doesn't swap it for another one.
 */
export function dailyQuests(s: Snapshot, topics: TopicRef[], now = new Date()): DailyQuests {
  const today = dayKey(now);
  const before = s.attempts.filter((a) => dayKey(a.createdAt) < today);
  const counts = (t: TopicRef) => before.filter((a) => a.topic === t.topic).length;
  const todays = s.attempts.filter((a) => dayKey(a.createdAt) === today);
  // Rotate by day so ties don't always pick the same topics.
  const dayNum = Math.floor(new Date(today).getTime() / 86400000);
  const ranked = topics
    .map((t, i) => ({ t, i, n: counts(t), r: (i + dayNum) % Math.max(topics.length, 1) }))
    .sort((a, b) => a.n - b.n || a.r - b.r);
  const picked: TopicRef[] = [];
  for (const { t } of ranked) {
    if (picked.length === 2) break;
    if (!picked.some((p) => p.subject === t.subject)) picked.push(t);
  }
  const quizzes = picked.map((t) => ({ ...t, done: todays.some((a) => a.topic === t.topic) }));

  const active = s.challenges.filter((c) => c.active);
  const subToday = s.submissions.filter((x) => dayKey(x.createdAt) === today && x.status !== 'rejected');
  let challenge: DailyQuests['challenge'] = null;
  if (active.length) {
    const c = active[dayNum % active.length];
    challenge = { ...c, done: subToday.some((x) => x.challengeId === c.id) };
  }
  const items = [...quizzes.map((q) => q.done), ...(challenge ? [challenge.done] : [])];
  return { quizzes, challenge, doneCount: items.filter(Boolean).length, total: items.length };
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
