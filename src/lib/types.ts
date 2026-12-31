export type Role = 'parent' | 'child';
export type ReviewStatus = 'pending' | 'approved' | 'rejected';
export type ChallengeKind = 'reps' | 'timed' | 'distance';

export interface Challenge {
  id: string;
  title: string;
  kind: ChallengeKind;
  /** reps: count, timed: seconds, distance: km */
  target: number;
  xp: number;
  coins: number;
  active: boolean;
  /** Ezy must attach a short video to send this challenge. */
  videoRequired?: boolean;
}

export interface Submission {
  id: string;
  challengeId: string;
  childId: string;
  value: number;
  /** The challenge's weekly target when this was sent. Missing on sessions from before migration 008. */
  target?: number | null;
  status: ReviewStatus;
  createdAt: string;
  reviewedAt?: string | null;
  /** Where the proof video is stored, until it is cleaned up. */
  videoPath?: string | null;
}

export interface QuizAttempt {
  id: string;
  childId: string;
  subject: string;
  topic: string;
  correct: number;
  total: number;
  xp: number;
  coins: number;
  createdAt: string;
  /** Monday of the week, for a weekly quest stage. Empty for practice quizzes. */
  questWeek?: string | null;
  /** Weekly quest stage, 1 to 4. */
  stage?: number | null;
}

export interface Reward {
  id: string;
  category: string;
  name: string;
  price: number;
  active: boolean;
}

export interface Redemption {
  id: string;
  rewardId: string;
  childId: string;
  price: number;
  status: ReviewStatus;
  createdAt: string;
  reviewedAt?: string | null;
}

export interface Snapshot {
  role: Role;
  userName: string;
  childId: string;
  childName: string;
  attempts: QuizAttempt[];
  challenges: Challenge[];
  submissions: Submission[];
  rewards: Reward[];
  redemptions: Redemption[];
  purchases: Purchase[];
  /** Days (YYYY-MM-DD) Ezy gave the weekly Myobrace tick. */
  braceDays: string[];
  character: Character;
  /** False when the database has not been updated for the profile yet. */
  profileReady: boolean;
}

export interface Question {
  id: string;
  subject: string;
  stage: number;
  topic: string;
  difficulty: number;
  question: string;
  options: string[];
  answerIndex: number;
  explanation: string;
  passage?: string;
  /** Language level on the CEFR scale, used for Arabic. */
  cefr?: string;
  status: string;
}

export type ItemKind = 'skill' | 'armor' | 'weapon';

export interface Purchase {
  id: string;
  itemId: string;
  price: number;
  createdAt: string;
}

export interface Look {
  skin: number;
  hair: number;
  hairColor: number;
}

export interface Character {
  look: Look;
  /** 'portrait' shows the face, 'full' the whole body with equipment. */
  display: 'portrait' | 'full';
  armor: string;
  weapon: string;
}
