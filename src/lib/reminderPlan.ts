import { allBattles } from './boss.ts';
import { QUEST_SUBJECTS, questWeek, weeklyQuests } from './weekly.ts';
import { dayKey } from './days.ts';
import type { Snapshot } from './types.ts';

export interface Reminder {
  when: Date;
  title: string;
  body: string;
}

const at = (d: Date, h: number, m: number) => new Date(d.getFullYear(), d.getMonth(), d.getDate(), h, m);

/**
 * Ezy's reminders from now on, all at least a minute in the future:
 * - today at 16:00, while weekly quests are left;
 * - Sunday at 19:30, a last call: unfinished quests let the monthly boss hit back at midnight;
 * - the next three days at 16:00, in case the app is not opened (once this week is done, only days of next week).
 */
export function reminderPlan(s: Snapshot, now = new Date()): Reminder[] {
  const q = weeklyQuests(s, QUEST_SUBJECTS, now);
  const left = q.total - q.doneCount;
  const plan: Reminder[] = [];
  if (left > 0) {
    plan.push({
      when: at(now, 16, 0),
      title: `${left} weekly quest${left > 1 ? 's' : ''} left`,
      body: `${q.daysLeft} day${q.daysLeft === 1 ? '' : 's'} left for this quest. A stage of 10 questions takes about 10 minutes.${q.brace.today ? '' : ' And tick your Myobrace!'}`,
    });
    const boss = allBattles(s, now).at(-1);
    if (now.getDay() === 0 && q.daysLeft === 1 && boss?.status === 'fighting') {
      plan.push({
        when: at(now, 19, 30),
        title: `${boss.boss.name} strikes at midnight`,
        body: `Every unfinished weekly quest lets the boss hit back. ${left} to go!`,
      });
    }
  }
  for (let d = 1; d <= 3; d++) {
    const day = new Date(now.getFullYear(), now.getMonth(), now.getDate() + d);
    if (q.complete && questWeek(dayKey(day)) === q.week) continue;
    plan.push({ when: at(day, 16, 0), title: 'Your weekly quests are waiting', body: 'Do a quest stage, a fitness session and wear your Myobrace today.' });
  }
  return plan.filter((p) => p.when.getTime() > now.getTime() + 60_000);
}
