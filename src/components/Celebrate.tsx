import { useEffect, useState } from 'react';
import { Animated, Easing, Modal, Platform, Pressable, Text, View } from 'react-native';
import Svg, { Polygon } from 'react-native-svg';
import { useApp } from '@/lib/AppContext';
import type { Celebration } from '@/lib/celebrations';
import { BossArt } from './BossArt';
import { BadgeMedal } from './BadgeMedal';
import { Icon } from './Icon';
import { C, F } from '@/lib/theme';

const native = Platform.OS !== 'web';
const RAYS = Array.from({ length: 12 }, (_, i) => i * 30);
const BITS = Array.from({ length: 18 }, (_, i) => ({
  angle: (i / 18) * Math.PI * 2 + (i % 3) * 0.2,
  dist: 120 + (i % 4) * 28,
  color: [C.amber, C.cyan, C.fire, '#8B5CF6'][i % 4],
  size: 6 + (i % 3) * 3,
}));

/** Full-screen moment for a level up, a boss chest or a new badge. Tap anywhere to continue. */
export function Celebrate() {
  const { celebration, dismissCelebration } = useApp();
  if (!celebration) return null;
  return <Moment key={JSON.stringify(celebration)} c={celebration} onDone={dismissCelebration} />;
}

function Moment({ c, onDone }: { c: Celebration; onDone: () => void }) {
  const [pop] = useState(() => new Animated.Value(0));
  const [spin] = useState(() => new Animated.Value(0));
  const [burst] = useState(() => new Animated.Value(0));
  useEffect(() => {
    Animated.parallel([
      Animated.spring(pop, { toValue: 1, friction: 5, tension: 90, useNativeDriver: native }),
      Animated.timing(burst, { toValue: 1, duration: 1100, easing: Easing.out(Easing.cubic), useNativeDriver: native }),
    ]).start();
    const loop = Animated.loop(Animated.timing(spin, { toValue: 1, duration: 9000, easing: Easing.linear, useNativeDriver: native }));
    loop.start();
    return () => loop.stop();
  }, [pop, spin, burst]);

  const color = c.kind === 'level' ? C.cyan : c.kind === 'chest' ? C.amber : c.color;
  const label = c.kind === 'level' ? 'LEVEL UP!' : c.kind === 'chest' ? 'CHEST OPENED!' : 'BADGE EARNED!';
  const rotate = spin.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '360deg'] });

  return (
    <Modal transparent animationType="fade" visible onRequestClose={onDone}>
      <Pressable accessibilityRole="button" accessibilityLabel="Continue" onPress={onDone}
        style={{ flex: 1, backgroundColor: 'rgba(5,7,10,0.92)', alignItems: 'center', justifyContent: 'center', padding: 24 }}>
        <Animated.View style={{ position: 'absolute', width: 520, height: 520, opacity: 0.35, transform: [{ rotate }] }}>
          <Svg width={520} height={520} viewBox="-260 -260 520 520">
            {RAYS.map((a) => (
              <Polygon key={a} points="0,0 -26,-260 26,-260" fill={color} opacity={0.35} transform={`rotate(${a})`} />
            ))}
          </Svg>
        </Animated.View>
        {BITS.map((b, i) => (
          <Animated.View key={i} style={{
            position: 'absolute', width: b.size, height: b.size, borderRadius: 2, backgroundColor: b.color,
            opacity: burst.interpolate({ inputRange: [0, 0.2, 1], outputRange: [0, 1, 0] }),
            transform: [
              { translateX: burst.interpolate({ inputRange: [0, 1], outputRange: [0, Math.cos(b.angle) * b.dist] }) },
              { translateY: burst.interpolate({ inputRange: [0, 1], outputRange: [0, Math.sin(b.angle) * b.dist] }) },
              { rotate: burst.interpolate({ inputRange: [0, 1], outputRange: ['0deg', `${180 + i * 20}deg`] }) },
            ],
          }} />
        ))}
        <Animated.View style={{ alignItems: 'center', gap: 10, transform: [{ scale: pop }] }}>
          <Text style={{ fontFamily: F.head, fontSize: 34, letterSpacing: 2, color }}>{label}</Text>
          {c.kind === 'level' ? (
            <>
              <View style={{ width: 132, height: 132, borderRadius: 66, borderWidth: 4, borderColor: color, alignItems: 'center', justifyContent: 'center', backgroundColor: C.card }}>
                <Text style={{ fontFamily: F.body, fontSize: 14, color: C.muted, letterSpacing: 2 }}>LEVEL</Text>
                <Text style={{ fontFamily: F.head, fontSize: 56, color: C.text, lineHeight: 62 }}>{c.level}</Text>
              </View>
              <Text style={{ fontFamily: F.headMd, fontSize: 20, color: C.text }}>{c.title.toUpperCase()}</Text>
            </>
          ) : c.kind === 'chest' ? (
            <>
              <BossArt boss={c.boss} size={150} />
              <Text style={{ fontFamily: F.headMd, fontSize: 18, color: C.text }}>{c.boss.name} defeated</Text>
              <View style={{ flexDirection: 'row', gap: 18 }}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                  <Icon name="coin" color={C.amber} />
                  <Text style={{ fontFamily: F.head, fontSize: 24, color: C.amber }}>+{c.coins}</Text>
                </View>
                <Text style={{ fontFamily: F.head, fontSize: 24, color: C.cyan }}>+{c.xp} XP</Text>
              </View>
            </>
          ) : (
            <>
              <BadgeMedal id={c.id} color={c.color} size={130} />
              <Text style={{ fontFamily: F.headMd, fontSize: 22, color: C.text }}>{c.name}</Text>
              <Text style={{ fontFamily: F.body, fontSize: 14, color: C.muted, textAlign: 'center' }}>{c.how}</Text>
            </>
          )}
          <Text style={{ fontFamily: F.body, fontSize: 13, color: C.muted, marginTop: 12 }}>Tap to continue</Text>
        </Animated.View>
      </Pressable>
    </Modal>
  );
}
