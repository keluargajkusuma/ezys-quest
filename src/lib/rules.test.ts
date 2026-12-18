import { test } from 'node:test';
import assert from 'node:assert/strict';
import { computeStats, dailyQuests, quizReward, streak, bonusDays, owns, powerScore } from './rules.ts';
import type { Snapshot } from './types.ts';
import { DEFAULT_CHARACTER } from './items.ts';

const base = (): Snapshot => ({
  role: 'child', userName: 'Ezy', childId: 'k', childName: 'Ezy',
  attempts: [], submissions: [], redemptions: [], purchases: [], character: DEFAULT_CHARACTER, profileReady: true,
  challenges: [{ id: 'c1', title: 'Push-up', kind: 'reps', target: 20, xp: 40, coins: 15, active: true }],
  rewards: [{ id: 'r1', category: 'x', name: 'Game', price: 150, active: true }],
});
const at = (d: string, h = 10) => new Date(`${d}T${String(h).padStart(2, '0')}:00:00`).toISOString();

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
  assert.equal(st.level, 1);
});

test('daily bonus needs 2 quizzes and an approved challenge on the same day', () => {
  const s = base();
  const q = (id: string, d: string) => ({ id, childId: 'k', subject: 'Maths', topic: 't', correct: 5, total: 10, xp: 50, coins: 5, createdAt: at(d) });
  s.attempts.push(q('a', '2026-12-10'), q('b', '2026-12-10'), q('c', '2026-12-11'));
  s.submissions.push({ id: 's', challengeId: 'c1', childId: 'k', value: 20, status: 'approved', createdAt: at('2026-12-10', 18) });
  s.submissions.push({ id: 't', challengeId: 'c1', childId: 'k', value: 20, status: 'approved', createdAt: at('2026-12-11', 18) });
  assert.deepEqual(bonusDays(s), ['2026-12-10']);
});

test('streak survives until the end of today', () => {
  const s = base();
  for (const d of ['2026-12-12', '2026-12-13', '2026-12-14']) {
    s.attempts.push({ id: d, childId: 'k', subject: 'M', topic: 't', correct: 1, total: 1, xp: 0, coins: 0, createdAt: at(d) });
  }
  assert.equal(streak(s, new Date('2026-12-15T08:00:00')), 3);
  assert.equal(streak(s, new Date('2026-12-16T08:00:00')), 0);
});

test('daily quests pick two different subjects and stay stable after finishing one', () => {
  const s = base();
  const topics = [
    { subject: 'Maths', topic: 'M1' }, { subject: 'Maths', topic: 'M2' },
    { subject: 'Science', topic: 'S1' }, { subject: 'English', topic: 'E1' },
  ];
  const now = new Date('2026-12-15T09:00:00');
  const before = dailyQuests(s, topics, now);
  assert.equal(before.quizzes.length, 2);
  assert.notEqual(before.quizzes[0].subject, before.quizzes[1].subject);
  s.attempts.push({ id: 'z', childId: 'k', subject: before.quizzes[0].subject, topic: before.quizzes[0].topic, correct: 1, total: 1, xp: 0, coins: 0, createdAt: now.toISOString() });
  const after = dailyQuests(s, topics, now);
  assert.deepEqual(after.quizzes.map((q) => q.topic), before.quizzes.map((q) => q.topic));
  assert.equal(after.doneCount, 1);
  assert.equal(after.total, 3);
});

test('purchases cost coins, and skills only boost activity after they were bought', () => {
  const s = base();
  s.attempts.push({ id: 'a', childId: 'k', subject: 'Maths', topic: 't', correct: 10, total: 10, xp: 120, coins: 10, createdAt: at('2026-12-10') });
  s.attempts.push({ id: 'b', childId: 'k', subject: 'Maths', topic: 't', correct: 10, total: 10, xp: 120, coins: 10, createdAt: at('2026-12-12') });
  s.submissions.push({ id: 's1', challengeId: 'c1', childId: 'k', value: 20, status: 'approved', createdAt: at('2026-12-12') });
  s.purchases.push({ id: 'p1', itemId: 'skill-xp', price: 300, createdAt: at('2026-12-11') });
  s.purchases.push({ id: 'p2', itemId: 'skill-fit', price: 300, createdAt: at('2026-12-11') });
  const st = computeStats(s, new Date('2026-12-12T20:00:00'));
  assert.equal(st.xp, 120 + 132 + 40);
  assert.equal(st.coins, 10 + 10 + 15 + 3 - 600);
});

test('starter gear is owned and power adds armor and weapon', () => {
  const s = base();
  assert.equal(owns(s, 'armor-basic'), true);
  assert.equal(owns(s, 'armor-dragon'), false);
  s.purchases.push({ id: 'p', itemId: 'armor-dragon', price: 900, createdAt: at('2026-12-11') });
  assert.equal(owns(s, 'armor-dragon'), true);
  assert.deepEqual(powerScore('armor-dragon', 'weapon-iron'), { def: 10, atk: 3, total: 13 });
});

test('streak shield covers one missed day', () => {
  const s = base();
  for (const d of ['2026-12-10', '2026-12-11', '2026-12-13', '2026-12-14']) {
    s.attempts.push({ id: d, childId: 'k', subject: 'M', topic: 't', correct: 1, total: 1, xp: 0, coins: 0, createdAt: at(d) });
  }
  const now = new Date('2026-12-14T20:00:00');
  assert.equal(streak(s, now), 2);
  s.purchases.push({ id: 'p', itemId: 'skill-shield', price: 250, createdAt: at('2026-12-09') });
  assert.equal(streak(s, now), 4);
});
