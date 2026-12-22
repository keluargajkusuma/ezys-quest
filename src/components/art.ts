// The painted art (assets/art), one entry for each item, boss and skill id.
// Metro needs a literal path in every require, so the lists are written out.
import type { ImageSourcePropType } from 'react-native';
import type { SkillId } from '@/lib/items';

type Art = ImageSourcePropType;

interface ArmorArt {
  /** Ezy, full body, 1024 x 1536. */
  body: Art;
  /** The right fist cut out of `body`, drawn over the weapon so Ezy grips it. */
  hand: Art;
  face: Art;
  /** Close-up of the armor for the gear list. */
  icon: Art;
}

export const ARMOR_ART: Record<string, ArmorArt> = {
  'armor-basic': {
    body: require('../../assets/art/hero-basic.webp'),
    hand: require('../../assets/art/hand-basic.webp'),
    face: require('../../assets/art/face-basic.webp'),
    icon: require('../../assets/art/armor-basic.webp'),
  },
  'armor-leather': {
    body: require('../../assets/art/hero-leather.webp'),
    hand: require('../../assets/art/hand-leather.webp'),
    face: require('../../assets/art/face-leather.webp'),
    icon: require('../../assets/art/armor-leather.webp'),
  },
  'armor-steel': {
    body: require('../../assets/art/hero-steel.webp'),
    hand: require('../../assets/art/hand-steel.webp'),
    face: require('../../assets/art/face-steel.webp'),
    icon: require('../../assets/art/armor-steel.webp'),
  },
  'armor-dragon': {
    body: require('../../assets/art/hero-dragon.webp'),
    hand: require('../../assets/art/hand-dragon.webp'),
    face: require('../../assets/art/face-dragon.webp'),
    icon: require('../../assets/art/armor-dragon.webp'),
  },
};

interface WeaponArt {
  image: Art;
  /** Side of the square image on Ezy, in the pixels of the 1024 x 1536 body art. */
  size: number;
  /** Middle of the grip, as a fraction of the image. */
  grip: { x: number; y: number };
}

export const WEAPON_ART: Record<string, WeaponArt> = {
  'weapon-wood': { image: require('../../assets/art/weapon-wood.webp'), size: 690, grip: { x: 0.231, y: 0.778 } },
  'weapon-iron': { image: require('../../assets/art/weapon-iron.webp'), size: 727, grip: { x: 0.231, y: 0.785 } },
  'weapon-thunder': { image: require('../../assets/art/weapon-thunder.webp'), size: 900, grip: { x: 0.275, y: 0.754 } },
  'weapon-dragon': { image: require('../../assets/art/weapon-dragon.webp'), size: 777, grip: { x: 0.247, y: 0.754 } },
};

export const BOSS_ART: Record<string, Art> = {
  golem: require('../../assets/art/boss-golem.webp'),
  hydra: require('../../assets/art/boss-hydra.webp'),
  wyvern: require('../../assets/art/boss-wyvern.webp'),
  titan: require('../../assets/art/boss-titan.webp'),
};

export const SKILL_ART: Record<SkillId, Art> = {
  spark: require('../../assets/art/skill-spark.webp'),
  eagle: require('../../assets/art/skill-eagle.webp'),
  guard: require('../../assets/art/skill-guard.webp'),
  iron: require('../../assets/art/skill-iron.webp'),
  numbers: require('../../assets/art/skill-numbers.webp'),
  words: require('../../assets/art/skill-words.webp'),
  golden: require('../../assets/art/skill-golden.webp'),
  treasure: require('../../assets/art/skill-treasure.webp'),
  power: require('../../assets/art/skill-power.webp'),
  endurance: require('../../assets/art/skill-endurance.webp'),
  second: require('../../assets/art/skill-second.webp'),
  lab: require('../../assets/art/skill-lab.webp'),
  brain: require('../../assets/art/skill-brain.webp'),
  quizmaster: require('../../assets/art/skill-quizmaster.webp'),
  zen: require('../../assets/art/skill-zen.webp'),
  daily: require('../../assets/art/skill-daily.webp'),
  phoenix: require('../../assets/art/skill-phoenix.webp'),
  battlecry: require('../../assets/art/skill-battlecry.webp'),
  berserker: require('../../assets/art/skill-berserker.webp'),
  stoneskin: require('../../assets/art/skill-stoneskin.webp'),
};
