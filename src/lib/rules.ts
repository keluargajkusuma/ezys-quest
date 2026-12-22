// Game rules: pure functions only, so they can be unit tested with plain Node.
import type { Challenge, Snapshot } from './types';
import { GUARD_WINDOW_DAYS, STARTER_IDS } from './items.ts';
import { dayKey, shiftDay } from './days.ts';
import { allBattles } from './boss.ts';
import { bonusDays, boostOn, skillLevels, skillState, type SkillLevels } from './skills.ts';

export { dayKey } from './days.ts';
export { bonusDays, boostOn, skillLevels, skillState, type SkillLevels, type SkillState } from './skills.ts';

export const XP_PER_LEVEL = 500;
export const XP_PER_CORRECT = 10;
export const HIGH_SCORE_BONUS_XP = 20;
export const DAILY_BONUS_XP = 50;
export const DAILY_BONUS_COINS = 15;

export function owns(s: Pick<Snapshot, 'purchases'>, itemId: string): boolean {
  return STARTER_IDS.includes(itemId) || s.purchases.some((p) => p.itemId === itemId);
}

export function quizReward(correct: number, total: number): { xp: number; coins: number } {
  if (total <= 0) return { xp: 0, coins: 0 };
  const bonus = correct / total >= 0.8 ? HIGH_SCORE_BONUS_XP : 0;
  return { xp: correct * XP_PER_CORRECT + bonus, coins: correct };
}

/** Quizzes a day that earn coins. Later quizzes still earn XP, so extra practice is never wasted. */
export const COIN_QUIZZES_PER_DAY = 4;

/** How many more quizzes today will still earn coins. */
export function coinQuizzesLeft(s: Pick<Snapshot, 'attempts'>, now = new Date()): number {
  const today = dayKey(now);
  return Math.max(0, COIN_QUIZZES_PER_DAY - s.attempts.filter((a) => dayKey(a.createdAt) === today).length);
}

export function rankTitle(level: number): string {
  if (level >= 15) return 'Legend';
  if (level >= 10) return 'Knight';
  if (level >= 5) return 'Explorer';
  return 'Rookie';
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
  streak: number;
}

export function computeStats(s: Snapshot, now = new Date()): Stats {
  const byId = new Map<string, Challenge>(s.challenges.map((c) => [c.id, c]));
  const bonuses = bonusDays(s).length;
  let xp = bonuses * DAILY_BONUS_XP;
  let coins = bonuses * DAILY_BONUS_COINS;
  const lv = skillLevels(s, now);
  for (const d of bonusDays(s)) coins += boostOn(lv, 'coinsFullDay', d);
  for (const a of s.attempts) {
    const d = dayKey(a.createdAt);
    const b = quizBoost(lv, d, a.subject, a.total > 0 && a.correct / a.total >= 0.8);
    xp += a.xp + Math.round(a.xp * b.xp);
    coins += a.coins + Math.ceil(a.coins * b.coins);
  }
  for (const sub of s.submissions) {
    const c = byId.get(sub.challengeId);
    if (sub.status === 'approved' && c) {
      const b = fitnessBoost(lv, dayKey(sub.createdAt));
      xp += c.xp + Math.round(c.xp * b.xp);
      coins += c.coins + Math.ceil(c.coins * b.coins);
    }
  }
  // Weekly boss: a win drops a chest of coins and XP.
  for (const b of allBattles(s, now)) {
    if (b.status === 'won') {
      xp += b.boss.xp;
      coins += b.boss.coins + Math.round(b.boss.coins * boostOn(lv, 'chest', b.week));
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
/** `reviewTopics`: topics with questions due again today, picked first. */
export function dailyQuests(s: Snapshot, topics: TopicRef[], now = new Date(), reviewTopics: string[] = []): DailyQuests {
  const today = dayKey(now);
  const before = s.attempts.filter((a) => dayKey(a.createdAt) < today);
  const counts = (t: TopicRef) => before.filter((a) => a.topic === t.topic).length;
  const todays = s.attempts.filter((a) => dayKey(a.createdAt) === today);
  // Rotate by day so ties don't always pick the same topics.
  const dayNum = Math.floor(new Date(today).getTime() / 86400000);
  const ranked = topics
    .map((t, i) => ({ t, i, n: counts(t), r: (i + dayNum) % Math.max(topics.length, 1) }))
    .sort((a, b) => Number(reviewTopics.includes(b.t.topic)) - Number(reviewTopics.includes(a.t.topic)) || a.n - b.n || a.r - b.r);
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
