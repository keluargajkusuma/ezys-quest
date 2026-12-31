// Weekly quests: every week, 30 questions in each subject (3 stages of 10) and 5 approved
// fitness sessions. Pure functions, unit tested with Node.
import type { Question, Snapshot } from './types.ts';
import { dayKey, daysBetween, shiftDay, weekStart } from './days.ts';
import { GAME_START, TRIAL_END } from './season.ts';

/** The weekly system starts with this Monday. Days before it keep the old daily rules. */
export const WEEKLY_START = '2026-12-21';

/** Every subject has a weekly quest. Same order as SUBJECTS in questions.ts. */
export const QUEST_SUBJECTS = ['Maths', 'Science', 'English', 'Arabic'] as const;

export const STAGE_SIZE = 10;
export const STAGES = 3;
export const QUEST_QUESTIONS = STAGE_SIZE * STAGES;
export const FITNESS_SESSIONS = 5;
export const FITNESS_COINS = 80;
export const WEEK_BONUS_COINS = 100;
/**
 * Special quest: wear the Myobrace every day of the week. Ezy only has the phone at the weekend, so one tick
 * covers the whole week. It opens for the last two days of the quest, Saturday and Sunday.
 */
export const BRACE_COINS = 60;
export const BRACE_XP = 70;
export const WEEK_BONUS_XP = 200;

/**
 * Rewards for one question by try: right first time, after 1, 2, then 3 or more wrong answers.
 * Coins only come from weekly quest stages; practice quizzes give XP only.
 */
export const COIN_STEPS = [4, 2, 1, 1];
export const XP_STEPS = [10, 5, 2, 1];

export const stepFor = (steps: number[], tries: number) => steps[Math.min(Math.max(tries, 1), steps.length) - 1];

/**
 * The reward for a finished stage. `tries` holds how many tries each question took (1 = right first time).
 * Second Chance: the first `freeRetries` second tries in the stage pay as if right first time.
 */
export function stageReward(tries: number[], freeRetries = 0, paysCoins = true): { xp: number; coins: number; firstTry: number } {
  let free = freeRetries;
  let xp = 0;
  let coins = 0;
  for (const t of tries) {
    let n = t;
    if (n === 2 && free > 0) {
      free -= 1;
      n = 1;
    }
    xp += stepFor(XP_STEPS, n);
    coins += paysCoins ? stepFor(COIN_STEPS, n) : 0;
  }
  return { xp, coins, firstTry: tries.filter((t) => t === 1).length };
}

/**
 * The Monday that names the weekly quest a day belongs to. The real game starts on a Friday, so its first
 * quest takes in the days before the first Monday (1 to 10 January) instead of being a three-day week.
 */
export function questWeek(day: string): string {
  const week = weekStart(day);
  return day >= GAME_START && week < GAME_START ? shiftDay(week, 7) : week;
}

/** First and last day of a weekly quest: Monday to Sunday, except around the start of the real game. */
export function questSpan(week: string): { start: string; end: string; days: number } {
  const start = week > GAME_START && shiftDay(week, -7) < GAME_START ? GAME_START : week;
  const sunday = shiftDay(week, 6);
  const end = week < GAME_START && sunday >= GAME_START ? TRIAL_END : sunday;
  return { start, end, days: daysBetween(start, end) + 1 };
}

/** A repeatable random number source, so every phone builds the same weekly questions. */
function seeded(text: string): () => number {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 16777619);
  return () => {
    h = Math.imul(h ^ (h >>> 15), 2246822507);
    h = Math.imul(h ^ (h >>> 13), 3266489909);
    h ^= h >>> 16;
    return (h >>> 0) / 4294967296;
  };
}

