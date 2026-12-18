import Svg, { Circle, G, Path, Polygon, Rect } from 'react-native-svg';
import type { Boss } from '@/lib/boss';

const INK = '#0A0C10';

/** Placeholder boss art until the generated illustrations are in. One silhouette per boss. */
export function BossArt({ boss, size = 160, defeated }: { boss: Boss; size?: number; defeated?: boolean }) {
  const c = defeated ? '#3A4452' : boss.color;
  const body = '#1B222C';
  return (
    <Svg width={size} height={size} viewBox="0 0 160 160" accessibilityLabel={boss.name}>
      <Circle cx={80} cy={84} r={70} fill={c} opacity={0.12} />
      {boss.id === 'golem' && (
        <G>
          <Polygon points="40,150 50,70 80,52 110,70 120,150" fill={body} stroke={c} strokeWidth={3} />
          <Rect x={18} y={78} width={26} height={54} fill={body} stroke={c} strokeWidth={3} />
          <Rect x={116} y={78} width={26} height={54} fill={body} stroke={c} strokeWidth={3} />
          <Polygon points="58,58 80,26 102,58" fill={body} stroke={c} strokeWidth={3} />
          <Path d="M60 98h40M66 112h28M54 84l12 8M106 84l-12 8" stroke={c} strokeWidth={2} />
          <Rect x={66} y={42} width={8} height={6} fill={c} />
          <Rect x={86} y={42} width={8} height={6} fill={c} />
        </G>
      )}
      {boss.id === 'hydra' && (
        <G>
          <Path d="M40 150 C40 110 60 96 80 96 C100 96 120 110 120 150 Z" fill={body} stroke={c} strokeWidth={3} />
          {[[44, 30], [80, 14], [116, 30]].map(([x, y]) => (
            <G key={x}>
              <Path d={`M80 100 Q${(x + 80) / 2} ${y + 50} ${x} ${y + 18}`} stroke={c} strokeWidth={12} fill="none" />
              <Polygon points={`${x - 14},${y + 22} ${x},${y} ${x + 14},${y + 22} ${x},${y + 30}`} fill={body} stroke={c} strokeWidth={3} />
              <Rect x={x - 6} y={y + 14} width={4} height={4} fill={c} />
              <Rect x={x + 2} y={y + 14} width={4} height={4} fill={c} />
            </G>
          ))}
        </G>
      )}
      {boss.id === 'wyvern' && (
        <G>
          <Polygon points="80,60 8,30 36,96 80,100" fill={body} stroke={c} strokeWidth={3} />
          <Polygon points="80,60 152,30 124,96 80,100" fill={body} stroke={c} strokeWidth={3} />
          <Path d="M66 150 L70 80 L80 56 L90 80 L94 150 Z" fill={body} stroke={c} strokeWidth={3} />
          <Polygon points="70,60 80,36 90,60 80,70" fill={body} stroke={c} strokeWidth={3} />
          <Path d="M36 50 L60 90 M124 50 L100 90 M100 20 L88 44 L96 44 L84 66" stroke={c} strokeWidth={2} fill="none" />
          <Rect x={74} y={50} width={4} height={4} fill={c} />
          <Rect x={82} y={50} width={4} height={4} fill={c} />
        </G>
      )}
      {boss.id === 'titan' && (
        <G>
          <Polygon points="30,150 44,64 80,44 116,64 130,150" fill={body} stroke={c} strokeWidth={3} />
          <Circle cx={80} cy={96} r={18} fill={INK} stroke={c} strokeWidth={3} />
          <Circle cx={80} cy={96} r={7} fill={c} />
          <Polygon points="44,64 30,18 60,52" fill={body} stroke={c} strokeWidth={3} />
          <Polygon points="116,64 130,18 100,52" fill={body} stroke={c} strokeWidth={3} />
          <Rect x={64} y={56} width={10} height={5} fill={c} />
          <Rect x={86} y={56} width={10} height={5} fill={c} />
          <Path d="M50 128h60M58 140h44" stroke={c} strokeWidth={2} />
        </G>
      )}
      {defeated ? <Path d="M40 40 L120 140 M120 40 L40 140" stroke="#FF8A80" strokeWidth={6} opacity={0.8} /> : null}
    </Svg>
  );
}
