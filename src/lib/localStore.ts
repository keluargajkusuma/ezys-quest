import 'expo-sqlite/localStorage/install';
import type { Role, Snapshot } from './types';
import { DEFAULT_CHALLENGES, DEFAULT_REWARDS, type Store } from './store';

const KEY = 'ezysquest:demo:v1';
const CHILD_ID = 'demo-child';

type Data = Omit<Snapshot, 'role' | 'userName' | 'childId' | 'childName'>;

const uid = () => `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
const now = () => new Date().toISOString();

function seed(): Data {
  return {
    attempts: [],
    submissions: [],
    redemptions: [],
    challenges: DEFAULT_CHALLENGES.map((c) => ({ ...c, id: uid(), active: true })),
    rewards: DEFAULT_REWARDS.map((r) => ({ ...r, id: uid(), active: true })),
  };
}

function read(): Data {
  const raw = localStorage.getItem(KEY);
  if (!raw) {
    const d = seed();
    localStorage.setItem(KEY, JSON.stringify(d));
    return d;
  }
  return JSON.parse(raw) as Data;
}

function write(fn: (d: Data) => void) {
  const d = read();
  fn(d);
  localStorage.setItem(KEY, JSON.stringify(d));
}

/** Demo mode: everything lives on this phone. Used until Supabase keys are set. */
export function createLocalStore(role: Role): Store {
  return {
    mode: 'demo',
    async load() {
      return {
        ...read(),
        role,
        userName: role === 'child' ? 'Ezy' : 'Ayah/Bunda',
        childId: CHILD_ID,
        childName: 'Ezy',
      };
    },
    async recordQuiz(a) {
      write((d) => d.attempts.push({ ...a, id: uid(), childId: CHILD_ID, createdAt: now() }));
    },
    async submitChallenge(challengeId, value) {
      write((d) => d.submissions.push({ id: uid(), challengeId, childId: CHILD_ID, value, status: 'pending', createdAt: now() }));
    },
    async redeem(rewardId) {
      write((d) => {
        const r = d.rewards.find((x) => x.id === rewardId);
        if (!r) throw new Error('Hadiah tidak ditemukan');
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
    async setChallengeActive(id, active) {
      write((d) => d.challenges.forEach((c) => c.id === id && (c.active = active)));
    },
    async addReward(r) {
      write((d) => d.rewards.push({ ...r, id: uid(), active: true }));
    },
    async setRewardActive(id, active) {
      write((d) => d.rewards.forEach((r) => r.id === id && (r.active = active)));
    },
    async signOut() {},
  };
}
