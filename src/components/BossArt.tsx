// The four weekly bosses: painted art over a glow in the boss's own colour.
import { useId } from 'react';
import { Image, View } from 'react-native';
import Svg, { Circle, Defs, Path, RadialGradient, Stop } from 'react-native-svg';
import type { Boss } from '@/lib/boss';
import { BOSS_ART } from './art';

/** Boss art. Faded with a cross when defeated. */
export function BossArt({ boss, size = 160, defeated }: { boss: Boss; size?: number; defeated?: boolean }) {
  const id = useId().replace(/[^a-zA-Z0-9]/g, '');
  const layer = { position: 'absolute', width: size, height: size } as const;
  return (
    <View style={{ width: size, height: size }} accessibilityLabel={boss.name}>
      <Svg width={size} height={size} viewBox="0 0 100 100" style={layer}>
        <Defs>
          <RadialGradient id={`${id}aura`} cx="0.5" cy="0.5" r="0.5">
            <Stop offset="0" stopColor={boss.color} stopOpacity={0.35} />
            <Stop offset="1" stopColor={boss.color} stopOpacity={0} />
          </RadialGradient>
        </Defs>
        <Circle cx={50} cy={50} r={50} fill={`url(#${id}aura)`} />
      </Svg>
      <Image source={BOSS_ART[boss.id]} style={[layer, { opacity: defeated ? 0.4 : 1 }]} />
      {defeated ? (
        <Svg width={size} height={size} viewBox="0 0 100 100" style={layer}>
          <Path d="M22 20 L78 80 M78 20 L22 80" stroke="#FF8A80" strokeWidth={5} strokeLinecap="round" />
        </Svg>
      ) : null}
    </View>
  );
}
