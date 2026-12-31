// The item catalog. Keep ids and prices in sync with the SQL migrations: gear rows are in
// supabase/migrations/002_profile.sql, skill rows in 003_skill_tree.sql (both generated from this file).
import type { Character, ItemKind } from './types';

export type SkillId =
  | 'spark'
  | 'eagle' | 'iron' | 'guard'
  | 'numbers' | 'words' | 'golden' | 'treasure' | 'power' | 'endurance'
  | 'second' | 'lab' | 'brain' | 'quizmaster' | 'zen' | 'daily' | 'phoenix' | 'battlecry' | 'berserker' | 'stoneskin';

export type BranchId = 'core' | 'mind' | 'body' | 'spirit';

/** Where training points come from. */
export type TrainKind = 'active' | 'maths' | 'science' | 'language' | 'mathsci' | 'language2' | 'correct' | 'highscore' | 'fitness' | 'fullday';

/** A simple bonus that grows with the level: `per` for each level. */
export type BoostKind =
  | 'xpAll' | 'xpQuiz' | 'xpMaths' | 'xpScience' | 'xpLanguage' | 'xpHighScore' | 'xpFitness'
  | 'coinsQuiz' | 'coinsFitness' | 'coinsAll' | 'coinsPerfectWeek'
  | 'atk' | 'def' | 'dmgChallenge' | 'dmgAll' | 'heroHp' | 'chest';

export interface SkillDef {
  id: SkillId;
  name: string;
  branch: BranchId;
  /** Skills that must all reach a paid level before this one can be unlocked. */
  requires?: { skill: SkillId; level: number }[];
  /** Where it sits in the tree: ring 0 is the centre, angle in degrees (0 = right, -90 = up). */
  pos: { ring: number; angle: number };
  train: TrainKind;
  boost?: { kind: BoostKind; per: number };
  unlockPrice: number;
}

export const MAX_SKILL_LEVEL = 5;
/** Training points needed to reach each level. Index 0 is level 1. */
export const SKILL_THRESHOLDS = [0, 60, 150, 300, 500];
/** Coins to pay for each level up, after the points are there. Index 0 is level 2. */
export const LEVEL_UP_PRICES = [200, 400, 700, 1000];
/** Days without training before a skill starts to get rusty. Ezy plays at weekends, so a normal week never causes rust. */
export const RUST_AFTER_DAYS = 8;

export const EAGLE_USES = [1, 2, 1, 2, 3];
export const EAGLE_REMOVES = [1, 1, 2, 2, 2];
export const SECOND_RETRIES = [1, 2, 2, 3, 3];
/** Streak Guard forgives one missed weekend in this many, per level. */
export const GUARD_WINDOW_WEEKENDS = [6, 5, 4, 3, 2];

const times = (n: number) => (n === 1 ? 'once' : n === 2 ? 'twice' : `${n} times`);
const pct = (x: number) => `${Math.round(x * 100)}%`;

export const TRAINING_TEXT: Record<TrainKind, string> = {
  active: 'Any day with a quiz or a fitness challenge.',
  maths: 'Correct answers in Maths quizzes.',
  science: 'Correct answers in Science quizzes.',
  language: 'Correct answers in English or Arabic quizzes.',
  mathsci: 'Correct answers in Maths and Science quizzes.',
  language2: 'Correct answers in English or Arabic quizzes (double points).',
  correct: 'Correct answers in any quiz.',
  highscore: 'Quizzes with a score of 80% or more.',
  fitness: 'Fitness challenges approved by a parent.',
  fullday: 'Days with a quiz and an approved fitness challenge.',
};

