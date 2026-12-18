// The item catalog. Keep ids and prices in sync with supabase/migrations/002_profile.sql.
import type { Character, ItemKind } from './types';

export type SkillEffect = 'fiftyFifty' | 'secondChance' | 'xpBoost' | 'fitnessCoins' | 'streakShield';

export interface Item {
  id: string;
  kind: ItemKind;
  name: string;
  price: number;
  /** One line shown in the shop. */
  desc: string;
  /** Armor: defense. Weapon: attack. Adds up to the power score. */
  power?: number;
  effect?: SkillEffect;
  /** Colours used to draw it on the avatar. */
  color?: string;
  trim?: string;
}

export const ITEMS: Item[] = [
  // Skills: each gives Ezy an ability in quizzes or fitness challenges.
  { id: 'skill-fifty', kind: 'skill', name: 'Mata Elang', price: 150, effect: 'fiftyFifty',
    desc: 'Sekali per kuis: hapus dua jawaban yang salah.' },
  { id: 'skill-second', kind: 'skill', name: 'Kesempatan Kedua', price: 200, effect: 'secondChance',
    desc: 'Sekali per kuis: kalau jawaban pertama salah, boleh coba lagi.' },
  { id: 'skill-xp', kind: 'skill', name: 'Otak Juara', price: 300, effect: 'xpBoost',
    desc: '+10% XP dari setiap kuis setelah skill ini dibeli.' },
  { id: 'skill-fit', kind: 'skill', name: 'Otot Baja', price: 300, effect: 'fitnessCoins',
    desc: '+20% koin dari tantangan fisik yang disetujui.' },
  { id: 'skill-shield', kind: 'skill', name: 'Perisai Streak', price: 250, effect: 'streakShield',
    desc: 'Streak tidak putus kalau bolos satu hari dalam seminggu.' },

  // Armor
  { id: 'armor-basic', kind: 'armor', name: 'Baju Latihan', price: 0, power: 1, color: '#3A4452', trim: '#9AA6B5',
    desc: 'Perlengkapan awal setiap petualang.' },
  { id: 'armor-leather', kind: 'armor', name: 'Zirah Kulit', price: 200, power: 3, color: '#7A4A26', trim: '#C98A4B',
    desc: 'Ringan dan lentur. DEF 3.' },
  { id: 'armor-steel', kind: 'armor', name: 'Zirah Baja', price: 450, power: 6, color: '#8C99A8', trim: '#EEF2F6',
    desc: 'Tahan banting. DEF 6.' },
  { id: 'armor-dragon', kind: 'armor', name: 'Zirah Naga', price: 900, power: 10, color: '#0B3A44', trim: '#2DE2FF',
    desc: 'Sisik naga biru yang bercahaya. DEF 10.' },

  // Weapons
  { id: 'weapon-wood', kind: 'weapon', name: 'Pedang Kayu', price: 0, power: 1, color: '#A0703C', trim: '#6B4423',
    desc: 'Pedang latihan pertama.' },
  { id: 'weapon-iron', kind: 'weapon', name: 'Pedang Besi', price: 200, power: 3, color: '#C9D3DD', trim: '#6B4423',
    desc: 'Tajam dan seimbang. ATK 3.' },
  { id: 'weapon-thunder', kind: 'weapon', name: 'Tombak Petir', price: 450, power: 6, color: '#FFB020', trim: '#3A4452',
    desc: 'Menyambar secepat kilat. ATK 6.' },
  { id: 'weapon-dragon', kind: 'weapon', name: 'Pedang Naga', price: 900, power: 10, color: '#2DE2FF', trim: '#0B3A44',
    desc: 'Bilah biru yang menyala. ATK 10.' },
];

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
export const HAIR_STYLES = ['Spiky', 'Pendek', 'Mohawk'];
