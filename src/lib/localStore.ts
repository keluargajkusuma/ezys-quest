import { storage } from './storage';
import type { Role, Snapshot } from './types';
import { DEFAULT_CHALLENGES, DEFAULT_REWARDS, VIDEO_KEEP_DAYS, type Store } from './store';
import { DEFAULT_CHARACTER, GEAR_ITEMS, itemById, skillById, skillItemId } from './items';
import { TOPICS } from './questions';
import { quizReward } from './rules';
import { dayKey } from './days';
import { inSeason } from './season';

const KEY = 'ezysquest:demo:v2';
const CHILD_ID = 'demo-child';

type Data = Omit<Snapshot, 'role' | 'userName' | 'childId' | 'childName' | 'profileReady'>;

const uid = () => `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
const now = () => new Date().toISOString();

/** Demo history: a week of play, so the preview has XP and coins to spend. */
function history(challengeId: string) {
  const attempts: Data['attempts'] = [];
  const submissions: Data['submissions'] = [];
  for (let day = 1; day <= 8; day++) {
    const at = new Date(Date.now() - day * 86_400_000).toISOString();
    for (const k of [0, 1]) {
      const t = TOPICS[(day * 2 + k) % TOPICS.length];
      const correct = 7 + ((day + k) % 4);
      attempts.push({ id: uid(), childId: CHILD_ID, subject: t.subject, topic: t.topic, correct, total: 10, ...quizReward(correct, 10), createdAt: at });
    }
    submissions.push({ id: uid(), challengeId, childId: CHILD_ID, value: 20, status: 'approved', createdAt: at, reviewedAt: at });
  }
  return { attempts, submissions };
}

function seed(): Data {
  const challenges = DEFAULT_CHALLENGES.map((c) => ({ ...c, id: uid(), active: true }));
  return {
    ...history(challenges[0].id),
    redemptions: [],
    purchases: [],
    braceDays: [],
    character: DEFAULT_CHARACTER,
    challenges,
    rewards: DEFAULT_REWARDS.map((r) => ({ ...r, id: uid(), active: true })),
  };
}

function read(): Data {
  const raw = storage.getItem(KEY);
  if (!raw) {
    const d = seed();
    storage.setItem(KEY, JSON.stringify(d));
    return d;
  }
  const d = JSON.parse(raw) as Data;
  // Data saved before the profile existed.
  d.purchases ??= [];
  d.braceDays ??= [];
  d.character ??= DEFAULT_CHARACTER;
  return d;
}

function write(fn: (d: Data) => void) {
  const d = read();
  fn(d);
  storage.setItem(KEY, JSON.stringify(d));
}

/** Demo mode: everything lives on this phone. Used until Supabase keys are set. */
export function createLocalStore(role: Role): Store {
  return {
    mode: 'demo',
    async load() {
      return {
        ...read(),
        role,
        userName: role === 'child' ? 'Ezy' : 'Parent',
        childId: CHILD_ID,
        childName: 'Ezy',
        profileReady: true,
      };
    },
    async recordQuiz(a) {
      write((d) => d.attempts.push({ ...a, id: uid(), childId: CHILD_ID, createdAt: now() }));
    },
    async submitChallenge(challengeId, value, video) {
      write((d) => {
        const c = d.challenges.find((x) => x.id === challengeId);
        if (c?.videoRequired && !video) throw new Error('This challenge needs a video');
        // Demo mode keeps the video on this device only.
        d.submissions.push({ id: uid(), challengeId, childId: CHILD_ID, value, target: c?.target ?? null, status: 'pending', createdAt: now(), videoPath: video?.uri ?? null });
      });
    },
    async videoUrl(path) {
      return path;
    },
    async cleanupVideos() {
      let n = 0;
      const cutoff = Date.now() - VIDEO_KEEP_DAYS * 86400000;
      write((d) => d.submissions.forEach((x) => {
        if (x.videoPath && x.status !== 'pending' && x.reviewedAt && new Date(x.reviewedAt).getTime() < cutoff) {
          x.videoPath = null;
          n += 1;
        }
      }));
      return n;
    },
    async redeem(rewardId) {
      write((d) => {
        const r = d.rewards.find((x) => x.id === rewardId);
        if (!r) throw new Error('Reward not found');
        d.redemptions.push({ id: uid(), rewardId, childId: CHILD_ID, price: r.price, status: 'pending', createdAt: now() });
      });
    },
    async review(kind, id, approve) {
      write((d) => {
        const list = kind === 'submission' ? d.submissions : d.redemptions;
        const item = list.find((x) => x.id === id);
        if (item) {
          item.status = approve ? 'approved' : 'rejected';
          item.reviewedAt = now();
        }
      });
    },
    async addChallenge(c) {
      write((d) => d.challenges.push({ ...c, id: uid(), active: true }));
    },
    async updateChallenge(id, { title, target, xp }) {
      write((d) => d.challenges.forEach((c) => c.id === id && Object.assign(c, { title, target, xp })));
    },
    async setChallengeActive(id, active) {
      write((d) => d.challenges.forEach((c) => c.id === id && (c.active = active)));
    },
    async setChallengeVideo(id, required) {
      write((d) => d.challenges.forEach((c) => c.id === id && (c.videoRequired = required)));
    },
    async addReward(r) {
      write((d) => d.rewards.push({ ...r, id: uid(), active: true }));
    },
    async setRewardActive(id, active) {
      write((d) => d.rewards.forEach((r) => r.id === id && (r.active = active)));
    },
    async buyItem(itemId) {
      write((d) => {
        const item = itemById(itemId);
        if (!item) throw new Error('Item not found');
        if (d.purchases.some((p) => p.itemId === itemId && inSeason(p.createdAt))) throw new Error('Already owned');
        if (item.kind !== 'skill') {
          const tier = GEAR_ITEMS.filter((g) => g.kind === item.kind).sort((x, y) => x.price - y.price);
          const prev = tier[tier.findIndex((g) => g.id === itemId) - 1];
          if (prev && prev.price > 0 && !d.purchases.some((p) => p.itemId === prev.id)) throw new Error(`Own ${prev.name} first`);
        }
        const lv = /^skill-(\w+)@(\d)$/.exec(itemId);
        if (lv) {
          const before = Number(lv[2]) === 2 ? `skill-${lv[1]}` : `skill-${lv[1]}@${Number(lv[2]) - 1}`;
          if (!d.purchases.some((p) => p.itemId === before)) throw new Error('Reach the level before this one first');
        }
        const missing = (skillById(itemId.replace(/^skill-/, ''))?.requires ?? [])
          .find((n) => !d.purchases.some((p) => p.itemId === skillItemId(n.skill, n.level)));
        if (missing) throw new Error(`Reach ${skillById(missing.skill)?.name} level ${missing.level} first`);
        d.purchases.push({ id: uid(), itemId, price: item.price, createdAt: now() });
      });
    },
    async saveCharacter(c) {
      write((d) => { d.character = c; });
    },
    async logBrace() {
      write((d) => {
        const today = dayKey(new Date());
        if (!d.braceDays.includes(today)) d.braceDays.push(today);
      });
    },
    async signOut() {},
  };
}
