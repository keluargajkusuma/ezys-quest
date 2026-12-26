import { test } from 'node:test';
import assert from 'node:assert/strict';
import { buildQuiz, dueIds, updateReview } from './review.ts';
import { computeStats, legacyBonusDays, quizReward, streak, owns, skillState } from './rules.ts';
import { paidSessionIds, questQuestions, questSpan, questWeek, stageReward, weeklyQuests, QUEST_SUBJECTS } from './weekly.ts';
import { currentSeason } from './season.ts';
import { dayKey } from './days.ts';
import type { Snapshot } from './types.ts';
import { DEFAULT_CHARACTER } from './items.ts';
import { allBattles, battleOn, battleStats } from './boss.ts';
import { reminderPlan } from './reminderPlan.ts';
import { badges } from './badges.ts';
import { newCelebrations } from './celebrations.ts';
import { inLastDays, scoreOf, topicStats, weeklyStats } from './progress.ts';

const base = (): Snapshot => ({
  role: 'child', userName: 'Ezy', childId: 'k', childName: 'Ezy',
  attempts: [], submissions: [], redemptions: [], purchases: [], braceDays: [], character: DEFAULT_CHARACTER, profileReady: true,
  challenges: [{ id: 'c1', title: 'Push-up', kind: 'reps', target: 20, xp: 40, coins: 15, active: true }],
  rewards: [{ id: 'r1', category: 'x', name: 'Game', price: 150, active: true }],
});
const at = (d: string, h = 10) => new Date(`${d}T${String(h).padStart(2, '0')}:00:00`).toISOString();

const wq = (id: string, subject: string, stage: number, correct: number, coins: number, xp: number, created: string) => ({
  id, childId: 'k', subject, topic: `Weekly quest · Stage ${stage}`, correct, total: 10, xp, coins, questWeek: '2026-12-28', stage, createdAt: created,
});

test('quiz reward gives bonus at 80% and above', () => {
  assert.deepEqual(quizReward(8, 10), { xp: 100, coins: 8 });
  assert.deepEqual(quizReward(7, 10), { xp: 70, coins: 7 });
  assert.deepEqual(quizReward(0, 0), { xp: 0, coins: 0 });
});

test('stats count only approved challenges and reserve coins for pending redemptions', () => {
  const s = base();
  s.attempts.push({ id: 'a', childId: 'k', subject: 'Maths', topic: 't', correct: 10, total: 10, xp: 120, coins: 10, createdAt: at('2026-12-10') });
  s.submissions.push({ id: 's1', challengeId: 'c1', childId: 'k', value: 20, status: 'approved', createdAt: at('2026-12-11') });
  s.submissions.push({ id: 's2', challengeId: 'c1', childId: 'k', value: 20, status: 'pending', createdAt: at('2026-12-12') });
  s.redemptions.push({ id: 'x1', rewardId: 'r1', childId: 'k', price: 20, status: 'pending', createdAt: at('2026-12-12') });
  s.redemptions.push({ id: 'x2', rewardId: 'r1', childId: 'k', price: 5, status: 'rejected', createdAt: at('2026-12-12') });
  const st = computeStats(s, new Date('2026-12-12T12:00:00'));
  assert.equal(st.xp, 160);
  assert.equal(st.coins, 10 + 15 - 20);
  assert.equal(st.level, 0);
});

test('a new hero starts at level 0 and reaches level 1 at 500 XP', () => {
  const s = base();
  const now = new Date('2026-12-26T12:00:00');
  const fresh = computeStats(s, now);
  assert.deepEqual([fresh.level, fresh.xp, fresh.coins, fresh.xpInLevel, fresh.title], [0, 0, 0, 0, 'Rookie']);
  const seen = newCelebrations(s, null, now).seen;
  for (let i = 0; i < 5; i++) s.attempts.push({ id: `a${i}`, childId: 'k', subject: 'Maths', topic: 't', correct: 8, total: 10, xp: 100, coins: 8, createdAt: at('2026-12-26', 8) });
  const st = computeStats(s, now);
  assert.deepEqual([st.level, st.xp, st.xpInLevel], [1, 500, 0]);
  assert.ok(newCelebrations(s, seen, now).show.some((c) => c.kind === 'level' && c.level === 1));
});

