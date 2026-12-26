// The trial and the real game. Everything Ezy did before GAME_START was a trial: from that day on the app
// leaves it out, so level, coins, gear, skills, badges and bosses start from zero without deleting anything.
import type { Snapshot } from './types.ts';
import { dayKey, shiftDay } from './days.ts';
import { STARTER_IDS } from './items.ts';

/** First day that counts for real. */
export const GAME_START = '2027-01-01';
/** Last day of the trial. */
export const TRIAL_END = shiftDay(GAME_START, -1);

export const isTrial = (now = new Date()) => dayKey(now) < GAME_START;

/** Added to what the phone remembers (celebrations seen, questions to review), so the real game starts clean. */
export const seasonKey = (now = new Date()) => (isTrial(now) ? '' : `:${GAME_START}`);

export const inSeason = (iso: string, now = new Date()) => isTrial(now) || dayKey(iso) >= GAME_START;

/** The history that counts now: all of it during the trial, only days since GAME_START after it. */
export function currentSeason(s: Snapshot, now = new Date()): Snapshot {
  if (isTrial(now)) return s;
  const keep = <T extends { createdAt: string }>(xs: T[]) => xs.filter((x) => inSeason(x.createdAt, now));
  const purchases = keep(s.purchases);
  const has = (id: string) => STARTER_IDS.includes(id) || purchases.some((p) => p.itemId === id);
  return {
    ...s,
    attempts: keep(s.attempts),
    submissions: keep(s.submissions),
    redemptions: keep(s.redemptions),
    purchases,
    braceDays: s.braceDays.filter((d) => d >= GAME_START),
    // Ezy keeps the look; gear from the trial comes off.
    character: {
      ...s.character,
      armor: has(s.character.armor) ? s.character.armor : 'armor-basic',
      weapon: has(s.character.weapon) ? s.character.weapon : 'weapon-wood',
    },
  };
}
