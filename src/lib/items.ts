// The item catalog. Keep ids and prices in sync with supabase/migrations/002_profile.sql
// (the SQL rows there are generated from this file).
import type { Character, ItemKind } from './types';

export type SkillId = 'eagle' | 'second' | 'brain' | 'iron' | 'guard';

export type BranchId = 'mind' | 'body' | 'spirit';

export interface SkillDef {
  id: SkillId;
  name: string;
  branch: BranchId;
  /** Skills that must all reach a paid level before this one can be unlocked. */
  requires?: { skill: SkillId; level: number }[];
  /** Where it sits in the tree: row from the top, and horizontal position from 0 (left) to 1 (right). */
  pos: { row: number; x: number };
  /** What the skill does, at a given level (1 to 5). */
  effect(level: number): string;
  /** How Ezy trains it. */
  training: string;
  unlockPrice: number;
}

export const MAX_SKILL_LEVEL = 5;
/** Training points needed to reach each level. Index 0 is level 1. */
export const SKILL_THRESHOLDS = [0, 60, 150, 300, 500];
/** Coins to pay for each level up, after the points are there. Index 0 is level 2. */
export const LEVEL_UP_PRICES = [100, 200, 350, 500];
/** Days without training before a skill starts to get rusty. */
export const RUST_AFTER_DAYS = 3;

export const EAGLE_USES = [1, 2, 1, 2, 3];
export const EAGLE_REMOVES = [1, 1, 2, 2, 2];
export const SECOND_RETRIES = [1, 2, 2, 3, 3];
export const BRAIN_XP_PER_LEVEL = 0.02;
export const IRON_COINS_PER_LEVEL = 0.04;
export const GUARD_WINDOW_DAYS = [14, 12, 10, 8, 7];

const times = (n: number) => (n === 1 ? 'once' : n === 2 ? 'twice' : `${n} times`);

export const SKILLS: SkillDef[] = [
  {
    id: 'eagle', name: 'Eagle Eye', branch: 'mind', pos: { row: 0, x: 1 / 6 }, unlockPrice: 100,
    effect: (l) => `Remove ${EAGLE_REMOVES[l - 1]} wrong answer${EAGLE_REMOVES[l - 1] > 1 ? 's' : ''}, ${times(EAGLE_USES[l - 1])} per quiz.`,
    training: 'Correct answers in Maths and Science quizzes.',
  },
  {
    id: 'second', name: 'Second Chance', branch: 'mind', pos: { row: 1, x: 2 / 6 }, requires: [{ skill: 'eagle', level: 2 }, { skill: 'iron', level: 2 }], unlockPrice: 120,
    effect: (l) => `Try again after a wrong answer, ${times(SECOND_RETRIES[l - 1])} per quiz.`,
    training: 'Correct answers in English quizzes.',
  },
  {
    id: 'brain', name: 'Brainpower', branch: 'mind', pos: { row: 2, x: 4 / 6 }, requires: [{ skill: 'second', level: 2 }, { skill: 'guard', level: 2 }], unlockPrice: 150,
    effect: (l) => `+${Math.round(l * BRAIN_XP_PER_LEVEL * 100)}% XP from every quiz.`,
    training: 'Quizzes with a score of 80% or more.',
  },
  {
    id: 'iron', name: 'Iron Muscle', branch: 'body', pos: { row: 0, x: 3 / 6 }, unlockPrice: 150,
    effect: (l) => `+${Math.round(l * IRON_COINS_PER_LEVEL * 100)}% coins from approved fitness challenges.`,
    training: 'Fitness challenges approved by a parent.',
  },
  {
    id: 'guard', name: 'Streak Guard', branch: 'spirit', pos: { row: 0, x: 5 / 6 }, unlockPrice: 120,
    effect: (l) => `Your streak survives 1 missed day every ${GUARD_WINDOW_DAYS[l - 1]} days.`,
    training: 'Days when you finish 2 quizzes and 1 approved challenge.',
  },
];

export const skillById = (id: string) => SKILLS.find((s) => s.id === id);

/** The three roots of the skill tree. Deeper skills mix branches through `requires`. */
export const SKILL_BRANCHES: { id: BranchId; name: string; trains: string }[] = [
  { id: 'mind', name: 'Mind', trains: 'Quizzes' },
  { id: 'body', name: 'Body', trains: 'Fitness' },
  { id: 'spirit', name: 'Spirit', trains: 'Daily streak' },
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
  { id: 'armor-leather', kind: 'armor', name: 'Leather Armor', price: 200, power: 3, color: '#7A4A26', trim: '#C98A4B',
    desc: 'Light and flexible. DEF 3.' },
  { id: 'armor-steel', kind: 'armor', name: 'Steel Plate', price: 450, power: 6, color: '#8C99A8', trim: '#EEF2F6',
    desc: 'Built to take a hit. DEF 6.' },
  { id: 'armor-dragon', kind: 'armor', name: 'Dragon Scale', price: 900, power: 10, color: '#0B3A44', trim: '#2DE2FF',
    desc: 'Glowing blue dragon scales. DEF 10.' },
  { id: 'weapon-wood', kind: 'weapon', name: 'Wooden Sword', price: 0, power: 1, color: '#A0703C', trim: '#6B4423',
    desc: 'Your first training sword. ATK 1.' },
  { id: 'weapon-iron', kind: 'weapon', name: 'Iron Sword', price: 200, power: 3, color: '#C9D3DD', trim: '#6B4423',
    desc: 'Sharp and balanced. ATK 3.' },
  { id: 'weapon-thunder', kind: 'weapon', name: 'Thunder Spear', price: 450, power: 6, color: '#FFB020', trim: '#3A4452',
    desc: 'Strikes as fast as lightning. ATK 6.' },
  { id: 'weapon-dragon', kind: 'weapon', name: 'Dragon Blade', price: 900, power: 10, color: '#2DE2FF', trim: '#0B3A44',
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
