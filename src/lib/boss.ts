// Boss battles: weekly until the weekly quests started, monthly since. Like the rest of the rules,
// the fight is worked out from the full history every time, so there is nothing extra to store or sync.
import type { Purchase, Snapshot } from './types';
import { GEAR_ITEMS } from './items.ts';
import { dayKey, daysBetween, nextMonth, shiftDay } from './days.ts';
import { GAME_START, TRIAL_END } from './season.ts';
import { QUEST_SUBJECTS, questSpan, questWeek, WEEKLY_START, weeklyQuests } from './weekly.ts';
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
/** Old weekly boss: hit for each daily quest left undone (2 quizzes and 1 challenge a day). */
export const missDamage = (def: number, power = 0) => Math.max(3, 12 + power - def);
/** Monthly boss: hit at the end of each week for every weekly quest left unfinished (4 subjects and fitness). */
// A whole week of a quest left undone; a fully skipped week (6 quests) costs most, but not all, of the hero's HP.
export const weekMissDamage = (def: number, power = 0) => Math.round(1.4 * missDamage(def, power));
/**
 * A monthly boss has 1.5 times the HP and 4 times the chest of a weekly one. With starter gear a perfect week
 * hits for about 595 (120 first-try answers x 4, 5 sessions x 23), so about three good weeks out of four win it.
 */
export const MONTHLY_HP_SCALE = 1.5;
export const MONTHLY_CHEST_SCALE = 4;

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
  /** First day of the fight: a Monday for a weekly boss, the month's start for a monthly one. */
  week: string;
  /** Last day of the fight. */
  end: string;
  kind: 'week' | 'month';
  boss: Boss;
  bossHp: number;
  heroHp: number;
  /** Hero HP at the start of the fight, with skill bonuses. */
  heroMax: number;
  status: 'fighting' | 'won' | 'lost';
  /** Ezy's ATK and DEF when the fight started, which set the boss's strength. */
  scaledTo: { atk: number; def: number };
  /** Days left in the fight, today included. */
  daysLeft: number;
  log: BattleEvent[];
}

type History = Pick<Snapshot, 'attempts' | 'submissions' | 'purchases' | 'challenges'>;

export interface Period {
  start: string;
  end: string;
  kind: 'week' | 'month';
}

/**
 * Every fight up to `day`. In the trial: weekly ones, then one from the start of the weekly quests to the
 * end of the trial. The real game starts over with the first boss, one per calendar month.
 */
export function periodsUntil(day: string): Period[] {
  const out: Period[] = [];
  if (day >= GAME_START) {
    for (let m = GAME_START; m <= day; m = nextMonth(m)) out.push({ start: m, end: shiftDay(nextMonth(m), -1), kind: 'month' });
    return out;
  }
  for (let w = BOSS_START; w < WEEKLY_START && w <= day; w = shiftDay(w, 7)) out.push({ start: w, end: shiftDay(w, 6), kind: 'week' });
  if (WEEKLY_START <= day) out.push({ start: WEEKLY_START, end: TRIAL_END, kind: 'month' });
  return out;
}

export function bossForPeriod(index: number): Boss {
  return BOSSES[((index % BOSSES.length) + BOSSES.length) % BOSSES.length];
}

