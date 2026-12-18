// The four weekly bosses, hand-drawn as vector art in the same style as the hero.
import { useId } from 'react';
import Svg, { Circle, Defs, Ellipse, G, LinearGradient, Path, RadialGradient, Stop } from 'react-native-svg';
import type { Boss } from '@/lib/boss';

const INK = '#0A0C10';

function Golem({ c, id }: { c: string; id: string }) {
  return (
    <G>
      <Defs>
        <LinearGradient id={`${id}rock`} x1="0" y1="0" x2="1" y2="1">
          <Stop offset="0" stopColor="#5B6573" />
          <Stop offset="1" stopColor="#262C35" />
        </LinearGradient>
      </Defs>
      {/* legs */}
      <Path d="M52 150 L58 118 L76 118 L74 152 Z M108 152 L106 118 L124 118 L130 150 Z" fill={`url(#${id}rock)`} stroke={INK} strokeWidth={2} />
      {/* arms */}
      <Path d="M30 70 L48 58 L56 100 L46 132 L24 128 L20 98 Z" fill={`url(#${id}rock)`} stroke={INK} strokeWidth={2} />
      <Path d="M150 70 L132 58 L124 100 L134 132 L156 128 L160 98 Z" fill={`url(#${id}rock)`} stroke={INK} strokeWidth={2} />
      {/* body */}
      <Path d="M48 56 L72 40 L108 40 L132 56 L128 106 L110 124 L70 124 L52 106 Z" fill={`url(#${id}rock)`} stroke={INK} strokeWidth={2} />
      {/* head */}
      <Path d="M72 40 L74 20 L90 12 L106 20 L108 40 Z" fill="#4A5361" stroke={INK} strokeWidth={2} />
      {/* glowing cracks and core */}
      <Path d="M90 56 L84 72 L94 80 L86 100 M64 64 L72 78 M116 64 L108 84 L114 96 M36 92 L44 100 M144 92 L136 104" stroke={c} strokeWidth={2.4} fill="none" />
      <Circle cx={90} cy={86} r={9} fill={c} opacity={0.9} />
      <Circle cx={90} cy={86} r={16} fill={c} opacity={0.2} />
      <Path d="M80 26 L88 28 L80 31 Z M100 26 L92 28 L100 31 Z" fill={c} />
    </G>
  );
}

function Hydra({ c, id }: { c: string; id: string }) {
  const heads: [number, number, number][] = [[40, 44, -18], [90, 22, 0], [140, 44, 18]];
  return (
    <G>
      <Defs>
        <LinearGradient id={`${id}scale`} x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor="#5B3E99" />
          <Stop offset="1" stopColor="#24183F" />
        </LinearGradient>
      </Defs>
      <Path d="M36 156 Q40 112 90 104 Q140 112 144 156 Z" fill={`url(#${id}scale)`} stroke={INK} strokeWidth={2} />
      {[118, 130, 142].map((y) => (
        <Path key={y} d={`M56 ${y} q8 6 16 0 q8 6 16 0 q8 6 16 0 q8 6 16 0 q8 6 16 0`} stroke="#7A5CC2" strokeWidth={1.4} fill="none" />
      ))}
      {heads.map(([x, y, r]) => (
        <G key={x}>
          <Path d={`M90 112 Q${(x + 90) / 2} ${y + 60} ${x} ${y + 16}`} stroke={INK} strokeWidth={17} fill="none" />
          <Path d={`M90 112 Q${(x + 90) / 2} ${y + 60} ${x} ${y + 16}`} stroke="#4B3283" strokeWidth={13} fill="none" />
          <G transform={`rotate(${r} ${x} ${y})`}>
            <Path d={`M${x - 15} ${y + 6} Q${x - 14} ${y - 12} ${x} ${y - 14} Q${x + 14} ${y - 12} ${x + 15} ${y + 6} L${x + 8} ${y + 22} L${x - 8} ${y + 22} Z`} fill="#5B3E99" stroke={INK} strokeWidth={2} />
            <Path d={`M${x - 10} ${y - 10} L${x - 16} ${y - 24} L${x - 4} ${y - 13} M${x + 10} ${y - 10} L${x + 16} ${y - 24} L${x + 4} ${y - 13}`} fill="#2A1C47" stroke={INK} strokeWidth={1.5} />
            <Path d={`M${x - 9} ${y} L${x - 3} ${y + 2} L${x - 9} ${y + 3} Z M${x + 9} ${y} L${x + 3} ${y + 2} L${x + 9} ${y + 3} Z`} fill={c} />
            <Path d={`M${x - 6} ${y + 16} L${x - 3} ${y + 20} L${x} ${y + 16} L${x + 3} ${y + 20} L${x + 6} ${y + 16}`} stroke="#EEE" strokeWidth={1.2} fill="none" />
          </G>
        </G>
      ))}
    </G>
  );
}