test('daily bonus needs 2 quizzes and an approved challenge on the same day', () => {
  const s = base();
  const q = (id: string, d: string) => ({ id, childId: 'k', subject: 'Maths', topic: 't', correct: 5, total: 10, xp: 50, coins: 5, createdAt: at(d) });
  s.attempts.push(q('a', '2026-12-10'), q('b', '2026-12-10'), q('c', '2026-12-11'));
  s.submissions.push({ id: 's', challengeId: 'c1', childId: 'k', value: 20, status: 'approved', createdAt: at('2026-12-10', 18) });
  s.submissions.push({ id: 't', challengeId: 'c1', childId: 'k', value: 20, status: 'approved', createdAt: at('2026-12-11', 18) });
  assert.deepEqual(legacyBonusDays(s), ['2026-12-10']);
});

test('streak survives until the end of today', () => {
  const s = base();
  for (const d of ['2026-12-12', '2026-12-13', '2026-12-14']) {
    s.attempts.push({ id: d, childId: 'k', subject: 'M', topic: 't', correct: 1, total: 1, xp: 0, coins: 0, createdAt: at(d) });
  }
  assert.equal(streak(s, new Date('2026-12-15T08:00:00')), 3);
  assert.equal(streak(s, new Date('2026-12-16T08:00:00')), 0);
});

test('purchases cost coins, and a skill boosts activity only from the day it was unlocked', () => {
  const s = base();
  s.attempts.push({ id: 'a', childId: 'k', subject: 'Maths', topic: 't', correct: 10, total: 10, xp: 120, coins: 10, createdAt: at('2026-12-10') });
  s.attempts.push({ id: 'b', childId: 'k', subject: 'Maths', topic: 't', correct: 10, total: 10, xp: 120, coins: 10, createdAt: at('2026-12-12') });
  s.submissions.push({ id: 's1', challengeId: 'c1', childId: 'k', value: 20, status: 'approved', createdAt: at('2026-12-12') });
  s.purchases.push({ id: 'p1', itemId: 'skill-brain', price: 150, createdAt: at('2026-12-11') });
  s.purchases.push({ id: 'p2', itemId: 'skill-iron', price: 150, createdAt: at('2026-12-11') });
  const st = computeStats(s, new Date('2026-12-12T20:00:00'));
  // Level 1: +2% XP (120 -> 122.4, rounded 2) and +4% coins (15 -> ceil 0.6 = 1).
  assert.equal(st.xp, 120 + 122 + 40);
  assert.equal(st.coins, 10 + 10 + 15 + 1 - 300);
});

test('skills level up with training points plus a paid level, and get rusty when idle', () => {
  const s = base();
  s.purchases.push({ id: 'u', itemId: 'skill-eagle', price: 100, createdAt: at('2026-12-01') });
  for (const d of ['2026-12-01', '2026-12-02', '2026-12-03', '2026-12-04', '2026-12-05', '2026-12-06', '2026-12-07']) {
    s.attempts.push({ id: d, childId: 'k', subject: 'Maths', topic: 't', correct: 9, total: 10, xp: 110, coins: 9, createdAt: at(d) });
  }
  const day7 = new Date('2026-12-07T20:00:00');
  let st = skillState(s, 'eagle', day7);
  assert.equal(st.points, 63);
  assert.equal(st.level, 1); // points are there, but level 2 is not paid yet
  assert.equal(st.canLevelUp, true);
  s.purchases.push({ id: 'l2', itemId: 'skill-eagle@2', price: 100, createdAt: at('2026-12-07') });
  st = skillState(s, 'eagle', day7);
  assert.equal(st.level, 2);
  assert.equal(st.rusty, false);
  // Five idle days: rust starts on day 3 and takes 10% (at least 5) a day.
  st = skillState(s, 'eagle', new Date('2026-12-12T20:00:00'));
  assert.equal(st.rusty, true);
  assert.equal(st.points, 63 - 7 - 6 - 5);
  assert.equal(st.level, 1);
  assert.equal(st.paidLevel, 2);
  // Training again brings it back without paying twice.
  s.attempts.push({ id: 'z', childId: 'k', subject: 'Science', topic: 't', correct: 10, total: 10, xp: 120, coins: 10, createdAt: at('2026-12-13') });
  s.attempts.push({ id: 'z2', childId: 'k', subject: 'Science', topic: 't', correct: 10, total: 10, xp: 120, coins: 10, createdAt: at('2026-12-13') });
  st = skillState(s, 'eagle', new Date('2026-12-13T20:00:00'));
  assert.equal(st.level, 2);
  assert.equal(st.rusty, false);
});

