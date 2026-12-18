import type { Challenge, ChallengeKind, Character, QuizAttempt, Reward, Role, Snapshot } from './types';

export interface NewChallenge {
  title: string;
  kind: ChallengeKind;
  target: number;
  xp: number;
  coins: number;
}

export interface NewReward {
  category: string;
  name: string;
  price: number;
}

/** Everything the screens need. Implemented by the local demo store and the Supabase store. */
export interface Store {
  readonly mode: 'demo' | 'supabase';
  load(): Promise<Snapshot>;
  recordQuiz(a: Omit<QuizAttempt, 'id' | 'childId' | 'createdAt'>): Promise<void>;
  submitChallenge(challengeId: string, value: number): Promise<void>;
  redeem(rewardId: string): Promise<void>;
  review(kind: 'submission' | 'redemption', id: string, approve: boolean): Promise<void>;
  addChallenge(c: NewChallenge): Promise<void>;
  setChallengeActive(id: string, active: boolean): Promise<void>;
  addReward(r: NewReward): Promise<void>;
  setRewardActive(id: string, active: boolean): Promise<void>;
  /** Buys a skill or piece of equipment with coins. */
  buyItem(itemId: string): Promise<void>;
  saveCharacter(c: Character): Promise<void>;
  signOut(): Promise<void>;
}

export const DEFAULT_CHALLENGES: Omit<Challenge, 'id' | 'active'>[] = [
  { title: 'Push-up Warrior', kind: 'reps', target: 20, xp: 40, coins: 15 },
  { title: 'Sit-up Squad', kind: 'reps', target: 25, xp: 40, coins: 15 },
  { title: 'Plank Titan', kind: 'timed', target: 60, xp: 30, coins: 10 },
  { title: 'Lompat tali', kind: 'reps', target: 100, xp: 40, coins: 15 },
  { title: 'Lari 1 km', kind: 'distance', target: 1, xp: 60, coins: 20 },
];

export const DEFAULT_REWARDS: Omit<Reward, 'id' | 'active'>[] = [
  { category: 'Waktu main', name: 'Main game 30 menit', price: 150 },
  { category: 'Uang jajan', name: 'Jajan Rp20.000', price: 200 },
  { category: 'Pengalaman', name: 'Pilih menu makan malam', price: 120 },
  { category: 'Hak istimewa', name: 'Tidur 30 menit lebih larut', price: 180 },
  { category: 'Avatar', name: 'Kostum Ksatria Naga', price: 300 },
  { category: 'Wishlist', name: 'Set Lego pilihan Ezy', price: 1500 },
];

export type DemoRole = Role;
