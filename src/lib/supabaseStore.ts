import type { SupabaseClient } from '@supabase/supabase-js';
import type { Challenge, Character, Purchase, QuizAttempt, Redemption, Reward, Role, Submission } from './types';
import { DEFAULT_CHARACTER } from './items';
import { dayKey } from './days';
import { VIDEO_KEEP_DAYS, type Store } from './store';

function check<T>(res: { data: T; error: { message: string } | null }): NonNullable<T> {
  if (res.error) throw new Error(res.error.message);
  if (res.data === null) throw new Error('Data not found');
  return res.data as NonNullable<T>;
}

function ok(res: { error: { message: string } | null }): void {
  if (res.error) throw new Error(res.error.message);
}

const toChallenge = (r: any): Challenge => ({
  id: r.id, title: r.title, kind: r.kind, target: Number(r.target), xp: r.xp, coins: r.coins, active: r.active,
  videoRequired: !!r.video_required,
});
const toSubmission = (r: any): Submission => ({
  id: r.id, challengeId: r.challenge_id, childId: r.child_id, value: Number(r.value), target: r.target == null ? null : Number(r.target), status: r.status,
  createdAt: r.created_at, reviewedAt: r.reviewed_at, videoPath: r.video_path ?? null,
});
const toAttempt = (r: any): QuizAttempt => ({
  id: r.id, childId: r.child_id, subject: r.subject, topic: r.topic, correct: r.correct, total: r.total,
  xp: r.xp, coins: r.coins, createdAt: r.created_at, questWeek: r.quest_week ?? null, stage: r.stage ?? null,
});
const toReward = (r: any): Reward => ({ id: r.id, category: r.category, name: r.name, price: r.price, active: r.active });
const toPurchase = (r: any): Purchase => ({ id: r.id, itemId: r.item_id, price: r.price, createdAt: r.created_at });
const toCharacter = (r: any): Character => ({ ...DEFAULT_CHARACTER, ...(r?.data ?? {}) });

/** The profile tables come from migration 002. Until it has run, the rest of the app keeps working. */
const missingTable = (e: { code?: string; message: string } | null) =>
  !!e && (e.code === '42P01' || e.code === 'PGRST205' || /does not exist|schema cache/i.test(e.message));

const toRedemption = (r: any): Redemption => ({
  id: r.id, rewardId: r.reward_id, childId: r.child_id, price: r.price, status: r.status,
  createdAt: r.created_at, reviewedAt: r.reviewed_at,
});

/** Family data in Supabase. Row level security in supabase/schema.sql decides who may do what. */
export async function createSupabaseStore(sb: SupabaseClient): Promise<Store> {
  const { data: auth } = await sb.auth.getUser();
  if (!auth.user) throw new Error('Not signed in');
  const me = check(await sb.from('profiles').select('id, family_id, role, display_name').eq('id', auth.user.id).single());
  const family: string = me.family_id;
  const role = me.role as Role;
  const child = check(
    await sb.from('profiles').select('id, display_name').eq('family_id', family).eq('role', 'child').limit(1).single(),
  );

  return {
    mode: 'supabase',
    async load() {
      const [attempts, challenges, submissions, rewards, redemptions, purchases, characters, brace] = await Promise.all([
        sb.from('quiz_attempts').select('*').order('created_at'),
        sb.from('challenges').select('*').order('created_at'),
        sb.from('challenge_submissions').select('*').order('created_at'),
        sb.from('rewards').select('*').order('price'),
        sb.from('redemptions').select('*').order('created_at'),
        sb.from('purchases').select('*').order('created_at'),
        sb.from('characters').select('*').eq('child_id', child.id).maybeSingle(),
        sb.from('brace_days').select('day').order('day'),
      ]);
      const profileReady = !missingTable(purchases.error) && !missingTable(characters.error);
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
        purchases: profileReady ? (check(purchases) as any[]).map(toPurchase) : [],
        // Empty until migration 005 has run.
        braceDays: missingTable(brace.error) ? [] : (check(brace) as any[]).map((r) => r.day as string),
        character: profileReady && characters.data ? toCharacter(characters.data) : DEFAULT_CHARACTER,
        profileReady,
      };
    },
    async recordQuiz(a) {
      const { questWeek, stage, ...rest } = a;
      ok(await sb.from('quiz_attempts').insert({ family_id: family, child_id: auth.user!.id, ...rest, quest_week: questWeek ?? null, stage: stage ?? null }));
    },
    async submitChallenge(challengeId, value, video) {
      const row: Record<string, unknown> = { family_id: family, child_id: auth.user!.id, challenge_id: challengeId, value };
      let path: string | null = null;
      if (video) {
        // Videos live in a private bucket, in a folder per family and child (see migration 004).
        const type = video.mimeType || 'video/mp4';
        const ext = type.split('/')[1]?.replace('quicktime', 'mov') || 'mp4';
        path = `${family}/${auth.user!.id}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
        const body = await (await fetch(video.uri)).arrayBuffer();
        const up = await sb.storage.from('proofs').upload(path, body, { contentType: type });
        if (up.error) throw new Error(`Video upload failed: ${up.error.message}`);
        row.video_path = path;
      }
      const res = await sb.from('challenge_submissions').insert(row);
      ok(res);
    },
    async videoUrl(path) {
      const res = await sb.storage.from('proofs').createSignedUrl(path, 3600);
      if (res.error || !res.data) throw new Error(res.error?.message ?? 'Video not found');
      return res.data.signedUrl;
    },
    async cleanupVideos() {
      if (role !== 'parent') return 0;
      const cutoff = new Date(Date.now() - VIDEO_KEEP_DAYS * 86400000).toISOString();
      const old = await sb.from('challenge_submissions').select('id, video_path')
        .not('video_path', 'is', null).neq('status', 'pending').lt('reviewed_at', cutoff);
      if (old.error || !old.data?.length) return 0;
      const rm = await sb.storage.from('proofs').remove(old.data.map((r: any) => r.video_path));
      if (rm.error) return 0;
      ok(await sb.from('challenge_submissions').update({ video_path: null }).in('id', old.data.map((r: any) => r.id)));
      return old.data.length;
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
    async updateChallenge(id, { title, target, xp }) {
      // Row level security turns a refused update into zero rows, so ask for the row back.
      check(await sb.from('challenges').update({ title, target, xp }).eq('id', id).select('id').single());
    },
    async setChallengeActive(id, active) {
      ok(await sb.from('challenges').update({ active }).eq('id', id));
    },
    async setChallengeVideo(id, required) {
      ok(await sb.from('challenges').update({ video_required: required }).eq('id', id));
    },
    async addReward(r) {
      ok(await sb.from('rewards').insert({ family_id: family, ...r }));
    },
    async setRewardActive(id, active) {
      ok(await sb.from('rewards').update({ active }).eq('id', id));
    },
    async buyItem(itemId) {
      // The price is copied from game_items by a database trigger.
      ok(await sb.from('purchases').insert({ family_id: family, child_id: auth.user!.id, item_id: itemId }));
    },
    async logBrace() {
      ok(await sb.from('brace_days').insert({ family_id: family, child_id: auth.user!.id, day: dayKey(new Date()) }));
    },
    async saveCharacter(c) {
      ok(await sb.from('characters').upsert({ child_id: auth.user!.id, family_id: family, data: c, updated_at: new Date().toISOString() }));
    },
    async signOut() {
      await sb.auth.signOut();
    },
  };
}