test('starter gear is owned and battles use the best gear owned', () => {
  const s = base();
  assert.equal(owns(s, 'armor-basic'), true);
  assert.equal(owns(s, 'armor-dragon'), false);
  s.purchases.push({ id: 'p', itemId: 'armor-dragon', price: 900, createdAt: at('2026-12-11') });
  assert.equal(owns(s, 'armor-dragon'), true);
  assert.deepEqual(battleStats(s.purchases), { atk: 1, def: 10 });
});

test('streak guard covers one missed day', () => {
  const s = base();
  for (const d of ['2026-12-10', '2026-12-11', '2026-12-13', '2026-12-14']) {
    s.attempts.push({ id: d, childId: 'k', subject: 'M', topic: 't', correct: 1, total: 1, xp: 0, coins: 0, createdAt: at(d) });
  }
  const now = new Date('2026-12-14T20:00:00');
  assert.equal(streak(s, now), 2);
  s.purchases.push({ id: 'p', itemId: 'skill-guard', price: 120, createdAt: at('2026-12-09') });
  assert.equal(streak(s, now), 4);
});

test('weekly boss: quizzes and challenges hit it, skipped quests hit back, and a win pays a chest', () => {
  const s = base();
  // Week of Monday 2026-12-14: Glitch Golem, 550 HP, grown to 610 (605, rounded to tens) for starter gear (ATK 1, DEF 1).
  const now = new Date('2026-12-18T20:00:00');
  s.attempts.push({ id: 'q1', childId: 'k', subject: 'Maths', topic: 't', correct: 10, total: 10, xp: 120, coins: 10, createdAt: at('2026-12-14') });
  s.submissions.push({ id: 'f1', challengeId: 'c1', childId: 'k', value: 20, status: 'approved', createdAt: at('2026-12-14', 11) });
  let b = battleOn(s, '2026-12-14', now);
  assert.equal(b.boss.name, 'Glitch Golem');
  // 10 correct x (3 + ATK 1) = 40, challenge 20 + 3 = 23; Monday missed one quiz (11 back, DEF 1);
  // Tue, Wed, Thu fully skipped: 3 x 33 = 99, so the hero falls.
  assert.equal(b.boss.hp, 610);
  assert.deepEqual(b.scaledTo, { atk: 1, def: 1 });
  assert.equal(b.bossHp, 610 - 40 - 23);
  assert.equal(b.status, 'lost');
  assert.equal(b.heroHp, 0);

  // With a Dragon Blade (ATK 10) bought before the week, the boss doubles to 1,100 HP and the chest grows 55%,
  // but each quiz hits for 130, so nine perfect quizzes still win it in a day.
  const t = base();
  t.purchases.push({ id: 'w', itemId: 'weapon-dragon', price: 900, createdAt: at('2026-12-13') });
  for (let i = 0; i < 9; i++) {
    t.attempts.push({ id: `a${i}`, childId: 'k', subject: 'Maths', topic: 't', correct: 10, total: 10, xp: 120, coins: 10, createdAt: at('2026-12-14', 8 + i) });
  }
  b = battleOn(t, '2026-12-14', new Date('2026-12-14T20:00:00'));
  assert.equal(b.boss.hp, 1100);
  assert.equal(b.status, 'won');
  const st = computeStats(t, new Date('2026-12-14T20:00:00'));
  assert.equal(st.coins, 90 + 186 - 900);
});

