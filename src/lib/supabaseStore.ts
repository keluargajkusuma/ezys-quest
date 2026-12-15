import type { SupabaseClient } from '@supabase/supabase-js';
import type { Challenge, QuizAttempt, Redemption, Reward, Role, Submission } from './types';
import type { Store } from './store';

function check<T>(res: { data: T; error: { message: string } | null }): NonNullable<T> {
  if (res.error) throw new Error(res.error.message);
  if (res.data === null) throw new Error('Data tidak ditemukan');
  return res.data as NonNullable<T>;
}

function ok(res: { error: { message: string } | null }): void {
  if (res.error) throw new Error(res.error.message);
}

/* eslint-disable @typescript-eslint/no-explicit-any */
const toChallenge = (r: any): Challenge => ({
  id: r.id, title: r.title, kind: r.kind, target: Number(r.target), xp: r.xp, coins: r.coins, active: r.active,
});
const toSubmission = (r: any): Submission => ({
  id: r.id, challengeId: r.challenge_id, childId: r.child_id, value: Number(r.value), status: r.status,
  createdAt: r.created_at, reviewedAt: r.reviewed_at,
});
const toAttempt = (r: any): QuizAttempt => ({
  id: r.id, childId: r.child_id, subject: r.subject, topic: r.topic, correct: r.correct, total: r.total,
  xp: r.xp, coins: r.coins, createdAt: r.created_at,
});
const toReward = (r: any): Reward => ({ id: r.id, category: r.category, name: r.name, price: r.price, active: r.active });
const toRedemption = (r: any): Redemption => ({
  id: r.id, rewardId: r.reward_id, childId: r.child_id, price: r.price, status: r.status,
  createdAt: r.created_at, reviewedAt: r.reviewed_at,
});

/** Family data in Supabase. Row level security in supabase/schema.sql decides who may do what. */
export async function createSupabaseStore(sb: SupabaseClient): Promise<Store> {
  const { data: auth } = await sb.auth.getUser();
  if (!auth.user) throw new Error('Belum masuk');
  const me = check(await sb.from('profiles').select('id, family_id, role, display_name').eq('id', auth.user.id).single());
  const family: string = me.family_id;
  const role = me.role as Role;
  const child = check(
    await sb.from('profiles').select('id, display_name').eq('family_id', family).eq('role', 'child').limit(1).single(),
  );

  return {
    mode: 'supabase',
    async load() {
      const [attempts, challenges, submissions, rewards, redemptions] = await Promise.all([
        sb.from('quiz_attempts').select('*').order('created_at'),
        sb.from('challenges').select('*').order('created_at'),
        sb.from('challenge_submissions').select('*').order('created_at'),
        sb.from('rewards').select('*').order('price'),
        sb.from('redemptions').select('*').order('created_at'),
      ]);
      return {
        role,
        userName: me.display_name,
        childId: child.id,
        childName: child.display_name,
        attempts: check(attempts).map(toAttempt),
        challenges: check(challenges).map(toChallenge),
        submissions: check(submissions).map(toSubmission),
        rewards: check(rewards).map(toReward),
        redemptions: check(redemptions).map(toRedemption),
      };
    },
    async recordQuiz(a) {
      ok(await sb.from('quiz_attempts').insert({ family_id: family, child_id: auth.user!.id, ...a }));
    },
    async submitChallenge(challengeId, value) {
      ok(await sb.from('challenge_submissions').insert({ family_id: family, child_id: auth.user!.id, challenge_id: challengeId, value }));
    },
    async redeem(rewardId) {
      // The price is filled in by a database trigger from the rewards table.
      ok(await sb.from('redemptions').insert({ family_id: family, child_id: auth.user!.id, reward_id: rewardId }));
    },
    async review(kind, id, approve) {
      const table = kind === 'submission' ? 'challenge_submissions' : 'redemptions';
      ok(
        await sb.from(table)
          .update({ status: approve ? 'approved' : 'rejected', reviewed_at: new Date().toISOString() })
          .eq('id', id).eq('status', 'pending'),
      );
    },
    async addChallenge(c) {
      ok(await sb.from('challenges').insert({ family_id: family, ...c }));
    },
    async setChallengeActive(id, active) {
      ok(await sb.from('challenges').update({ active }).eq('id', id));
    },
    async addReward(r) {
      ok(await sb.from('rewards').insert({ family_id: family, ...r }));
    },
    async setRewardActive(id, active) {
      ok(await sb.from('rewards').update({ active }).eq('id', id));
    },
    async signOut() {
      await sb.auth.signOut();
    },
  };
}
