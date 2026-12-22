import { badges } from './badges.ts';
import { allBattles, type Boss } from './boss.ts';
import { computeStats } from './rules.ts';
import type { Snapshot } from './types.ts';

export type Celebration =
  | { kind: 'level'; level: number; title: string }
  | { kind: 'chest'; boss: Boss; coins: number; xp: number }
  | { kind: 'badge'; id: string; name: string; how: string; color: string };

/** What Ezy has already been shown. Stored per child on the phone. */
export interface Seen {
  level: number;
  /** Monday of the newest week whose chest was shown. */
  chestWeek: string;
  badges: string[];
}

/**
 * Moments to celebrate since `seen`, oldest kind first: bosses beaten, badges earned, then the level.
 * With nothing seen yet (a new phone), everything so far counts as seen and nothing is shown.
 */
export function newCelebrations(s: Snapshot, seen: Seen | null, now = new Date()): { show: Celebration[]; seen: Seen } {
  const stats = computeStats(s, now);
  const won = allBattles(s, now).filter((b) => b.status === 'won');
  const earned = badges(s, now).filter((b) => b.earned);
  const next: Seen = {
    level: stats.level,
    chestWeek: won.length ? won[won.length - 1].week : seen?.chestWeek ?? '',
    badges: earned.map((b) => b.id),
  };
  if (!seen) return { show: [], seen: next };
  const show: Celebration[] = [];
  for (const b of won) {
    if (b.week > seen.chestWeek) show.push({ kind: 'chest', boss: b.boss, coins: b.boss.coins, xp: b.boss.xp });
  }
  for (const b of earned) {
    if (!seen.badges.includes(b.id)) show.push({ kind: 'badge', id: b.id, name: b.name, how: b.how, color: b.color });
  }
  if (stats.level > seen.level) show.push({ kind: 'level', level: stats.level, title: stats.title });
  return { show, seen: { ...next, level: Math.max(next.level, seen.level) } };
}