test('skill tree boosts: subject XP, coins from everything, ATK, extra hero HP and bigger chests', () => {
  const s = base();
  const day = '2026-12-14';
  for (const id of ['skill-spark', 'skill-numbers', 'skill-golden', 'skill-power', 'skill-phoenix', 'skill-treasure']) {
    s.purchases.push({ id, itemId: id, price: 0, createdAt: at('2026-12-13') });
  }
  s.attempts.push({ id: 'm', childId: 'k', subject: 'Maths', topic: 't', correct: 10, total: 10, xp: 100, coins: 10, createdAt: at(day) });
  s.attempts.push({ id: 'e', childId: 'k', subject: 'English', topic: 't', correct: 10, total: 10, xp: 100, coins: 10, createdAt: at(day, 11) });
  const now = new Date(`${day}T20:00:00`);
  const st = computeStats(s, now);
  // Level 1 each: Hero Spark +1% XP on everything, Number Ninja +4% XP on Maths, Golden Touch +2% coins.
  // Maths 100 -> 105, English 100 -> 101. Coins 10 -> ceil(0.2) = 1 extra each.
  assert.equal(st.xp, 105 + 101);
  assert.equal(st.coins, 11 + 11);
  // Word Wizard counts Arabic too.
  const w = base();
  for (const id of ['skill-spark', 'skill-eagle', 'skill-words']) w.purchases.push({ id, itemId: id, price: 0, createdAt: at('2026-12-13') });
  w.attempts.push({ id: 'ar', childId: 'k', subject: 'Arabic', topic: 't', correct: 10, total: 10, xp: 100, coins: 10, createdAt: at(day) });
  // Hero Spark +1% and Word Wizard +4%: 100 -> 105.
  assert.equal(computeStats(w, now).xp, 105);
  // Power Strike adds 1 ATK, Phoenix Heart adds 10 hero HP.
  const b = battleOn(s, day, now);
  assert.equal(b.heroMax, 110);
  assert.equal(b.log[0].dmg, 10 * (3 + 1 + 1));
  assert.equal(battleStats(s.purchases).atk, 1);
});

test('boss grows with gear: more HP for ATK, harder hit-back for DEF, but gear still helps', () => {
  const s = base();
  s.purchases.push({ id: 'a', itemId: 'armor-steel', price: 450, createdAt: at('2026-12-13') });
  // Monday played fully, Tuesday fully skipped. DEF 6 at week start: boss power 3, so 12 + 3 - 6 = 9 per skipped quest.
  for (const h of [8, 9]) s.attempts.push({ id: `q${h}`, childId: 'k', subject: 'Maths', topic: 't', correct: 5, total: 10, xp: 50, coins: 5, createdAt: at('2026-12-14', h) });
  s.submissions.push({ id: 'f', challengeId: 'c1', childId: 'k', value: 20, status: 'approved', createdAt: at('2026-12-14', 10) });
  const b = battleOn(s, '2026-12-14', new Date('2026-12-16T09:00:00'));
  assert.equal(b.boss.power, 3);
  const skipped = b.log.filter((e) => e.who === 'boss');
  assert.equal(skipped.length, 1);
  assert.equal(skipped[0].dmg, 3 * 9);
  // Without the armor the same day would cost 3 x 11 = 33.
  assert.ok(skipped[0].dmg < 33);
});