function seededShuffle<T>(xs: T[], rand: () => number): T[] {
  const a = [...xs];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/**
 * The 30 questions of one subject's quest for a week. Last week's questions are left out
 * when the subject has enough others, so the same question does not come back two weeks running.
 */
export function questQuestions(pool: Question[], subject: string, week: string, childId: string): Question[] {
  const all = pool.filter((q) => q.subject === subject).sort((a, b) => a.id.localeCompare(b.id));
  const pick = (w: string, from: Question[]) => seededShuffle(from, seeded(`${childId}|${subject}|${w}`)).slice(0, QUEST_QUESTIONS);
  // Walk the weeks from the start, each one leaving out the week before when enough questions are left.
  let last = new Set<string>();
  let set: Question[] = [];
  for (let w = weekStart(week) < WEEKLY_START ? weekStart(week) : WEEKLY_START; w <= week; w = shiftDay(w, 7)) {
    const fresh = all.filter((q) => !last.has(q.id));
    set = pick(w, fresh.length >= QUEST_QUESTIONS ? fresh : all);
    last = new Set(set.map((q) => q.id));
  }
  return set;
}

export const stageQuestions = (quest: Question[], stage: number) => quest.slice((stage - 1) * STAGE_SIZE, stage * STAGE_SIZE);

export interface SubjectQuest {
  subject: string;
  /** Stages finished this week, 0 to 3. */
  stages: number;
  done: boolean;
}

export interface WeeklyQuests {
  week: string;
  subjects: SubjectQuest[];
  /** Fitness sessions this week: approved ones, and ones still waiting for a parent. */
  fitness: { approved: number; pending: number; done: boolean };
  /** The one Myobrace tick of this quest: the first day it can be given, whether it can be now, and whether it is. */
  brace: { opens: string; open: boolean; done: boolean };
  doneCount: number;
  total: number;
  /** Every quest finished: the week bonus is earned. */
  complete: boolean;
  daysLeft: number;
  /** First and last day of this quest. */
  start: string;
  end: string;
}

type History = Pick<Snapshot, 'attempts' | 'submissions'> & { braceDays?: string[] };

export function weeklyQuests(s: History, subjects: readonly string[], now = new Date(), day = dayKey(now)): WeeklyQuests {
  const week = questWeek(day);
  const span = questSpan(week);
  const inWeek = (iso: string) => questWeek(dayKey(iso)) === week;
  const subs = subjects.map((subject) => {
    const stages = new Set(s.attempts.filter((a) => a.questWeek === week && a.subject === subject && a.stage).map((a) => a.stage)).size;
    return { subject, stages: Math.min(STAGES, stages), done: stages >= STAGES };
  });
  const mine = s.submissions.filter((x) => inWeek(x.createdAt));
  const approved = Math.min(FITNESS_SESSIONS, mine.filter((x) => x.status === 'approved').length);
  const pending = mine.filter((x) => x.status === 'pending').length;
  const fitness = { approved, pending, done: approved >= FITNESS_SESSIONS };
  const today = dayKey(now);
  const opens = shiftDay(span.end, -1);
  const brace = { opens, open: today >= opens && today <= span.end, done: (s.braceDays ?? []).some((d) => d >= opens && d <= span.end) };
  const items = [...subs.map((x) => x.done), fitness.done, brace.done];
  const doneCount = items.filter(Boolean).length;
  const daysLeft = Math.max(0, daysBetween(today, span.end) + 1);
  return { week, subjects: subs, fitness, brace, doneCount, total: items.length, complete: doneCount === items.length, daysLeft, start: span.start, end: span.end };
}

/** Mondays of every week since the weekly system started, up to the week of `now`. */
export function weeksSinceStart(now = new Date()): string[] {
  const out: string[] = [];
  const last = questWeek(dayKey(now));
  for (let w = WEEKLY_START; w <= last; w = shiftDay(w, 7)) out.push(w);
  return out;
}

/** Weeks with the Myobrace ticked, so its coins were earned. */
export function braceWeeks(s: History, now = new Date()): string[] {
  return weeksSinceStart(now).filter((w) => weeklyQuests(s, [], now, w).brace.done);
}

/** Weeks where every quest was finished, so the week bonus was earned. */
export function perfectWeeks(s: History, subjects: readonly string[], now = new Date()): string[] {
  return weeksSinceStart(now).filter((w) => weeklyQuests(s, subjects, now, w).complete);
}

/** Coins of one paid session: the share of the target Ezy reached, up to FITNESS_COINS. No known target pays in full. */
export function fitnessCoins(value: number, target?: number | null): number {
  return target ? Math.round(FITNESS_COINS * Math.min(1, Math.max(0, value / target))) : FITNESS_COINS;
}

/** Approved fitness sessions that pay coins: the first 5 of each week (from the weekly start). */
export function paidSessionIds(s: Pick<Snapshot, 'submissions'>): Set<string> {
  const byWeek = new Map<string, string[]>();
  for (const x of [...s.submissions].sort((a, b) => a.createdAt.localeCompare(b.createdAt))) {
    if (x.status !== 'approved' || dayKey(x.createdAt) < WEEKLY_START) continue;
    const w = questWeek(dayKey(x.createdAt));
    const list = byWeek.get(w) ?? [];
    if (list.length < FITNESS_SESSIONS) list.push(x.id);
    byWeek.set(w, list);
  }
  return new Set([...byWeek.values()].flat());
}
