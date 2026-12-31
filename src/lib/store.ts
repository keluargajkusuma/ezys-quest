import type { Challenge, ChallengeKind, Character, QuizAttempt, Reward, Role, Snapshot } from './types';

export interface NewChallenge {
  title: string;
  kind: ChallengeKind;
  target: number;
  xp: number;
  coins: number;
}

/** What a parent can change on a challenge. The kind stays, because old results are in its unit. */
export type ChallengeEdit = Pick<NewChallenge, 'title' | 'target' | 'xp'>;

export interface NewReward {
  category: string;
  name: string;
  price: number;
}

/** A video picked or recorded on the phone. */
export interface VideoFile {
  uri: string;
  mimeType?: string | null;
  /** Milliseconds. */
  duration?: number | null;
  /** Bytes. */
  size?: number | null;
}

/** Proof videos: at most this long and this big. */
export const VIDEO_MAX_SECONDS = 15;
export const VIDEO_MAX_MB = 50;
/** Reviewed proof videos are deleted after this many days. */
export const VIDEO_KEEP_DAYS = 7;

/** Everything the screens need. Implemented by the local demo store and the Supabase store. */
export interface Store {
  readonly mode: 'demo' | 'supabase';
  load(): Promise<Snapshot>;
  recordQuiz(a: Omit<QuizAttempt, 'id' | 'childId' | 'createdAt'>): Promise<void>;
  submitChallenge(challengeId: string, value: number, video?: VideoFile | null): Promise<void>;
  /** A link the parent can play the proof video from. */
  videoUrl(path: string): Promise<string>;
  /** Parent only: deletes proof videos reviewed more than VIDEO_KEEP_DAYS ago. Returns how many. */
  cleanupVideos(): Promise<number>;
  redeem(rewardId: string): Promise<void>;
  review(kind: 'submission' | 'redemption', id: string, approve: boolean): Promise<void>;
  addChallenge(c: NewChallenge): Promise<void>;
  updateChallenge(id: string, c: ChallengeEdit): Promise<void>;
  setChallengeActive(id: string, active: boolean): Promise<void>;
  setChallengeVideo(id: string, required: boolean): Promise<void>;
  addReward(r: NewReward): Promise<void>;
  setRewardActive(id: string, active: boolean): Promise<void>;
  /** Buys a skill or piece of equipment with coins. */
  buyItem(itemId: string): Promise<void>;
  saveCharacter(c: Character): Promise<void>;
  /** Child only: gives this week's Myobrace tick, dated today. */
  logBrace(): Promise<void>;
  signOut(): Promise<void>;
}

export const DEFAULT_CHALLENGES: Omit<Challenge, 'id' | 'active'>[] = [
  { title: 'Push-up Warrior', kind: 'reps', target: 20, xp: 40, coins: 15 },
  { title: 'Sit-up Squad', kind: 'reps', target: 25, xp: 40, coins: 15 },
  { title: 'Plank Titan', kind: 'timed', target: 60, xp: 30, coins: 10 },
  { title: 'Jump Rope', kind: 'reps', target: 100, xp: 40, coins: 15 },
  { title: 'Dead Hang', kind: 'timed', target: 30, xp: 30, coins: 10 },
  { title: '1 km Run', kind: 'distance', target: 1, xp: 60, coins: 20 },
];

export const DEFAULT_REWARDS: Omit<Reward, 'id' | 'active'>[] = [
  { category: 'Screen time', name: '30 minutes of gaming', price: 150 },
  { category: 'Pocket money', name: 'Rp20,000 pocket money', price: 200 },
  { category: 'Experience', name: 'Choose dinner', price: 120 },
  { category: 'Privilege', name: 'Stay up 30 minutes later', price: 180 },
  { category: 'Avatar', name: 'Dragon Knight costume', price: 300 },
  { category: 'Wishlist', name: 'Lego set of your choice', price: 1500 },
];

export type DemoRole = Role;
