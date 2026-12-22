// Ezy's hero, built from painted layers: body, weapon, then the fist that grips it.
// The weapon turns around the fist, so it can idle and swing on its own.
import { useEffect, useId, useState } from 'react';
import { Animated, Easing, Image, Platform, View } from 'react-native';
import Svg, { Defs, Ellipse, RadialGradient, Stop } from 'react-native-svg';
import type { Character } from '@/lib/types';
import { ARMOR_ART, WEAPON_ART } from './art';

const native = Platform.OS !== 'web';

// Everything below is in the pixels of the body art.
const BODY = { w: 1024, h: 1536 };
/** Room left of and above the body for a raised weapon. */
const PAD = { left: 100, top: 160 };
const STAGE = { w: PAD.left + BODY.w, h: PAD.top + BODY.h };
const FIST = { x: 378, y: 648 };
/** Where the hand cut-out sits on the body. */
const HAND = { x: 300, y: 580, size: 140 };
/** The weapon art points up and right at 45 degrees; this turns it up and slightly left. */
const WEAPON_TILT = -67;

type Mode = 'portrait' | 'full';

/** Ezy's character. `display` decides face or full body unless `mode` overrides it. */
export function Hero({ c, size = 56, mode, animated = false, swing = 0 }: {
  c: Character; size?: number; mode?: Mode; animated?: boolean; swing?: number;
}) {
  const armor = ARMOR_ART[c.armor] ?? ARMOR_ART['armor-basic'];
  if ((mode ?? c.display) === 'portrait') {
    return <Image source={armor.face} style={{ width: size, height: size }} accessibilityLabel="Ezy avatar" />;
  }
  return <FullHero c={c} size={size} animated={animated} swing={swing} />;
}

function FullHero({ c, size, animated, swing }: { c: Character; size: number; animated: boolean; swing: number }) {
  const [idle] = useState(() => new Animated.Value(0));
  const [hit] = useState(() => new Animated.Value(0));
  useEffect(() => {
    if (!animated) return;
    const loop = Animated.loop(Animated.sequence([
      Animated.timing(idle, { toValue: 1, duration: 1600, easing: Easing.inOut(Easing.sin), useNativeDriver: native }),
      Animated.timing(idle, { toValue: 0, duration: 1600, easing: Easing.inOut(Easing.sin), useNativeDriver: native }),
    ]));
    loop.start();
    return () => loop.stop();
  }, [animated, idle]);
  useEffect(() => {
    if (!swing) return;
    hit.setValue(0);
    Animated.sequence([
      Animated.timing(hit, { toValue: -1, duration: 160, easing: Easing.out(Easing.quad), useNativeDriver: native }),
      Animated.timing(hit, { toValue: 1, duration: 120, easing: Easing.in(Easing.quad), useNativeDriver: native }),
      Animated.spring(hit, { toValue: 0, friction: 5, useNativeDriver: native }),
    ]).start();
  }, [swing, hit]);

  const shadow = `${useId().replace(/[^a-zA-Z0-9]/g, '')}shadow`;
  const k = size / STAGE.h;
  const armor = ARMOR_ART[c.armor] ?? ARMOR_ART['armor-basic'];
  const weapon = WEAPON_ART[c.weapon] ?? WEAPON_ART['weapon-wood'];
  const breathe = [
    { translateY: idle.interpolate({ inputRange: [0, 1], outputRange: [0, -size * 0.006] }) },
    { scaleY: idle.interpolate({ inputRange: [0, 1], outputRange: [1, 1.008] }) },
  ];
  return (
    <View style={{ width: STAGE.w * k, height: size }} accessibilityLabel="Ezy with gear">
      <Svg width={STAGE.w * k} height={size} viewBox={`0 0 ${STAGE.w} ${STAGE.h}`} style={{ position: 'absolute' }}>
        <Defs>
          <RadialGradient id={shadow} cx="0.5" cy="0.5" r="0.5">
            <Stop offset="0" stopColor="#000000" stopOpacity={0.7} />
            <Stop offset="1" stopColor="#000000" stopOpacity={0} />
          </RadialGradient>
        </Defs>
        <Ellipse cx={PAD.left + 520} cy={PAD.top + 1476} rx={440} ry={58} fill={`url(#${shadow})`} />
      </Svg>
      <Animated.View style={{ position: 'absolute', width: STAGE.w * k, height: size, transform: breathe, transformOrigin: '50% 100%' }}>
        <Image
          source={armor.body}
          style={{ position: 'absolute', left: PAD.left * k, top: PAD.top * k, width: BODY.w * k, height: BODY.h * k }}
        />
        <Animated.Image
          source={weapon.image}
          style={{
            position: 'absolute',
            left: (PAD.left + FIST.x - weapon.grip.x * weapon.size) * k,
            top: (PAD.top + FIST.y - weapon.grip.y * weapon.size) * k,
            width: weapon.size * k,
            height: weapon.size * k,
            transformOrigin: `${weapon.grip.x * 100}% ${weapon.grip.y * 100}%`,
            transform: [
              { rotate: `${WEAPON_TILT}deg` },
              { rotate: idle.interpolate({ inputRange: [0, 1], outputRange: ['-1deg', '2deg'] }) },
              { rotate: hit.interpolate({ inputRange: [-1, 0, 1], outputRange: ['-20deg', '0deg', '75deg'] }) },
            ],
          }}
        />
        <Image
          source={armor.hand}
          style={{
            position: 'absolute', left: (PAD.left + HAND.x) * k, top: (PAD.top + HAND.y) * k, width: HAND.size * k, height: HAND.size * k,
          }}
        />
      </Animated.View>
    </View>
  );
}

/** A gear item on its own, for the shop tabs. */
export function GearIcon({ id, size = 48, locked }: { id: string; size?: number; locked?: boolean }) {
  const source = WEAPON_ART[id]?.image ?? (ARMOR_ART[id] ?? ARMOR_ART['armor-basic']).icon;
  return <Image source={source} style={{ width: size, height: size, opacity: locked ? 0.35 : 1 }} />;
}
