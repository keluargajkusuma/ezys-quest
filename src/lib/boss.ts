// Weekly boss battle. Like the rest of the rules, the fight is worked out from
// the full history every time, so there is nothing extra to store or sync.
import type { Purchase, Snapshot } from './types';
import { GEAR_ITEMS } from './items.ts';
import { dayKey, daysBetween, shiftDay, weekStart } from './days.ts';
import { boostOn, skillLevels, type SkillLevels } from './skills.ts';

export interface Boss {
  id: string;
  name: string;
  hp: number;
  coins: number;
  xp: number;
  color: string;
  /** Extra damage per skipped quest. 0 for the base boss, raised by Ezy's DEF when the week starts. */
  power: number;
}

export const BOSSES: Boss[] = [
  { id: 'golem', name: 'Glitch Golem', hp: 550, coins: 120, xp: 100, color: '#2DE2FF', power: 0 },
  { id: 'hydra', name: 'Shadow Hydra', hp: 800, coins: 150, xp: 120, color: '#8B5CF6', power: 0 },
  { id: 'wyvern', name: 'Storm Wyvern', hp: 1000, coins: 180, xp: 150, color: '#FFB020', power: 0 },
  { id: 'titan', name: 'Void Titan', hp: 1250, coins: 220, xp: 200, color: '#FF5A5F', power: 0 },
];

export const HERO_HP = 100;
/** Bosses start with the week of this Monday. */
export const BOSS_START = '2026-12-14';

export const quizDamage = (correct: number, atk: number) => correct * (3 + atk);
export const challengeDamage = (atk: number) => 20 + 3 * atk;
/** Boss hit for each daily quest left undone (2 quizzes and 1 challenge a day). */
export const missDamage = (def: number, power = 0) => Math.max(3, 12 + power - def);

/**
 * The boss grows with Ezy. Using ATK and DEF as the week starts (Monday 00:00), the boss gets
 * +10% HP per ATK, +1 hit-back damage per 2 DEF, and a chest 5% bigger per point of ATK + DEF.
 * Gear still pays: damage per hit grows faster than the boss's HP, and DEF still cuts the hit-back.
 */
export function scaleBoss(b: Boss, atk: number, def: number): Boss {
  const grow = 1 + 0.05 * (atk + def);
  return {
    ...b,
    hp: Math.round((b.hp * (1 + 0.1 * atk)) / 10) * 10,
    power: Math.floor(def / 2),
    coins: Math.round(b.coins * grow),
    xp: Math.round(b.xp * grow),
  };
}

/** Battle ATK and DEF: the best weapon and armor Ezy owned at that moment, plus skill bonuses. */
export function battleStats(purchases: Purchase[], at: string = new Date().toISOString(), lv?: SkillLevels): { atk: number; def: number } {
  const best = (kind: 'armor' | 'weapon') =>
    Math.max(...GEAR_ITEMS.filter((g) => g.kind === kind && (g.price === 0 || purchases.some((p) => p.itemId === g.id && p.createdAt <= at)))
      .map((g) => g.power ?? 0));
  const day = dayKey(at);
  return {
    atk: best('weapon') + (lv ? boostOn(lv, 'atk', day) : 0),
    def: best('armor') + (lv ? boostOn(lv, 'def', day) : 0),
  };
}

export interface BattleEvent {
  at: string;
  who: 'hero' | 'boss';
  text: string;
  dmg: number;
}

export interface Battle {
  week: string;
  boss: Boss;
  bossHp: number;
  heroHp: number;
  /** Hero HP at the start of the week, with skill bonuses. */
  heroMax: number;
  status: 'fighting' | 'won' | 'lost';
  /** Ezy's ATK and DEF when the week started, which set the boss's strength. */
  scaledTo: { atk: number; def: number };
  /** Days left in the week, today included. */
  daysLeft: number;
  log: BattleEvent[];
}

type History = Pick<Snapshot, 'attempts' | 'submissions' | 'purchases' | 'challenges'>;