const BOOST_TEXT: Record<BoostKind, (v: number) => string> = {
  xpAll: (v) => `+${pct(v)} XP from everything.`,
  xpQuiz: (v) => `+${pct(v)} XP from every quiz.`,
  xpMaths: (v) => `+${pct(v)} XP from Maths quizzes.`,
  xpScience: (v) => `+${pct(v)} XP from Science quizzes.`,
  xpLanguage: (v) => `+${pct(v)} XP from English and Arabic quizzes.`,
  xpHighScore: (v) => `+${pct(v)} XP from quizzes with 80% or more.`,
  xpFitness: (v) => `+${pct(v)} XP from approved fitness challenges.`,
  coinsQuiz: (v) => `+${pct(v)} coins from weekly quest questions.`,
  coinsFitness: (v) => `+${pct(v)} coins from weekly fitness targets.`,
  coinsAll: (v) => `+${pct(v)} coins from quests and fitness.`,
  coinsPerfectWeek: (v) => `+${v} coins for every week you finish all weekly quests.`,
  atk: (v) => `+${v} ATK against the monthly boss.`,
  def: (v) => `+${v} DEF against the monthly boss.`,
  dmgChallenge: (v) => `+${pct(v)} damage from fitness challenges against the boss.`,
  dmgAll: (v) => `+${pct(v)} damage from everything against the boss.`,
  heroHp: (v) => `+${v} HP in every boss battle.`,
  chest: (v) => `+${pct(v)} coins from every boss chest.`,
};

const need = (skill: SkillId, level: number) => ({ skill, level });

export const SKILLS: SkillDef[] = [
  // Centre
  { id: 'spark', name: 'Hero Spark', branch: 'core', pos: { ring: 0, angle: 0 }, train: 'active', boost: { kind: 'xpAll', per: 0.01 }, unlockPrice: 100 },
  // Ring 1: one root for each branch
  { id: 'eagle', name: 'Eagle Eye', branch: 'mind', pos: { ring: 1, angle: -90 }, requires: [need('spark', 1)], train: 'mathsci', unlockPrice: 200 },
  { id: 'guard', name: 'Streak Guard', branch: 'spirit', pos: { ring: 1, angle: 30 }, requires: [need('spark', 1)], train: 'fullday', unlockPrice: 240 },
  { id: 'iron', name: 'Iron Muscle', branch: 'body', pos: { ring: 1, angle: 150 }, requires: [need('spark', 1)], train: 'fitness', boost: { kind: 'coinsFitness', per: 0.04 }, unlockPrice: 300 },
  // Ring 2
  { id: 'numbers', name: 'Number Ninja', branch: 'mind', pos: { ring: 2, angle: -120 }, requires: [need('eagle', 2)], train: 'maths', boost: { kind: 'xpMaths', per: 0.04 }, unlockPrice: 400 },
  { id: 'words', name: 'Word Wizard', branch: 'mind', pos: { ring: 2, angle: -60 }, requires: [need('eagle', 2)], train: 'language', boost: { kind: 'xpLanguage', per: 0.04 }, unlockPrice: 400 },
  { id: 'golden', name: 'Golden Touch', branch: 'spirit', pos: { ring: 2, angle: 0 }, requires: [need('guard', 2)], train: 'fullday', boost: { kind: 'coinsAll', per: 0.02 }, unlockPrice: 400 },
  { id: 'treasure', name: 'Treasure Hunter', branch: 'spirit', pos: { ring: 2, angle: 60 }, requires: [need('guard', 2)], train: 'fullday', boost: { kind: 'chest', per: 0.1 }, unlockPrice: 400 },
  { id: 'power', name: 'Power Strike', branch: 'body', pos: { ring: 2, angle: 120 }, requires: [need('iron', 2)], train: 'fitness', boost: { kind: 'atk', per: 1 }, unlockPrice: 400 },
  { id: 'endurance', name: 'Endurance', branch: 'body', pos: { ring: 2, angle: 180 }, requires: [need('iron', 2)], train: 'fitness', boost: { kind: 'xpFitness', per: 0.04 }, unlockPrice: 400 },
  // Ring 3: branch tips, plus three skills where two branches meet
  { id: 'second', name: 'Second Chance', branch: 'mind', pos: { ring: 3, angle: -150 }, requires: [need('numbers', 3), need('endurance', 3)], train: 'language2', unlockPrice: 800 },
  { id: 'lab', name: 'Lab Genius', branch: 'mind', pos: { ring: 3, angle: -115 }, requires: [need('numbers', 3)], train: 'science', boost: { kind: 'xpScience', per: 0.04 }, unlockPrice: 600 },
  { id: 'brain', name: 'Brainpower', branch: 'mind', pos: { ring: 3, angle: -90 }, requires: [need('numbers', 3), need('words', 3)], train: 'highscore', boost: { kind: 'xpQuiz', per: 0.02 }, unlockPrice: 600 },
  { id: 'quizmaster', name: 'Quiz Master', branch: 'mind', pos: { ring: 3, angle: -65 }, requires: [need('words', 3)], train: 'correct', boost: { kind: 'coinsQuiz', per: 0.04 }, unlockPrice: 600 },
  { id: 'zen', name: 'Zen Focus', branch: 'spirit', pos: { ring: 3, angle: -30 }, requires: [need('words', 3), need('golden', 3)], train: 'highscore', boost: { kind: 'xpHighScore', per: 0.04 }, unlockPrice: 800 },
  { id: 'daily', name: 'Daily Hero', branch: 'spirit', pos: { ring: 3, angle: 15 }, requires: [need('golden', 3)], train: 'fullday', boost: { kind: 'coinsPerfectWeek', per: 10 }, unlockPrice: 600 },
  { id: 'phoenix', name: 'Phoenix Heart', branch: 'spirit', pos: { ring: 3, angle: 45 }, requires: [need('treasure', 3)], train: 'fullday', boost: { kind: 'heroHp', per: 10 }, unlockPrice: 600 },
  { id: 'battlecry', name: 'Battle Cry', branch: 'body', pos: { ring: 3, angle: 90 }, requires: [need('treasure', 3), need('power', 3)], train: 'fitness', boost: { kind: 'dmgAll', per: 0.08 }, unlockPrice: 800 },
  { id: 'berserker', name: 'Berserker', branch: 'body', pos: { ring: 3, angle: 125 }, requires: [need('power', 3)], train: 'fitness', boost: { kind: 'dmgChallenge', per: 0.1 }, unlockPrice: 600 },
  { id: 'stoneskin', name: 'Stone Skin', branch: 'body', pos: { ring: 3, angle: 165 }, requires: [need('endurance', 3)], train: 'fitness', boost: { kind: 'def', per: 1 }, unlockPrice: 600 },
];

