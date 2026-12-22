import { allBattles } from './boss.ts';
import { dailyQuests, type TopicRef } from './rules.ts';
import type { Snapshot } from './types.ts';

export interface Reminder {
  when: Date;
  title: string;
  body: string;
}

const at = (d: Date, h: number, m: number) => new Date(d.getFullYear(), d.getMonth(), d.getDate(), h, m);

/**
 * Ezy's reminders from now on, all at least a minute in the future:
 * - today at 16:00, if daily quests are left;
 * - today at 19:30, a last call while the weekly boss is still being fought;
 * - the next three days at 16:00, in case the app is not opened.
 */
export function reminderPlan(s: Snapshot, topics: TopicRef[], now = new Date()): Reminder[] {
  const q = dailyQuests(s, topics, now);
  const left = q.total - q.doneCount;
  const plan: Reminder[] = [];
  if (left > 0) {
    plan.push({
      when: at(now, 16, 0),
      title: `${left} quest${left > 1 ? 's' : ''} left today`,
      body: 'Finish your daily quests for a 50 XP bonus and keep your streak alive.',
    });
    const boss = allBattles(s, now).at(-1);
    if (boss?.status === 'fighting') {
      plan.push({
        when: at(now, 19, 30),
        title: `${boss.boss.name} strikes at midnight`,
        body: `Every skipped quest lets the boss hit back. ${left} to go!`,
      });
    }
  }
  for (let d = 1; d <= 3; d++) {
    const day = new Date(now.getFullYear(), now.getMonth(), now.getDate() + d);
    plan.push({ when: at(day, 16, 0), title: 'New daily quests are ready', body: 'Two quizzes and one fitness challenge are waiting for you.' });
  }
  return plan.filter((p) => p.when.getTime() > now.getTime() + 60_000);
}
