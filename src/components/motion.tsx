import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Animated, Easing, Platform, type StyleProp, type ViewStyle } from 'react-native';

// Built on React Native's own Animated API, so no new native module (and no new APK) is needed.
const native = Platform.OS !== 'web';

/** Slow up-and-down "breathing" loop for idle characters. */
export function Float({ children, distance = 4, duration = 1600, style }: {
  children: ReactNode; distance?: number; duration?: number; style?: StyleProp<ViewStyle>;
}) {
  const [v] = useState(() => new Animated.Value(0));
  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(v, { toValue: 1, duration, easing: Easing.inOut(Easing.sin), useNativeDriver: native }),
        Animated.timing(v, { toValue: 0, duration, easing: Easing.inOut(Easing.sin), useNativeDriver: native }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [v, duration]);
  const translateY = v.interpolate({ inputRange: [0, 1], outputRange: [0, -distance] });
  return <Animated.View style={[style, { transform: [{ translateY }] }]}>{children}</Animated.View>;
}

/** Shakes and flashes its child whenever `trigger` changes to a new truthy value. */
export function Hit({ trigger, children, style }: { trigger: number; children: ReactNode; style?: StyleProp<ViewStyle> }) {
  const [x] = useState(() => new Animated.Value(0));
  const [flash] = useState(() => new Animated.Value(1));
  useEffect(() => {
    if (!trigger) return;
    const shake = (to: number) => Animated.timing(x, { toValue: to, duration: 50, useNativeDriver: native });
    Animated.parallel([
      Animated.sequence([shake(10), shake(-10), shake(8), shake(-8), shake(4), shake(0)]),
      Animated.sequence([
        Animated.timing(flash, { toValue: 0.3, duration: 80, useNativeDriver: native }),
        Animated.timing(flash, { toValue: 1, duration: 80, useNativeDriver: native }),
        Animated.timing(flash, { toValue: 0.3, duration: 80, useNativeDriver: native }),
        Animated.timing(flash, { toValue: 1, duration: 160, useNativeDriver: native }),
      ]),
    ]).start();
  }, [trigger, x, flash]);
  return <Animated.View style={[style, { opacity: flash, transform: [{ translateX: x }] }]}>{children}</Animated.View>;
}

/** Pops in with a quick scale bounce, e.g. after equipping gear or a level up. */
export function Pop({ trigger, children, style }: { trigger: string | number; children: ReactNode; style?: StyleProp<ViewStyle> }) {
  const [v] = useState(() => new Animated.Value(1));
  const first = useRef(true);
  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    v.setValue(0.85);
    Animated.spring(v, { toValue: 1, friction: 4, tension: 120, useNativeDriver: native }).start();
  }, [trigger, v]);
  return <Animated.View style={[style, { transform: [{ scale: v }] }]}>{children}</Animated.View>;
}

/** A bar whose fill slides from `from` to `to` (0 to 1). */
export function SlideBar({ from, to, height = 12, color, track }: { from: number; to: number; height?: number; color: string; track: string }) {
  const [v] = useState(() => new Animated.Value(from));
  useEffect(() => {
    v.setValue(from);
    Animated.timing(v, { toValue: to, duration: 900, delay: 250, easing: Easing.out(Easing.cubic), useNativeDriver: false }).start();
  }, [from, to, v]);
  const width = v.interpolate({ inputRange: [0, 1], outputRange: ['0%', '100%'] });
  return (
    <Animated.View style={{ height, borderRadius: 3, backgroundColor: track, overflow: 'hidden' }}>
      <Animated.View style={{ width, height: '100%', backgroundColor: color, borderRadius: 3 }} />
    </Animated.View>
  );
}