/** What a skill does at a level (1 to 5). */
export function skillEffect(def: SkillDef, l: number): string {
  if (def.id === 'eagle') return `Remove ${EAGLE_REMOVES[l - 1]} wrong answer${EAGLE_REMOVES[l - 1] > 1 ? 's' : ''}, ${times(EAGLE_USES[l - 1])} per quiz.`;
  if (def.id === 'second') return `Your first ${SECOND_RETRIES[l - 1]} second tr${SECOND_RETRIES[l - 1] > 1 ? 'ies' : 'y'} in each quest stage pay${SECOND_RETRIES[l - 1] > 1 ? '' : 's'} full rewards.`;
  if (def.id === 'guard') return `Your streak survives 1 missed weekend every ${GUARD_WINDOW_WEEKENDS[l - 1]} weekends.`;
  return def.boost ? BOOST_TEXT[def.boost.kind](Math.round(def.boost.per * l * 100) / 100) : '';
}

export const skillById = (id: string) => SKILLS.find((s) => s.id === id);

/** The three branches around the centre. Deeper skills mix branches through `requires`. */
export const SKILL_BRANCHES: { id: Exclude<BranchId, 'core'>; name: string; trains: string }[] = [
  { id: 'mind', name: 'Mind', trains: 'Quizzes' },
  { id: 'body', name: 'Body', trains: 'Fitness' },
  { id: 'spirit', name: 'Spirit', trains: 'Weekend streak' },
];
/** Purchase id for unlocking a skill (level 1) or paying for a level up. */
export const skillItemId = (id: SkillId, level: number) => (level <= 1 ? `skill-${id}` : `skill-${id}@${level}`);