test('reminders: 16:00 while weekly quests are left, a Sunday evening boss call, then the next afternoons', () => {
  const s = base();
  // Thursday 31 December.
  let plan = reminderPlan(s, new Date('2026-12-31T10:00:00'));
  assert.deepEqual(plan.map((p) => [p.when.getDate(), p.when.getHours()]), [[31, 16], [1, 16], [2, 16], [3, 16]]);
  assert.match(plan[0].title, /6 weekly quests left/);
  // Sunday adds the 19:30 last call.
  plan = reminderPlan(s, new Date('2027-01-17T17:00:00'));
  assert.deepEqual(plan.map((p) => [p.when.getDate(), p.when.getHours()]), [[17, 19], [18, 16], [19, 16], [20, 16]]);
  // With the week done on Sunday morning, nothing until Monday.
  for (const subj of QUEST_SUBJECTS) for (let st = 1; st <= 3; st++) s.attempts.push({ ...wq(`${subj}${st}`, subj, st, 10, 40, 100, at('2027-01-12', 8 + st)), questWeek: '2027-01-11' });
  for (let i = 0; i < 5; i++) s.submissions.push({ id: `f${i}`, challengeId: 'c1', childId: 'k', value: 20, status: 'approved', createdAt: at('2027-01-13', 8 + i) });
  s.braceDays = ['2027-01-11', '2027-01-12', '2027-01-13', '2027-01-14', '2027-01-15', '2027-01-16', '2027-01-17'];
  plan = reminderPlan(s, new Date('2027-01-17T10:00:00'));
  assert.deepEqual(plan.map((p) => p.when.getDate()), [18, 19, 20]);
});

test('badges: progress counts up and earned badges show as earned', () => {
  const s = base();
  const now = new Date('2026-12-16T20:00:00');
  let b = new Map(badges(s, now).map((x) => [x.id, x]));
  assert.equal(b.get('first')!.earned, false);
  s.attempts.push({ id: 'p', childId: 'k', subject: 'English', topic: 't', correct: 10, total: 10, xp: 120, coins: 10, createdAt: at('2026-12-15') });
  s.attempts.push({ id: 'r', childId: 'k', subject: 'Arabic', topic: 'a', correct: 8, total: 10, xp: 80, coins: 8, createdAt: at('2026-12-15', 11) });
  s.submissions.push({ id: 'f', challengeId: 'c1', childId: 'k', value: 20, status: 'approved', createdAt: at('2026-12-15', 12) });
  s.purchases.push({ id: 'g', itemId: 'armor-steel', price: 450, createdAt: at('2026-12-15') });
  b = new Map(badges(s, now).map((x) => [x.id, x]));
  assert.equal(b.get('first')!.earned, true);
  assert.equal(b.get('perfect')!.earned, true);
  assert.equal(b.get('polyglot')!.earned, true);
  assert.equal(b.get('sharp')!.have, 18);
  assert.equal(b.get('quests')!.have, 0);
  assert.equal(b.get('armed')!.have, 1);
  assert.equal(b.get('armed')!.earned, false);
});

test('celebrations: nothing on a new phone, then each new level, badge and chest once', () => {
  const s = base();
  const now = new Date('2026-12-14T20:00:00');
  let r = newCelebrations(s, null, now);
  assert.deepEqual(r.show, []);
  s.purchases.push({ id: 'w', itemId: 'weapon-dragon', price: 0, createdAt: at('2026-12-13') });
  for (let i = 0; i < 9; i++) {
    s.attempts.push({ id: `a${i}`, childId: 'k', subject: 'Maths', topic: 't', correct: 10, total: 10, xp: 120, coins: 10, createdAt: at('2026-12-14', 8 + i) });
  }
  r = newCelebrations(s, r.seen, now);
  const kinds = r.show.map((c) => c.kind);
  assert.ok(kinds.includes('chest'));
  assert.ok(kinds.includes('badge'));
  assert.equal(kinds[kinds.length - 1], 'level');
  // Seen once, never again.
  assert.deepEqual(newCelebrations(s, r.seen, now).show, []);
});

