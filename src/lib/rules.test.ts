import { test } from 'node:test';
import assert from 'node:assert/strict';
import { buildQuiz, dueIds, updateReview } from './review.ts';
import { computeStats, legacyBonusDays, quizReward, streak, owns, skillState } from './rules.ts';
import { coinsForSession, fitnessCoins, questQuestions, questSpan, questWeek, stageReward, weeklyQuests, QUEST_SUBJECTS } from './weekly.ts';
import { currentSeason } from './season.ts';
import { dayKey } from './days.ts';
import type { Snapshot } from './types.ts';
import { DEFAULT_CHARACTER } from './items.ts';
import { allBattles, battleOn, battleStats } from './boss.ts';
import { reminderPlan } from './reminderPlan.ts';
import { badges } from './badges.ts';
import { newCelebrations } from './celebrations.ts';
import { canSkip, nextQuestion, parseRun, runStarted, skipQuestion, solvedTries, solveQuestion, startRun } from './quizRun.ts';
import { inLastDays, scoreOf, topicStats, weeklyStats } from './progress.ts';

const base = (): Snapshot => ({
  role: 'child', userName: 'Ezy', childId: 'k', childName: 'Ezy',
  attempts: [], submissions: [], redemptions: [], purchases: [], braceDays: [], character: DEFAULT_CHARACTER, profileReady: true,
  challenges: [{ id: 'c1', title: 'Push-up', kind: 'reps', target: 20, xp: 40, coins: 15, active: true }],
  rewards: [{ id: 'r1', category: 'x', name: 'Game', price: 150, active: true }],
});
const at = (d: string, h = 10) => new Date(`${d}T${String(h).padStart(2, '0')}:00:00`).toISOString();

/** Six challenges, c1 to c6, each with a weekly target of 20. */
const sixChallenges = (s: Snapshot) => {
  for (let i = 2; i <= 6; i++) s.challenges.push({ ...s.challenges[0], id: `c${i}` });
};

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