export function bossForWeek(week: string): Boss {
  const n = Math.floor(daysBetween(BOSS_START, week) / 7);
  return BOSSES[((n % BOSSES.length) + BOSSES.length) % BOSSES.length];
}

/** The fight for the week that holds `week` (any day in it). */
export function battleForWeek(s: History, day: string, now = new Date()): Battle {
  const week = weekStart(day);
  const today = dayKey(now);
  const end = shiftDay(week, 6);
  const inWeek = (iso: string) => {
    const d = dayKey(iso);
    return d >= week && d <= end && d <= today;
  };
  const byId = new Map(s.challenges.map((c) => [c.id, c]));
  const events: BattleEvent[] = [];
  const lv = skillLevels(s, now);
  const [wy, wm, wd] = week.split('-').map(Number);
  const scaledTo = battleStats(s.purchases, new Date(wy, wm - 1, wd).toISOString(), lv);
  const boss = scaleBoss(bossForWeek(week), scaledTo.atk, scaledTo.def);
  const dmg = (base: number, at: string, challenge: boolean) =>
    Math.round(base * (1 + boostOn(lv, 'dmgAll', dayKey(at)) + (challenge ? boostOn(lv, 'dmgChallenge', dayKey(at)) : 0)));

  for (const a of s.attempts) {
    if (!inWeek(a.createdAt) || a.correct <= 0) continue;
    const { atk } = battleStats(s.purchases, a.createdAt, lv);
    events.push({ at: a.createdAt, who: 'hero', dmg: dmg(quizDamage(a.correct, atk), a.createdAt, false), text: `${a.subject} quiz: ${a.correct} correct` });
  }
  for (const x of s.submissions) {
    if (!inWeek(x.createdAt) || x.status !== 'approved') continue;
    const { atk } = battleStats(s.purchases, x.createdAt, lv);
    events.push({ at: x.createdAt, who: 'hero', dmg: dmg(challengeDamage(atk), x.createdAt, true), text: byId.get(x.challengeId)?.title ?? 'Fitness challenge' });
  }
  // The boss strikes at the end of each finished day, once for every quest left undone.
  for (let d = week; d <= end && d < today; d = shiftDay(d, 1)) {
    const quizzes = Math.min(2, s.attempts.filter((a) => dayKey(a.createdAt) === d).length);
    const fit = s.submissions.some((x) => dayKey(x.createdAt) === d && x.status !== 'rejected') ? 1 : 0;
    const missed = 3 - quizzes - fit;
    if (missed <= 0) continue;
    const [y, m, dd] = d.split('-').map(Number);
    const at = new Date(y, m - 1, dd, 23, 59, 59).toISOString();
    const { def } = battleStats(s.purchases, at, lv);
    events.push({ at, who: 'boss', dmg: missed * missDamage(def, boss.power), text: `${missed} quest${missed > 1 ? 's' : ''} skipped` });
  }
  events.sort((a, b) => a.at.localeCompare(b.at));

  let bossHp = boss.hp;
  const heroMax = HERO_HP + Math.round(boostOn(lv, 'heroHp', week));
  let heroHp = heroMax;
  let status: Battle['status'] = 'fighting';
  const log: BattleEvent[] = [];
  for (const e of events) {
    if (status !== 'fighting') break;
    if (e.who === 'hero') bossHp = Math.max(0, bossHp - e.dmg);
    else heroHp = Math.max(0, heroHp - e.dmg);
    log.push(e);
    if (bossHp === 0) status = 'won';
    else if (heroHp === 0) status = 'lost';
  }
  if (status === 'fighting' && today > end) status = 'lost'; // the boss got away
  return { week, boss, bossHp, heroHp, heroMax, scaledTo, status, daysLeft: Math.max(0, daysBetween(today, end) + 1), log };
}

/** Every week since bosses started, oldest first, up to this week. */
export function allBattles(s: History, now = new Date()): Battle[] {
  const out: Battle[] = [];
  const thisWeek = weekStart(dayKey(now));
  for (let w = BOSS_START; w <= thisWeek; w = shiftDay(w, 7)) out.push(battleForWeek(s, w, now));
  return out;
}