test('review: a wrong answer comes back tomorrow, first in the quiz, until answered right', () => {
  const mk = (id: string) => ({ id, subject: 'Maths', stage: 8, topic: 'T', difficulty: 1, question: id, options: ['a', 'b', 'c', 'd'], answerIndex: 2, explanation: '' });
  const pool = Array.from({ length: 30 }, (_, k) => mk(`Q${k}`));
  const day1 = new Date('2026-12-23T10:00:00');
  let list = updateReview([], [{ q: pool[7], right: false }, { q: pool[3], right: true }], day1);
  assert.deepEqual(dueIds(list, 'T', day1), []);
  const day2 = new Date('2026-12-24T09:00:00');
  assert.deepEqual(dueIds(list, 'T', day2), ['Q7']);
  for (let n = 0; n < 5; n++) {
    const quiz = buildQuiz(pool, dueIds(list, 'T', day2));
    assert.equal(quiz.length, 10);
    assert.ok(quiz.some((q) => q.id === 'Q7'));
    for (const q of quiz) assert.equal(q.options[q.answerIndex], 'c');
  }
  list = updateReview(list, [{ q: pool[7], right: true }], day2);
  assert.deepEqual(list, []);
});

test('parent stats: scores by period, topic and week', () => {
  const now = new Date('2026-12-26T18:00:00'); // a Saturday
  const quiz = (day: string, topic: string, correct: number, total = 10, hour = 10) =>
    ({ id: day + topic + hour, childId: 'k', subject: 'Maths', topic, correct, total, xp: 0, coins: 0, createdAt: at(day, hour) });
  const xs = [quiz('2026-12-26', 'A', 9), quiz('2026-12-20', 'A', 5), quiz('2026-12-19', 'B', 2, 5), quiz('2026-12-07', 'C', 8)];
  assert.equal(scoreOf([]), null);
  assert.equal(scoreOf([xs[0], xs[2]]), 73); // 11 of 15 questions, not the mean of 90% and 40%
  assert.equal(inLastDays(xs, 7, now).length, 2);
  assert.equal(inLastDays(xs, null, now).length, 4);
  assert.deepEqual(topicStats(xs).map((t) => [t.topic, t.tries, t.score, t.last]), [['B', 1, 40, 40], ['A', 2, 70, 90], ['C', 1, 80, 80]]);
  assert.deepEqual(weeklyStats(xs, 3, now), [
    { start: '2026-12-07', quizzes: 1, score: 80 },
    { start: '2026-12-14', quizzes: 2, score: 47 },
    { start: '2026-12-21', quizzes: 1, score: 90 },
  ]);
});


test('retries halve the reward: 4, 2, 1, then 1 coin; XP 10, 5, 2, 1', () => {
  assert.deepEqual(stageReward([1, 1, 1], 0, true), { xp: 30, coins: 12, firstTry: 3 });
  assert.deepEqual(stageReward([2, 3, 4, 9], 0, true), { xp: 5 + 2 + 1 + 1, coins: 2 + 1 + 1 + 1, firstTry: 0 });
  // Second Chance: the first second try pays full and counts as a first try.
  assert.deepEqual(stageReward([2, 2], 1, true), { xp: 10 + 5, coins: 4 + 2, firstTry: 0 });
  // Practice pays XP only.
  assert.deepEqual(stageReward([1, 2], 0, false), { xp: 15, coins: 0, firstTry: 1 });
});

test('weekly quest: 30 fixed questions per subject, different from last week when the pool allows', () => {
  const mk = (id: string) => ({ id, subject: 'Maths', stage: 8, topic: 'T', difficulty: 1, question: id, options: ['a', 'b', 'c', 'd'], answerIndex: 0, explanation: '' });
  const pool = Array.from({ length: 100 }, (_, k) => mk(`Q${k}`));
  const a = questQuestions(pool, 'Maths', '2026-12-28', 'k');
  assert.equal(a.length, 30);
  assert.equal(new Set(a.map((q) => q.id)).size, 30);
  assert.deepEqual(questQuestions(pool, 'Maths', '2026-12-28', 'k').map((q) => q.id), a.map((q) => q.id));
  const b = questQuestions(pool, 'Maths', '2027-01-04', 'k');
  assert.equal(b.filter((q) => a.some((x) => x.id === q.id)).length, 0);
});