export interface Item {
  id: string;
  kind: ItemKind;
  name: string;
  price: number;
  /** One line shown in the profile. */
  desc: string;
  /** Armor: defense. Weapon: attack. Adds up to the power score. */
  power?: number;
  /** Colours used to draw it on the avatar. */
  color?: string;
  trim?: string;
}

const GEAR: Item[] = [
  { id: 'armor-basic', kind: 'armor', name: 'Training Tunic', price: 0, power: 1, color: '#3A4452', trim: '#9AA6B5',
    desc: 'Every adventurer starts here. DEF 1.' },
  { id: 'armor-leather', kind: 'armor', name: 'Leather Armor', price: 400, power: 3, color: '#7A4A26', trim: '#C98A4B',
    desc: 'Light and flexible. DEF 3.' },
  { id: 'armor-steel', kind: 'armor', name: 'Steel Plate', price: 900, power: 6, color: '#8C99A8', trim: '#EEF2F6',
    desc: 'Built to take a hit. DEF 6.' },
  { id: 'armor-dragon', kind: 'armor', name: 'Dragon Scale', price: 1800, power: 10, color: '#0B3A44', trim: '#2DE2FF',
    desc: 'Glowing blue dragon scales. DEF 10.' },
  { id: 'weapon-wood', kind: 'weapon', name: 'Wooden Sword', price: 0, power: 1, color: '#A0703C', trim: '#6B4423',
    desc: 'Your first training sword. ATK 1.' },
  { id: 'weapon-iron', kind: 'weapon', name: 'Iron Sword', price: 400, power: 3, color: '#C9D3DD', trim: '#6B4423',
    desc: 'Sharp and balanced. ATK 3.' },
  { id: 'weapon-thunder', kind: 'weapon', name: 'Thunder Spear', price: 900, power: 6, color: '#FFB020', trim: '#3A4452',
    desc: 'Strikes as fast as lightning. ATK 6.' },
  { id: 'weapon-dragon', kind: 'weapon', name: 'Dragon Blade', price: 1800, power: 10, color: '#2DE2FF', trim: '#0B3A44',
    desc: 'A blazing blue blade. ATK 10.' },
];

const SKILL_ITEMS: Item[] = SKILLS.flatMap((s) => [
  { id: skillItemId(s.id, 1), kind: 'skill' as const, name: s.name, price: s.unlockPrice, desc: `Unlock ${s.name}` },
  ...LEVEL_UP_PRICES.map((price, i) => ({
    id: skillItemId(s.id, i + 2), kind: 'skill' as const, name: `${s.name} Lv ${i + 2}`, price, desc: `${s.name} level ${i + 2}`,
  })),
]);

export const ITEMS: Item[] = [...SKILL_ITEMS, ...GEAR];
export const GEAR_ITEMS = GEAR;

export const itemById = (id: string) => ITEMS.find((i) => i.id === id);

/** Items everyone has from the start. */
export const STARTER_IDS = ITEMS.filter((i) => i.price === 0).map((i) => i.id);

export const DEFAULT_CHARACTER: Character = {
  look: { skin: 1, hair: 0, hairColor: 0 },
  display: 'full',
  armor: 'armor-basic',
  weapon: 'weapon-wood',
};

export const SKIN_TONES = ['#F2D3B6', '#D9A67E', '#B07A52', '#7A4E32'];
export const HAIR_COLORS = ['#2DE2FF', '#1C1C1C', '#6B4423', '#E8C35A'];
export const HAIR_STYLES = ['Spiky', 'Short', 'Mohawk'];
