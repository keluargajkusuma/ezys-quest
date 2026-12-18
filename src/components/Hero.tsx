import Svg, { Circle, Ellipse, G, Line, Polygon, Rect } from 'react-native-svg';
import { HAIR_COLORS, itemById, SKIN_TONES } from '@/lib/items';
import type { Character } from '@/lib/types';

const INK = '#0A0C10';

function Head({ c }: { c: Character }) {
  const skin = SKIN_TONES[c.look.skin] ?? SKIN_TONES[0];
  const hair = HAIR_COLORS[c.look.hairColor] ?? HAIR_COLORS[0];
  return (
    <G>
      <Rect x={54} y={56} width={12} height={12} fill={skin} />
      <Polygon points="44,28 76,28 76,46 68,60 52,60 44,46" fill={skin} />
      {c.look.hair === 0 && <Polygon points="42,32 46,12 53,18 60,5 67,16 74,10 78,32 72,26 48,26" fill={hair} />}
      {c.look.hair === 1 && <Polygon points="43,34 44,18 52,11 68,11 76,18 77,34 72,27 48,27" fill={hair} />}
      {c.look.hair === 2 && (
        <G>
          <Polygon points="54,28 56,3 64,3 66,28" fill={hair} />
          <Rect x={44} y={26} width={32} height={3} fill={hair} />
        </G>
      )}
      <Line x1={49} y1={40} x2={56} y2={40} stroke={INK} strokeWidth={2.6} />
      <Line x1={64} y1={40} x2={71} y2={40} stroke={INK} strokeWidth={2.6} />
      <Line x1={56} y1={51} x2={64} y2={51} stroke={INK} strokeWidth={1.8} />
    </G>
  );
}

function Weapon({ id }: { id: string }) {
  const w = itemById(id);
  if (!w) return null;
  if (id === 'weapon-thunder') {
    return (
      <G>
        <Rect x={89} y={44} width={3} height={130} fill={w.trim} />
        <Polygon points="90.5,14 98,36 93,36 97,52 84,30 89,30 86,14" fill={w.color} />
      </G>
    );
  }
  const wide = id === 'weapon-dragon';
  return (
    <G>
      {wide && <Polygon points="84,112 97,112 95,40 90.5,30 86,40" fill={w.color} opacity={0.25} />}
      <Polygon points={wide ? '86,112 95,112 94,46 90.5,36 87,46' : '88,112 93,112 92,52 90.5,46 89,52'} fill={w.color} />
      <Rect x={82} y={111} width={17} height={4} fill={w.trim} />
      <Rect x={88.5} y={115} width={4} height={13} fill={w.trim} />
    </G>
  );
}

function Body({ c }: { c: Character }) {
  const skin = SKIN_TONES[c.look.skin] ?? SKIN_TONES[0];
  const a = itemById(c.armor) ?? itemById('armor-basic')!;
  const heavy = c.armor === 'armor-steel' || c.armor === 'armor-dragon';
  return (
    <G>
      <Rect x={45} y={118} width={13} height={52} fill="#1C2230" />
      <Rect x={62} y={118} width={13} height={52} fill="#1C2230" />
      <Rect x={42} y={166} width={17} height={14} fill={a.trim} />
      <Rect x={61} y={166} width={17} height={14} fill={a.trim} />
      <Polygon points="34,74 41,72 35,118 26,116" fill={a.color} />
      <Polygon points="79,72 86,74 94,116 85,118" fill={a.color} />
      <Circle cx={30} cy={120} r={5} fill={skin} />
      <Circle cx={90} cy={121} r={5} fill={skin} />
      <Polygon points="40,66 80,66 86,78 82,120 38,120 34,78" fill={a.color} />
      <Polygon points="52,66 68,66 60,80" fill={a.trim} opacity={0.8} />
      <Rect x={38} y={110} width={44} height={6} fill={a.trim} />
      {c.armor === 'armor-dragon' && (
        <G opacity={0.7}>
          {[0, 1, 2].map((r) => [0, 1, 2, 3].map((k) => (
            <Ellipse key={`${r}-${k}`} cx={46 + k * 9 + (r % 2) * 4} cy={86 + r * 8} rx={4} ry={3} fill="none" stroke={a.trim} strokeWidth={1} />
          )))}
        </G>
      )}
      {heavy && (
        <G>
          <Ellipse cx={37} cy={72} rx={9} ry={6} fill={a.trim} />
          <Ellipse cx={83} cy={72} rx={9} ry={6} fill={a.trim} />
        </G>
      )}
      {c.armor === 'armor-leather' && <Line x1={40} y1={70} x2={80} y2={108} stroke={a.trim} strokeWidth={3} />}
    </G>
  );
}

/** Ezy's character. `display` from the character decides face or full body unless `mode` overrides it. */
export function Hero({ c, size = 56, mode }: { c: Character; size?: number; mode?: 'portrait' | 'full' }) {
  const m = mode ?? c.display;
  if (m === 'portrait') {
    return (
      <Svg width={size} height={size} viewBox="34 2 52 66" accessibilityLabel="Avatar Ezy">
        <Head c={c} />
      </Svg>
    );
  }
  return (
    <Svg width={(size * 120) / 190} height={size} viewBox="0 0 120 190" accessibilityLabel="Avatar Ezy dengan perlengkapan">
      <Ellipse cx={60} cy={182} rx={36} ry={5} fill="#000000" opacity={0.35} />
      <Body c={c} />
      <Weapon id={c.weapon} />
      <Head c={c} />
    </Svg>
  );
}