function Wyvern({ c, id }: { c: string; id: string }) {
  return (
    <G>
      <Defs>
        <LinearGradient id={`${id}wing`} x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor="#3A2A0A" />
          <Stop offset="1" stopColor="#7A5410" />
        </LinearGradient>
        <LinearGradient id={`${id}hide`} x1="0" y1="0" x2="1" y2="0">
          <Stop offset="0" stopColor="#8A6A2A" />
          <Stop offset="1" stopColor="#4A3812" />
        </LinearGradient>
      </Defs>
      {/* wings */}
      <Path d="M80 70 L18 24 L26 60 L10 66 L26 86 L14 98 L44 104 L80 96 Z" fill={`url(#${id}wing)`} stroke={INK} strokeWidth={2} />
      <Path d="M100 70 L162 24 L154 60 L170 66 L154 86 L166 98 L136 104 L100 96 Z" fill={`url(#${id}wing)`} stroke={INK} strokeWidth={2} />
      <Path d="M80 72 L26 60 M80 82 L26 86 M80 90 L44 104 M100 72 L154 60 M100 82 L154 86 M100 90 L136 104" stroke={c} strokeWidth={1.2} opacity={0.6} />
      {/* tail */}
      <Path d="M96 140 Q136 156 150 132 L158 138 L152 124 L144 128 Q130 144 100 128 Z" fill={`url(#${id}hide)`} stroke={INK} strokeWidth={2} />
      {/* body and neck */}
      <Path d="M70 150 Q64 110 80 86 L84 62 L96 62 L100 86 Q116 110 110 150 Z" fill={`url(#${id}hide)`} stroke={INK} strokeWidth={2} />
      <Path d="M80 100 Q90 96 100 100 M78 114 Q90 110 102 114 M78 128 Q90 124 102 128" stroke="#C9A050" strokeWidth={2} fill="none" />
      {/* head */}
      <Path d="M76 60 L90 34 L104 60 L98 70 L82 70 Z" fill="#6B5018" stroke={INK} strokeWidth={2} />
      <Path d="M80 46 L70 28 L84 40 M100 46 L110 28 L96 40" fill="#3A2A0A" stroke={INK} strokeWidth={1.5} />
      <Path d="M82 54 L87 56 L82 58 Z M98 54 L93 56 L98 58 Z" fill={c} />
      {/* lightning */}
      <Path d="M126 8 L116 30 L124 30 L114 52 L134 24 L126 24 L134 8 Z" fill={c} stroke="#8A5A00" strokeWidth={1} />
      <Path d="M44 14 L38 28 L43 28 L37 42 L50 24 L45 24 L50 14 Z" fill={c} opacity={0.8} />
    </G>
  );
}

function Titan({ c, id }: { c: string; id: string }) {
  return (
    <G>
      <Defs>
        <LinearGradient id={`${id}plate`} x1="0" y1="0" x2="1" y2="0">
          <Stop offset="0" stopColor="#3A2230" />
          <Stop offset="0.5" stopColor="#1E141C" />
          <Stop offset="1" stopColor="#0E0A0E" />
        </LinearGradient>
        <RadialGradient id={`${id}core`} cx="0.5" cy="0.5" r="0.5">
          <Stop offset="0" stopColor="#FFFFFF" />
          <Stop offset="0.35" stopColor={c} />
          <Stop offset="1" stopColor={c} stopOpacity={0} />
        </RadialGradient>
      </Defs>
      {/* horns */}
      <Path d="M58 56 L34 8 L50 14 L70 48 Z M122 56 L146 8 L130 14 L110 48 Z" fill="#2A1A24" stroke={INK} strokeWidth={2} />
      {/* shoulders and body */}
      <Path d="M24 76 Q40 54 70 56 L110 56 Q140 54 156 76 L146 104 L128 98 L124 150 L56 150 L52 98 L34 104 Z" fill={`url(#${id}plate)`} stroke={INK} strokeWidth={2} />
      <Path d="M24 76 Q40 54 70 56 L66 80 Q44 80 34 104 Z M156 76 Q140 54 110 56 L114 80 Q136 80 146 104 Z" fill="#4A2C3E" stroke={INK} strokeWidth={2} />
      {/* helmet */}
      <Path d="M66 60 L70 30 L90 22 L110 30 L114 60 L90 70 Z" fill="#2A1A24" stroke={INK} strokeWidth={2} />
      <Path d="M74 42 L86 46 L74 48 Z M106 42 L94 46 L106 48 Z" fill={c} />
      {/* glowing core */}
      <Circle cx={90} cy={104} r={26} fill={`url(#${id}core)`} />
      <Circle cx={90} cy={104} r={11} fill={INK} stroke={c} strokeWidth={3} />
      <Circle cx={90} cy={104} r={4.5} fill={c} />
      <Path d="M66 132 L114 132 M70 142 L110 142" stroke={c} strokeWidth={1.5} opacity={0.6} />
    </G>
  );
}

/** Boss art. Faded with a cross when defeated. */
export function BossArt({ boss, size = 160, defeated }: { boss: Boss; size?: number; defeated?: boolean }) {
  const id = useId().replace(/[^a-zA-Z0-9]/g, '');
  const c = boss.color;
  return (
    <Svg width={size} height={size} viewBox="0 0 180 170" accessibilityLabel={boss.name} opacity={defeated ? 0.45 : 1}>
      <Defs>
        <RadialGradient id={`${id}aura`} cx="0.5" cy="0.55" r="0.5">
          <Stop offset="0" stopColor={c} stopOpacity={0.35} />
          <Stop offset="1" stopColor={c} stopOpacity={0} />
        </RadialGradient>
      </Defs>
      <Circle cx={90} cy={90} r={84} fill={`url(#${id}aura)`} />
      <Ellipse cx={90} cy={156} rx={52} ry={7} fill="#000000" opacity={0.45} />
      {boss.id === 'golem' && <Golem c={c} id={id} />}
      {boss.id === 'hydra' && <Hydra c={c} id={id} />}
      {boss.id === 'wyvern' && <Wyvern c={c} id={id} />}
      {boss.id === 'titan' && <Titan c={c} id={id} />}
      {defeated ? <Path d="M40 30 L140 140 M140 30 L40 140" stroke="#FF8A80" strokeWidth={7} strokeLinecap="round" /> : null}
    </Svg>
  );
}
