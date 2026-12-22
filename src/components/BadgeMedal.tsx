import Svg, { Circle, Path, Polygon } from 'react-native-svg';

/** A round medal for a badge. Locked badges are grey with a lock. */
export function BadgeMedal({ id, color, size = 56, locked }: { id: string; color: string; size?: number; locked?: boolean }) {
  const c = locked ? '#3A4452' : color;
  const glyph = locked ? 'lock' : GLYPH[id] ?? 'star';
  return (
    <Svg width={size} height={size} viewBox="0 0 64 64">
      <Polygon points="20,44 14,62 24,57 30,63 32,46" fill={locked ? '#252D38' : '#8C2F39'} />
      <Polygon points="44,44 50,62 40,57 34,63 32,46" fill={locked ? '#252D38' : '#8C2F39'} />
      <Circle cx={32} cy={28} r={24} fill="#0A0C10" stroke={c} strokeWidth={4} />
      <Circle cx={32} cy={28} r={18} fill={c} opacity={locked ? 0.25 : 0.18} />
      <Path d={PATHS[glyph]} fill="none" stroke={locked ? '#9AA6B5' : c} strokeWidth={3} strokeLinecap="round" strokeLinejoin="round" />
    </Svg>
  );
}

const GLYPH: Record<string, keyof typeof PATHS> = {
  first: 'flag', perfect: 'star', sharp: 'bolt', scholar: 'book', polyglot: 'chat', allround: 'grid',
  iron: 'dumbbell', quests: 'check', slayer: 'sword', legend: 'crown', armed: 'shield',
};

const PATHS = {
  star: 'M32 15l4 9 10 1-7.5 6.5 2.5 9.5-9-5-9 5 2.5-9.5L18 25l10-1z',
  flag: 'M25 40V16M25 17h15l-3 6 3 6H25',
  bolt: 'M35 14l-11 16h8l-3 14 11-17h-8z',
  book: 'M20 19h10a3 3 0 013 3v18a3 3 0 00-3-3H20zM44 19H34a3 3 0 00-3 3v18a3 3 0 013-3h10z',
  chat: 'M18 20h20v13H27l-6 5v-5h-3zM40 25h6v12h-3v4l-5-4h-7',
  grid: 'M20 17h10v10H20zM34 17h10v10H34zM20 31h10v10H20zM34 31h10v10H34z',
  dumbbell: 'M22 21v14M42 21v14M18 24v8M46 24v8M22 28h20',
  check: 'M20 29l8 8 16-17',
  sword: 'M42 15l-17 17M23 30l4 4M20 37l5-5M38 14h5v5',
  crown: 'M18 38l-2-17 9 8 7-12 7 12 9-8-2 17z',
  shield: 'M32 15l12 5v8c0 8-5 13-12 16-7-3-12-8-12-16v-8z',
  lock: 'M24 27v-4a8 8 0 0116 0v4M21 27h22v14H21z',
};