test('weekly quests: 4 subjects of 3 stages, 5 fitness sessions and the Myobrace, then a perfect-week bonus', () => {
  const s = base();
  const now = new Date('2027-01-16T20:00:00');
  let w = weeklyQuests(s, QUEST_SUBJECTS, now);
  assert.equal(w.week, '2027-01-11');
  assert.equal(w.total, 6);
  assert.equal(w.doneCount, 0);
  assert.equal(w.daysLeft, 2);
  for (const subj of QUEST_SUBJECTS) for (let st = 1; st <= 3; st++) s.attempts.push({ ...wq(`${subj}${st}`, subj, st, 10, 40, 100, at('2027-01-12', 8 + st)), questWeek: '2027-01-11' });
  for (let i = 0; i < 6; i++) s.submissions.push({ id: `f${i}`, challengeId: 'c1', childId: 'k', value: 20, status: 'approved', createdAt: at('2027-01-13', 8 + i) });
  w = weeklyQuests(s, QUEST_SUBJECTS, now);
  // Six days of Myobrace are not enough.
  s.braceDays = ['2027-01-11', '2027-01-12', '2027-01-13', '2027-01-14', '2027-01-15', '2027-01-16'];
  w = weeklyQuests(s, QUEST_SUBJECTS, now);
  assert.equal(w.complete, false);
  assert.equal(w.brace.days, 6);
  assert.equal(w.brace.today, true);
  s.braceDays.push('2027-01-17');
  w = weeklyQuests(s, QUEST_SUBJECTS, now);
  assert.equal(w.complete, true);
  // Only the first 5 approved sessions of a week pay coins.
  assert.deepEqual([...paidSessionIds(s)].sort(), ['f0', 'f1', 'f2', 'f3', 'f4']);
  // The most a week pays without the boss and skills: 480 + 400 + 60 + 100 = 1,040.
  const st = computeStats(s, now);
  const chests = allBattles(s, now).filter((b) => b.status === 'won').reduce((n, b) => n + b.boss.coins, 0);
  assert.equal(st.coins - chests, 480 + 400 + 60 + 100);
});

test('monthly boss: the real game starts with the first boss, one per calendar month, hitting back when a quest ends', () => {
  const s = base();
  const b = battleOn(s, '2027-01-19', new Date('2027-01-19T09:00:00'));
  assert.equal(b.kind, 'month');
  assert.equal(b.boss.name, 'Glitch Golem');
  assert.deepEqual([b.week, b.end], ['2027-01-01', '2027-01-31']);
  // The quests ending 10 and 17 January were fully skipped: 6 unfinished each, 6 x 15 = 90 (DEF 1).
  const back = b.log.filter((e) => e.who === 'boss');
  assert.deepEqual(back.map((e) => [dayKey(e.at), e.dmg]), [['2027-01-10', 90], ['2027-01-17', 90]]);
  assert.equal(b.status, 'lost');
  const next = battleOn(s, '2027-02-02', new Date('2027-02-02T09:00:00'));
  assert.deepEqual([next.week, next.end, next.boss.name], ['2027-02-01', '2027-02-28', 'Shadow Hydra']);
  // Trial: weekly bosses, then one from 28 to 31 December.
  assert.equal(battleOn(s, '2026-12-22', new Date('2026-12-22T09:00:00')).kind, 'week');
  const trial = battleOn(s, '2026-12-31', new Date('2026-12-31T09:00:00'));
  assert.deepEqual([trial.week, trial.end, trial.daysLeft], ['2026-12-28', '2026-12-31', 1]);
  assert.equal(allBattles(s, new Date('2027-01-01T09:00:00')).length, 1);
});

