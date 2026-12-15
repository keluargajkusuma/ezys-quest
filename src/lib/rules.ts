// Game rules: pure functions only, so they can be unit tested with plain Node.
import type { Challenge, Snapshot } from './types';

export const XP_PER_LEVEL = 500;
export const XP_PER_CORRECT = 10;
export const HIGH_SCORE_BONUS_XP = 20;
export const DAILY_BONUS_XP = 50;
export const DAILY_BONUS_COINS = 15;

export function quizReward(correct: number, total: number): { xp: number; coins: number } {
  if (total <= 0) return { xp: 0, coins: 0 };
  const bonus = correct / total >= 0.8 ? HIGH_SCORE_BONUS_XP : 0;
  return { xp: correct * XP_PER_CORRECT + bonus, coins: correct };
}

export function rankTitle(level: number): string {
  if (level >= 15) return 'Legenda';
  if (level >= 10) return 'Ksatria';
  if (level >= 5) return 'Penjelajah';
  return 'Pemula';
}

/** Local calendar day, YYYY-MM-DD. */
export function dayKey(iso: string | Date): string {
  const d = typeof iso === 'string' ? new Date(iso) : iso;
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${d.getFullYear()}-${m}-${day}`;
}

function shiftDay(key: string, delta: number): string {
  const [y, m, d] = key.split('-').map(Number);
  return dayKey(new Date(y, m - 1, d + delta));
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

export function streak(s: Pick<Snapshot, 'attempts' | 'submissions'>, now = new Date()): number {
  const active = new Set([
    ...s.attempts.map((a) => dayKey(a.createdAt)),
    ...s.submissions.filter((x) => x.status !== 'rejected').map((x) => dayKey(x.createdAt)),
  ]);
  let day = dayKey(now);
  if (!active.has(day)) day = shiftDay(day, -1); // today not done yet keeps yesterday's streak alive
  let n = 0;
  while (active.has(day)) {
    n += 1;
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
  for (const a of s.attempts) {
    xp += a.xp;
    coins += a.coins;
  }
  for (const sub of s.submissions) {
    const c = byId.get(sub.challengeId);
    if (sub.status === 'approved' && c) {
      xp += c.xp;
      coins += c.coins;
    }
  }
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
    return m ? `${m}:${String(sec).padStart(2, '0')} menit` : `${sec} detik`;
  }
  if (kind === 'distance') return `${v.toLocaleString('id-ID', { maximumFractionDigits: 2 })} km`;
  return `${v} kali`;
}

export function shuffle<T>(xs: T[], rand = Math.random): T[] {
  const a = [...xs];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}