function fight(s: History, p: Period, index: number, now: Date): Battle {
  const today = dayKey(now);
  const inPeriod = (iso: string) => {
    const d = dayKey(iso);
    return d >= p.start && d <= p.end && d <= today;
  };
  const byId = new Map(s.challenges.map((c) => [c.id, c]));
  const events: BattleEvent[] = [];
  const lv = skillLevels(s, now);
  const [wy, wm, wd] = p.start.split('-').map(Number);
  const scaledTo = battleStats(s.purchases, new Date(wy, wm - 1, wd).toISOString(), lv);
  const base = bossForPeriod(index);
  const hk = p.kind === 'month' ? MONTHLY_HP_SCALE : 1;
  const ck = p.kind === 'month' ? MONTHLY_CHEST_SCALE : 1;
  const boss = scaleBoss({ ...base, hp: base.hp * hk, coins: base.coins * ck, xp: base.xp * ck }, scaledTo.atk, scaledTo.def);
  const dmg = (amount: number, at: string, challenge: boolean) =>
    Math.round(amount * (1 + boostOn(lv, 'dmgAll', dayKey(at)) + (challenge ? boostOn(lv, 'dmgChallenge', dayKey(at)) : 0)));

  for (const a of s.attempts) {
    if (!inPeriod(a.createdAt) || a.correct <= 0) continue;
    const { atk } = battleStats(s.purchases, a.createdAt, lv);
    const what = a.stage ? `${a.subject} quest stage ${a.stage}` : `${a.subject} quiz`;
    events.push({ at: a.createdAt, who: 'hero', dmg: dmg(quizDamage(a.correct, atk), a.createdAt, false), text: `${what}: ${a.correct} right first time` });
  }
  for (const x of s.submissions) {
    if (!inPeriod(x.createdAt) || x.status !== 'approved') continue;
    const { atk } = battleStats(s.purchases, x.createdAt, lv);
    events.push({ at: x.createdAt, who: 'hero', dmg: dmg(challengeDamage(atk), x.createdAt, true), text: byId.get(x.challengeId)?.title ?? 'Fitness challenge' });
  }
  const endOf = (d: string) => {
    const [y, m, dd] = d.split('-').map(Number);
    return new Date(y, m - 1, dd, 23, 59, 59).toISOString();
  };
  if (p.kind === 'week') {
    // The old weekly boss struck at the end of each finished day, once for every daily quest left undone.
    for (let d = p.start; d <= p.end && d < today; d = shiftDay(d, 1)) {
      const quizzes = Math.min(2, s.attempts.filter((a) => dayKey(a.createdAt) === d).length);
      const fit = s.submissions.some((x) => dayKey(x.createdAt) === d && x.status !== 'rejected') ? 1 : 0;
      const missed = 3 - quizzes - fit;
      if (missed <= 0) continue;
      const at = endOf(d);
      const { def } = battleStats(s.purchases, at, lv);
      events.push({ at, who: 'boss', dmg: missed * missDamage(def, boss.power), text: `${missed} quest${missed > 1 ? 's' : ''} skipped` });
    }
  } else {
    // The monthly boss strikes at the end of each finished week, once for every weekly quest left unfinished.
    for (let w = questWeek(p.start); w <= p.end; w = shiftDay(w, 7)) {
      const sunday = questSpan(w).end;
      if (sunday < p.start || sunday > p.end || sunday >= today) continue;
      const q = weeklyQuests(s, QUEST_SUBJECTS, now, w);
      const missed = q.total - q.doneCount;
      if (missed <= 0) continue;
      const at = endOf(sunday);
      const { def } = battleStats(s.purchases, at, lv);
      events.push({ at, who: 'boss', dmg: missed * weekMissDamage(def, boss.power), text: `${missed} weekly quest${missed > 1 ? 's' : ''} unfinished` });
    }
  }
  events.sort((a, b) => a.at.localeCompare(b.at));

  let bossHp = boss.hp;
  const heroMax = HERO_HP + Math.round(boostOn(lv, 'heroHp', p.start));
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
  if (status === 'fighting' && today > p.end) status = 'lost'; // the boss got away
  return {
    week: p.start, end: p.end, kind: p.kind, boss, bossHp, heroHp, heroMax, scaledTo, status,
    daysLeft: Math.max(0, daysBetween(today, p.end) + 1), log,
  };
}

/** The fight that holds `day`. */
export function battleOn(s: History, day: string, now = new Date()): Battle {
  const ps = periodsUntil(day);
  return fight(s, ps[ps.length - 1], ps.length - 1, now);
}

/** Every fight since bosses started, oldest first, up to the current one. */
export function allBattles(s: History, now = new Date()): Battle[] {
  return periodsUntil(dayKey(now)).map((p, i) => fight(s, p, i, now));
}