test('quest dates: the trial ends on 31 December and the first real quest runs from 1 to 10 January', () => {
  assert.deepEqual(['2026-12-27', '2026-12-28', '2026-12-31', '2027-01-01', '2027-01-03', '2027-01-04', '2027-01-10', '2027-01-11'].map(questWeek),
    ['2026-12-21', '2026-12-28', '2026-12-28', '2027-01-04', '2027-01-04', '2027-01-04', '2027-01-04', '2027-01-11']);
  assert.deepEqual(questSpan('2026-12-21'), { start: '2026-12-21', end: '2026-12-27', days: 7 });
  assert.deepEqual(questSpan('2026-12-28'), { start: '2026-12-28', end: '2026-12-31', days: 4 });
  assert.deepEqual(questSpan('2027-01-04'), { start: '2027-01-01', end: '2027-01-10', days: 10 });
  assert.deepEqual(questSpan('2027-01-11'), { start: '2027-01-11', end: '2027-01-17', days: 7 });
  const s = base();
  assert.equal(weeklyQuests(s, QUEST_SUBJECTS, new Date('2026-12-31T20:00:00')).daysLeft, 1);
  const first = weeklyQuests(s, QUEST_SUBJECTS, new Date('2027-01-01T08:00:00'));
  assert.deepEqual([first.daysLeft, first.brace.goal, first.week], [10, 10, '2027-01-04']);
});

test('the real game: on 1 January everything from the trial stops counting, and days since then add up', () => {
  const s = base();
  for (let i = 0; i < 6; i++) s.attempts.push(wq(`t${i}`, 'Maths', 1, 10, 40, 100, at('2026-12-31', 10 + i)));
  s.submissions.push({ id: 'tf', challengeId: 'c1', childId: 'k', value: 20, status: 'approved', createdAt: at('2026-12-31') });
  s.purchases.push({ id: 'tp', itemId: 'armor-leather', price: 100, createdAt: at('2026-12-31') });
  s.redemptions.push({ id: 'tr', rewardId: 'r1', childId: 'k', price: 50, status: 'approved', createdAt: at('2026-12-31') });
  s.braceDays = ['2026-12-30', '2026-12-31'];
  s.character = { ...DEFAULT_CHARACTER, armor: 'armor-leather' };
  const eve = new Date('2026-12-31T23:59:00');
  assert.equal(currentSeason(s, eve), s);
  assert.ok(computeStats(s, eve).level >= 1);
  const day1 = new Date('2027-01-01T00:01:00');
  const fresh = currentSeason(s, day1);
  const st = computeStats(fresh, day1);
  assert.deepEqual([st.level, st.xp, st.coins, st.streak], [0, 0, 0, 0]);
  assert.equal(fresh.character.armor, 'armor-basic');
  assert.equal(badges(fresh, day1).filter((b) => b.earned).length, 0);
  // A full first quest, including every one of its ten days with the Myobrace, pays the usual week.
  for (const subj of QUEST_SUBJECTS) for (let n = 1; n <= 3; n++) s.attempts.push({ ...wq(`${subj}${n}`, subj, n, 10, 40, 100, at('2027-01-02', 8 + n)), questWeek: '2027-01-04' });
  for (let i = 0; i < 6; i++) s.submissions.push({ id: `f${i}`, challengeId: 'c1', childId: 'k', value: 20, status: 'approved', createdAt: at(i < 3 ? '2027-01-01' : '2027-01-08', 8 + i) });
  for (let d = 1; d <= 10; d++) s.braceDays.push(`2027-01-${String(d).padStart(2, '0')}`);
  const end = new Date('2027-01-10T20:00:00');
  const real = currentSeason(s, end);
  assert.equal(weeklyQuests(real, QUEST_SUBJECTS, end).complete, true);
  assert.equal(computeStats(real, end).coins, 480 + 400 + 60 + 100);
});

test('reminders: the boss call waits for the Sunday the first quest ends', () => {
  const s = base();
  const hours = (d: string) => reminderPlan(s, new Date(d)).map((p) => [p.when.getDate(), p.when.getHours()]);
  assert.deepEqual(hours('2027-01-03T17:00:00')[0], [4, 16]);
  assert.deepEqual(hours('2027-01-10T17:00:00')[0], [10, 19]);
});
