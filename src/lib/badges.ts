import { allBattles } from './boss.ts';
import { GEAR_ITEMS } from './items.ts';
import { dayKey } from './days.ts';
import type { Snapshot } from './types.ts';

export interface Badge {
  id: string;
  name: string;
  how: string;
  color: string;
  /** Progress towards the goal, capped at `goal`. */
  have: number;
  goal: number;
  earned: boolean;
}

type Def = Omit<Badge, 'have' | 'earned'> & { count: (c: Counts) => number };

interface Counts {
  quizzes: number;
  correct: number;
  perfect: number;
  languages: number;
  subjectsCleared: number;
  fitness: number;
  fullDays: number;
  bossWins: number;
  topGear: number;
}

const DEFS: Def[] = [
  { id: 'first', name: 'First Steps', how: 'Finish your first quiz', color: '#2DE2FF', goal: 1, count: (c) => c.quizzes },
  { id: 'perfect', name: 'Perfect 10', how: 'Get every answer right in a quiz', color: '#FFB020', goal: 1, count: (c) => c.perfect },
  { id: 'sharp', name: 'Sharp Mind', how: 'Answer 100 questions correctly', color: '#2DE2FF', goal: 100, count: (c) => c.correct },
  { id: 'scholar', name: 'Scholar', how: 'Answer 500 questions correctly', color: '#8B5CF6', goal: 500, count: (c) => c.correct },
  { id: 'polyglot', name: 'Polyglot', how: 'Score 80% in an English and an Arabic quiz', color: '#3DDC97', goal: 2, count: (c) => c.languages },
  { id: 'allround', name: 'All-Rounder', how: 'Clear a topic in all four subjects', color: '#FFB020', goal: 4, count: (c) => c.subjectsCleared },
  { id: 'iron', name: 'Iron Will', how: 'Get 10 fitness challenges approved', color: '#FF8A4C', goal: 10, count: (c) => c.fitness },
  { id: 'quests', name: 'Quest Master', how: 'Finish all daily quests on 7 days', color: '#FF8A4C', goal: 7, count: (c) => c.fullDays },
  { id: 'slayer', name: 'Boss Slayer', how: 'Defeat a weekly boss', color: '#FF5A5F', goal: 1, count: (c) => c.bossWins },
  { id: 'legend', name: 'Legend', how: 'Defeat four weekly bosses', color: '#FF5A5F', goal: 4, count: (c) => c.bossWins },
  { id: 'armed', name: 'Fully Armed', how: 'Own Steel Plate and a Thunder Spear', color: '#9AA6B5', goal: 2, count: (c) => c.topGear },
];

/** Every badge with Ezy's progress. Earned badges stay earned: all counts only grow. */
export function badges(s: Snapshot, now = new Date()): Badge[] {
  const cleared = (subject: string) => s.attempts.some((a) => a.subject === subject && a.correct / a.total >= 0.8);
  const days = new Map<string, { q: number; f: boolean }>();
  for (const a of s.attempts) {
    const d = days.get(dayKey(a.createdAt)) ?? { q: 0, f: false };
    d.q++;
    days.set(dayKey(a.createdAt), d);
  }
  for (const x of s.submissions) {
    if (x.status !== 'approved') continue;
    const d = days.get(dayKey(x.createdAt)) ?? { q: 0, f: false };
    d.f = true;
    days.set(dayKey(x.createdAt), d);
  }
  const owns = (id: string) => s.purchases.some((p) => p.itemId === id);
  const steelOrBetter = (kind: 'armor' | 'weapon') => {
    const tiers = GEAR_ITEMS.filter((g) => g.kind === kind);
    return tiers.slice(2).some((g) => owns(g.id));
  };
  const c: Counts = {
    quizzes: s.attempts.length,
    correct: s.attempts.reduce((t, a) => t + a.correct, 0),
    perfect: s.attempts.filter((a) => a.total > 0 && a.correct === a.total).length,
    languages: ['English', 'Arabic'].filter(cleared).length,
    subjectsCleared: ['Maths', 'Science', 'English', 'Arabic'].filter(cleared).length,
    fitness: s.submissions.filter((x) => x.status === 'approved').length,
    fullDays: [...days.values()].filter((d) => d.q >= 2 && d.f).length,
    bossWins: allBattles(s, now).filter((b) => b.status === 'won').length,
    topGear: (steelOrBetter('armor') ? 1 : 0) + (steelOrBetter('weapon') ? 1 : 0),
  };
  return DEFS.map(({ count, ...d }) => {
    const have = Math.min(d.goal, count(c));
    return { ...d, have, earned: have >= d.goal };
  });
}