test('streak counts weekends in a row and survives until the end of the running week', () => {
  const s = base();
  const play = (d: string) => s.attempts.push({ id: d, childId: 'k', subject: 'M', topic: 't', correct: 1, total: 1, xp: 0, coins: 0, createdAt: at(d) });
  // Saturday and Sunday of one weekend, then only a Sunday, then only a Saturday.
  for (const d of ['2027-01-09', '2027-01-10', '2027-01-17', '2027-01-23']) play(d);
  assert.equal(streak(s, new Date('2027-01-23T20:00:00')), 3);
  assert.equal(streak(s, new Date('2027-01-31T23:00:00')), 3);
  assert.equal(streak(s, new Date('2027-02-01T08:00:00')), 0);
  // A holiday in the week counts for that week.
  play('2027-01-27');
  assert.equal(streak(s, new Date('2027-02-01T08:00:00')), 4);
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
  // A normal week without the phone costs nothing.
  st = skillState(s, 'eagle', new Date('2026-12-14T20:00:00'));
  assert.equal(st.rusty, false);
  assert.equal(st.points, 63);
  // Ten idle days: rust starts on day 8 and takes 10% (at least 5) a day.
  st = skillState(s, 'eagle', new Date('2026-12-17T20:00:00'));
  assert.equal(st.rusty, true);
  assert.equal(st.points, 63 - 7 - 6 - 5);
  assert.equal(st.level, 1);
  assert.equal(st.paidLevel, 2);
  // Training again brings it back without paying twice.
  s.attempts.push({ id: 'z', childId: 'k', subject: 'Science', topic: 't', correct: 10, total: 10, xp: 120, coins: 10, createdAt: at('2026-12-18') });
  s.attempts.push({ id: 'z2', childId: 'k', subject: 'Science', topic: 't', correct: 10, total: 10, xp: 120, coins: 10, createdAt: at('2026-12-18') });
  st = skillState(s, 'eagle', new Date('2026-12-18T20:00:00'));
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

test('streak guard covers one missed weekend per window', () => {
  const s = base();
  const play = (d: string) => s.attempts.push({ id: d, childId: 'k', subject: 'M', topic: 't', correct: 1, total: 1, xp: 0, coins: 0, createdAt: at(d) });
  // The weekend of 16 January is missed.
  for (const d of ['2027-01-02', '2027-01-09', '2027-01-23', '2027-01-30']) play(d);
  const now = new Date('2027-01-30T20:00:00');
  assert.equal(streak(s, now), 2);
  s.purchases.push({ id: 'p', itemId: 'skill-guard', price: 120, createdAt: at('2027-01-02') });
  assert.equal(streak(s, now), 4);
  // Level 1 forgives one in six, so a second miss two weekends later still breaks it.
  play('2027-02-13');
  assert.equal(streak(s, new Date('2027-02-13T20:00:00')), 3);
});

test('monthly boss: right answers and challenges hit it, unfinished weekly quests hit back, and a win pays a chest', () => {
  const s = base();
  // January 2027: Glitch Golem, 550 x 1.5 = 825 HP, grown 10% to 910 (907.5, rounded to tens) for starter gear (ATK 1, DEF 1).
  s.attempts.push({ id: 'q1', childId: 'k', subject: 'Maths', topic: 't', correct: 10, total: 10, xp: 120, coins: 0, createdAt: at('2027-01-02') });
  s.submissions.push({ id: 'f1', challengeId: 'c1', childId: 'k', value: 20, status: 'approved', createdAt: at('2027-01-02', 11) });
  let b = battleOn(s, '2027-01-11', new Date('2027-01-11T09:00:00'));
  assert.equal(b.boss.name, 'Glitch Golem');
  assert.equal(b.boss.hp, 910);
  assert.deepEqual(b.scaledTo, { atk: 1, def: 1 });
  // 10 correct x (3 + ATK 1) = 40, challenge 20 + 3 = 23, which also finishes the fitness quest; five others unfinished on 10 January: 5 x 15 = 75 back.
  assert.equal(b.bossHp, 910 - 40 - 23);
  assert.equal(b.heroHp, 25);
  assert.equal(b.status, 'fighting');

  // With a Dragon Blade (ATK 10) from the start the boss doubles to 1,650 HP and each perfect quiz hits for 130.
  const t = base();
  t.purchases.push({ id: 'w', itemId: 'weapon-dragon', price: 900, createdAt: at('2026-12-31') });
  for (let i = 0; i < 13; i++) {
    t.attempts.push({ id: `a${i}`, childId: 'k', subject: 'Maths', topic: 't', correct: 10, total: 10, xp: 120, coins: 0, createdAt: at('2027-01-02', 8 + i) });
  }
  const now = new Date('2027-01-02T23:00:00');
  b = battleOn(t, '2027-01-02', now);
  assert.equal(b.boss.hp, 1650);
  assert.equal(b.status, 'won');
  // Chest: 120 x 4, 55% bigger for ATK 10 + DEF 1.
  assert.equal(computeStats(t, now).coins, 744 - 900);
});

test('skill tree boosts: subject XP, coins from everything, ATK, extra hero HP and bigger chests', () => {
  const s = base();
  const day = '2027-01-02';
  for (const id of ['skill-spark', 'skill-numbers', 'skill-golden', 'skill-power', 'skill-phoenix', 'skill-treasure']) {
    s.purchases.push({ id, itemId: id, price: 0, createdAt: at('2026-12-31') });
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
  for (const id of ['skill-spark', 'skill-eagle', 'skill-words']) w.purchases.push({ id, itemId: id, price: 0, createdAt: at('2026-12-31') });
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
  s.purchases.push({ id: 'a', itemId: 'armor-steel', price: 450, createdAt: at('2026-12-31') });
  // DEF 6 at the start: boss power 3, so round(1.4 x (12 + 3 - 6)) = 13 per unfinished quest.
  const b = battleOn(s, '2027-01-11', new Date('2027-01-11T09:00:00'));
  assert.equal(b.boss.power, 3);
  const back = b.log.filter((e) => e.who === 'boss');
  assert.equal(back.length, 1);
  assert.equal(back[0].dmg, 6 * 13);
  // Without the armor the same week would cost 6 x 15.
  assert.ok(back[0].dmg < 6 * 15);
});

test('reminders: only Saturday and Sunday, at 16:00 for two weekends ahead, plus a Sunday evening boss call', () => {
  const s = base();
  // Thursday 31 December.
  let plan = reminderPlan(s, new Date('2026-12-31T10:00:00'));
  assert.deepEqual(plan.map((p) => [p.when.getDate(), p.when.getHours()]), [[2, 16], [3, 16], [9, 16], [10, 16]]);
  // Saturday: today's reminder names what is left.
  plan = reminderPlan(s, new Date('2027-01-16T10:00:00'));
  assert.deepEqual(plan.map((p) => p.when.getDate()), [16, 17, 23, 24, 30]);
  assert.match(plan[0].title, /6 weekly quests left/);
  // Sunday adds the 19:30 last call.
  plan = reminderPlan(s, new Date('2027-01-17T17:00:00'));
  assert.deepEqual(plan.map((p) => [p.when.getDate(), p.when.getHours()]), [[17, 19], [23, 16], [24, 16], [30, 16], [31, 16]]);
  // With the week done on Sunday morning, nothing until next Saturday.
  for (const subj of QUEST_SUBJECTS) for (let st = 1; st <= 3; st++) s.attempts.push({ ...wq(`${subj}${st}`, subj, st, 10, 40, 100, at('2027-01-12', 8 + st)), questWeek: '2027-01-11' });
  sixChallenges(s);
  for (let i = 0; i < 5; i++) s.submissions.push({ id: `f${i}`, challengeId: `c${i + 1}`, childId: 'k', value: 20, status: 'approved', createdAt: at('2027-01-13', 8 + i) });
  s.braceDays = ['2027-01-16'];
  plan = reminderPlan(s, new Date('2027-01-17T10:00:00'));
  assert.deepEqual(plan.map((p) => p.when.getDate()), [23, 24, 30, 31]);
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
  const now = new Date('2027-01-02T23:00:00');
  let r = newCelebrations(s, null, now);
  assert.deepEqual(r.show, []);
  s.purchases.push({ id: 'w', itemId: 'weapon-dragon', price: 0, createdAt: at('2026-12-31') });
  for (let i = 0; i < 13; i++) {
    s.attempts.push({ id: `a${i}`, childId: 'k', subject: 'Maths', topic: 't', correct: 10, total: 10, xp: 120, coins: 10, createdAt: at('2027-01-02', 8 + i) });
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

test('weekly quests: 4 subjects of 3 stages, a fitness target and the Myobrace, then a perfect-week bonus', () => {
  const s = base();
  const now = new Date('2027-01-16T20:00:00');
  let w = weeklyQuests(s, QUEST_SUBJECTS, now);
  assert.equal(w.week, '2027-01-11');
  assert.equal(w.total, 6);
  assert.equal(w.doneCount, 0);
  assert.equal(w.daysLeft, 2);
  for (const subj of QUEST_SUBJECTS) for (let st = 1; st <= 3; st++) s.attempts.push({ ...wq(`${subj}${st}`, subj, st, 10, 40, 100, at('2027-01-12', 8 + st)), questWeek: '2027-01-11' });
  sixChallenges(s);
  for (let i = 0; i < 6; i++) s.submissions.push({ id: `f${i}`, challengeId: `c${i + 1}`, childId: 'k', value: 20, status: 'approved', createdAt: at('2027-01-13', 8 + i) });
  w = weeklyQuests(s, QUEST_SUBJECTS, now);
  // One Myobrace tick covers the week, but only from Saturday on.
  s.braceDays = ['2027-01-13'];
  w = weeklyQuests(s, QUEST_SUBJECTS, now);
  assert.equal(w.complete, false);
  assert.deepEqual(w.brace, { opens: '2027-01-16', open: true, done: false });
  assert.equal(weeklyQuests(s, QUEST_SUBJECTS, new Date('2027-01-15T20:00:00')).brace.open, false);
  s.braceDays.push('2027-01-16');
  w = weeklyQuests(s, QUEST_SUBJECTS, now);
  assert.equal(w.complete, true);
  // Every weekly target pays coins, and one of them is enough for the fitness quest.
  assert.deepEqual([...fitnessCoins(s).values()], [80, 80, 80, 80, 80, 80]);
  assert.deepEqual([w.fitness.reached, w.fitness.total, w.fitness.ratio], [6, 6, 1]);
  assert.equal(weeklyQuests({ ...s, submissions: s.submissions.slice(0, 1) }, QUEST_SUBJECTS, now).complete, true);
  assert.equal(weeklyQuests({ ...s, submissions: [] }, QUEST_SUBJECTS, now).complete, false);
  // The most a week pays without the boss and skills: 480 + 480 + 60 + 100 = 1,120, with 6 challenges.
  const st = computeStats(s, now);
  const chests = allBattles(s, now).filter((b) => b.status === 'won').reduce((n, b) => n + b.boss.coins, 0);
  assert.equal(st.coins - chests, 480 + 480 + 60 + 100);
});

test('monthly boss: the real game starts with the first boss, one per calendar month, hitting back when a quest ends', () => {
  const s = base();
  const b = battleOn(s, '2027-01-19', new Date('2027-01-19T09:00:00'));
  assert.equal(b.boss.name, 'Glitch Golem');
  assert.deepEqual([b.week, b.end], ['2027-01-01', '2027-01-31']);
  // The quests ending 10 and 17 January were fully skipped: 6 unfinished each, 6 x 15 = 90 (DEF 1).
  const back = b.log.filter((e) => e.who === 'boss');
  assert.deepEqual(back.map((e) => [dayKey(e.at), e.dmg]), [['2027-01-10', 90], ['2027-01-17', 90]]);
  assert.equal(b.status, 'lost');
  const next = battleOn(s, '2027-02-02', new Date('2027-02-02T09:00:00'));
  assert.deepEqual([next.week, next.end, next.boss.name], ['2027-02-01', '2027-02-28', 'Shadow Hydra']);
  // The trial has one boss too.
  const trial = battleOn(s, '2026-12-31', new Date('2026-12-31T09:00:00'));
  assert.deepEqual([trial.week, trial.end, trial.daysLeft], ['2026-12-21', '2026-12-31', 1]);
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
  assert.deepEqual([first.daysLeft, first.brace.opens, first.week], [10, '2027-01-09', '2027-01-04']);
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
  // A full first quest, with the one Myobrace tick, pays the usual week.
  for (const subj of QUEST_SUBJECTS) for (let n = 1; n <= 3; n++) s.attempts.push({ ...wq(`${subj}${n}`, subj, n, 10, 40, 100, at('2027-01-02', 8 + n)), questWeek: '2027-01-04' });
  sixChallenges(s);
  for (let i = 0; i < 6; i++) s.submissions.push({ id: `f${i}`, challengeId: `c${i + 1}`, childId: 'k', value: 20, status: 'approved', createdAt: at(i < 3 ? '2027-01-01' : '2027-01-08', 8 + i) });
  s.braceDays.push('2027-01-10');
  const end = new Date('2027-01-10T20:00:00');
  const real = currentSeason(s, end);
  assert.equal(weeklyQuests(real, QUEST_SUBJECTS, end).complete, true);
  assert.equal(computeStats(real, end).coins, 480 + 480 + 60 + 100);
});

test('reminders: the boss call waits for the Sunday the first quest ends', () => {
  const s = base();
  const hours = (d: string) => reminderPlan(s, new Date(d)).map((p) => [p.when.getDate(), p.when.getHours()]);
  assert.deepEqual(hours('2027-01-03T17:00:00')[0], [9, 16]);
  assert.deepEqual(hours('2027-01-10T17:00:00')[0], [10, 19]);
});

test('skipping: only skipped questions come back at the end, and every question must be solved', () => {
  let r = startRun(4);
  const solve = (tries: number) => { r = nextQuestion(solveQuestion(r, tries)); };
  solve(1); // question 0
  r = skipQuestion(r); // skip 1
  solve(2); // question 2
  r = skipQuestion(r); // skip 3
  assert.deepEqual(r.queue, [1, 3]);
  assert.deepEqual(r.skipped, [1, 3]);
  // A skipped question can be skipped again while another one is open.
  r = skipQuestion(r);
  assert.deepEqual(r.queue, [3, 1]);
  assert.deepEqual(r.skipped, [1, 3]);
  solve(1);
  assert.equal(canSkip(r), false);
  assert.equal(skipQuestion(r), r);
  assert.deepEqual(solvedTries(r), [1, 2, 1]);
  solve(3);
  assert.deepEqual(r.queue, []);
  assert.deepEqual(r.tries, [1, 3, 2, 1]);
});

test('autosave: a run comes back with its wrong answers, but only for the same week and stage', () => {
  const q = { id: 'a', options: ['1', '2', '3', '4'], answerIndex: 2 } as never;
  const fresh = { week: '2027-01-04', stage: 1, questions: [q, q], order: startRun(2), wrongBy: {}, hiddenBy: {}, eagleUsed: 0 };
  assert.equal(runStarted(fresh), false);
  assert.equal(runStarted({ ...fresh, wrongBy: { 0: [1] } }), true);
  assert.equal(runStarted({ ...fresh, eagleUsed: 1 }), true);
  assert.equal(runStarted({ ...fresh, order: skipQuestion(fresh.order) }), true);
  const run = { ...fresh, order: nextQuestion(solveQuestion(fresh.order, 3)), wrongBy: { 0: [0, 1], 1: [3] }, hiddenBy: { 1: [0] }, eagleUsed: 1 };
  const raw = JSON.stringify(run);
  const back = parseRun(raw, '2027-01-04', 1);
  assert.deepEqual(back?.wrongBy[1], [3]);
  assert.deepEqual(back, JSON.parse(raw));
  assert.equal(parseRun(raw, '2027-01-04', 2), null);
  assert.equal(parseRun(raw, '2027-01-11', 1), null);
  assert.equal(parseRun(raw, null, null), null);
  assert.equal(parseRun(null, null, null), null);
  assert.equal(parseRun('{broken', null, null), null);
});

test('fitness targets add up over the week: part of a target pays that part, XP stays full', () => {
  const s = base();
  s.challenges[0].target = 50;
  const add = (id: string, value: number, day: string, extra = {}) =>
    s.submissions.push({ id, challengeId: 'c1', childId: 'k', value, target: 50, status: 'approved' as const, createdAt: at(day), ...extra });
  const now = new Date('2027-01-16T20:00:00');
  const fit = () => weeklyQuests(s, QUEST_SUBJECTS, now).fitness;
  add('a', 20, '2027-01-12');
  add('b', 20, '2027-01-14');
  assert.deepEqual(fit().byChallenge.get('c1'), { total: 40, share: 0.8 });
  assert.deepEqual([fit().reached, computeStats(s, now).coins, computeStats(s, now).xp], [0, 64, 80]);
  // A session waiting for a parent counts in what the next one would pay, not in the total.
  add('p', 5, '2027-01-15', { status: 'pending' });
  assert.equal(coinsForSession(s, 'c1', 50, now), 8);
  assert.equal(fit().byChallenge.get('c1')!.total, 40);
  add('c', 30, '2027-01-16');
  assert.equal(fit().reached, 1);
  assert.deepEqual([...fitnessCoins(s).values()], [32, 32, 16]);
  // Raising the target later changes nothing that was earned.
  s.challenges[0].target = 100;
  assert.equal(computeStats(s, now).coins, 80);
  // A new week starts from zero, and one challenge done over and over is still one target.
  add('d', 500, '2027-01-18');
  const next = weeklyQuests(s, QUEST_SUBJECTS, new Date('2027-01-18T20:00:00')).fitness;
  assert.deepEqual([next.reached, next.done, fitnessCoins(s).get('d')], [1, true, 80]);
  // Without a kept target, the challenge's current one is used.
  const old = base();
  old.submissions.push({ id: 'o', challengeId: 'c1', childId: 'k', value: 5, status: 'approved', createdAt: at('2027-01-12') });
  assert.equal(fitnessCoins(old).get('o'), 20);
});
