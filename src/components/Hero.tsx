// Ezy's hero, hand-drawn as vector art. The body, cape, weapon and head are separate
// layers so each can move on its own (breathing, cape sway, weapon idle and swing).
import { useEffect, useId, useState, type ReactNode } from 'react';
import { Animated, Easing, Platform, View } from 'react-native';
import Svg, { Circle, Defs, Ellipse, G, LinearGradient, Path, RadialGradient, Rect, Stop } from 'react-native-svg';
import { HAIR_COLORS, SKIN_TONES } from '@/lib/items';
import type { Character } from '@/lib/types';

const INK = '#0A0C10';
const VB = '0 0 200 300';
const native = Platform.OS !== 'web';

// ---------- colours ----------

function shade(hex: string, amt: number): string {
  const n = parseInt(hex.slice(1), 16);
  const f = (c: number) => Math.max(0, Math.min(255, Math.round(c + (amt > 0 ? (255 - c) * amt : c * amt))));
  const r = f((n >> 16) & 255), g = f((n >> 8) & 255), b = f(n & 255);
  return `#${((1 << 24) | (r << 16) | (g << 8) | b).toString(16).slice(1)}`;
}

interface ArmorLook { base: string; dark: string; light: string; trim: string; sleeve: string; cape?: string; capeEdge?: string; glow?: string }

const ARMOR: Record<string, ArmorLook> = {
  'armor-basic': { base: '#3A4452', dark: '#262D37', light: '#56637A', trim: '#9AA6B5', sleeve: '#2E3642' },
  'armor-leather': { base: '#7A4A26', dark: '#5A3519', light: '#9C6334', trim: '#C98A4B', sleeve: '#3B2A1E' },
  'armor-steel': { base: '#9AA6B5', dark: '#5E6A79', light: '#E3E9EF', trim: '#EEF2F6', sleeve: '#2B3340', cape: '#1C2A44', capeEdge: '#3D5A8C' },
  'armor-dragon': { base: '#0E4B57', dark: '#082E36', light: '#17707F', trim: '#2DE2FF', sleeve: '#0A2329', cape: '#071D22', capeEdge: '#2DE2FF', glow: '#2DE2FF' },
};

// ---------- layers ----------

function Cape({ a }: { a: ArmorLook }) {
  if (!a.cape) return null;
  return (
    <G>
      <Path d="M72 118 Q60 200 52 272 Q100 284 148 272 Q140 200 128 118 Z" fill={a.cape} />
      <Path d="M52 272 Q100 284 148 272" stroke={a.capeEdge} strokeWidth={3} fill="none" />
      <Path d="M86 130 Q80 200 78 270 M114 130 Q120 200 122 270" stroke={shade(a.cape, 0.12)} strokeWidth={2} fill="none" />
    </G>
  );
}

function Body({ armor, skin, id }: { armor: string; skin: string; id: string }) {
  const a = ARMOR[armor] ?? ARMOR['armor-basic'];
  const skinDark = shade(skin, -0.22);
  const metal = armor === 'armor-steel' || armor === 'armor-dragon';
  return (
    <G>
      <Defs>
        <LinearGradient id={`${id}torso`} x1="0" y1="0" x2="1" y2="0">
          <Stop offset="0" stopColor={a.light} />
          <Stop offset="0.55" stopColor={a.base} />
          <Stop offset="1" stopColor={a.dark} />
        </LinearGradient>
        <LinearGradient id={`${id}pants`} x1="0" y1="0" x2="1" y2="0">
          <Stop offset="0" stopColor="#2C3646" />
          <Stop offset="1" stopColor="#161C26" />
        </LinearGradient>
      </Defs>

      {/* legs and boots */}
      <Path d="M83 192 L80 232 L78 266 L96 266 L98 232 L100 200 Z" fill={`url(#${id}pants)`} />
      <Path d="M100 200 L102 232 L104 266 L122 266 L120 232 L117 192 Z" fill={`url(#${id}pants)`} />
      <Path d="M76 258 L98 258 L100 282 L70 284 Q70 270 76 258 Z" fill="#3B2A1E" />
      <Path d="M102 258 L124 258 Q130 270 130 284 L100 282 Z" fill="#3B2A1E" />
      <Path d="M70 284 L100 282 M100 282 L130 284" stroke={INK} strokeWidth={3} />
      {metal ? (
        <G>
          <Path d="M78 232 L98 232 L96 252 L80 252 Z" fill={a.base} stroke={a.trim} strokeWidth={1.5} />
          <Path d="M102 232 L122 232 L120 252 L104 252 Z" fill={a.base} stroke={a.trim} strokeWidth={1.5} />
        </G>
      ) : null}

      {/* back arm (hangs at the side) */}
      <Path d="M70 122 Q58 140 58 162 L60 196 L72 196 L72 162 Q74 146 80 134 Z" fill={a.sleeve} />
      <Circle cx={66} cy={202} r={8} fill={skin} />
      <Path d="M60 200 Q66 210 72 200" stroke={skinDark} strokeWidth={1.5} fill="none" />

      {/* torso */}
      <Path d="M68 120 Q100 108 132 120 L126 158 L120 196 L80 196 L74 158 Z" fill={`url(#${id}torso)`} />
      {/* neck */}
      <Path d="M91 98 L109 98 L111 116 Q100 122 89 116 Z" fill={skin} />
      <Path d="M91 108 Q100 116 109 108 L110 114 Q100 120 90 114 Z" fill={skinDark} />

      {armor === 'armor-basic' && (
        <G>
          <Path d="M88 114 L100 132 L112 114" stroke={a.trim} strokeWidth={3} fill="none" />
          <Path d="M80 150 L120 150" stroke={a.dark} strokeWidth={2} />
          <Path d="M100 132 L100 186" stroke={a.dark} strokeWidth={1.5} />
        </G>
      )}
      {armor === 'armor-leather' && (
        <G>
          <Path d="M76 124 L124 184" stroke={a.dark} strokeWidth={9} />
          <Path d="M76 124 L124 184" stroke={a.trim} strokeWidth={1.5} strokeDasharray="3 3" />
          <Path d="M82 140 Q100 134 118 140 L116 170 Q100 174 84 170 Z" fill={a.light} opacity={0.35} />
          <Path d="M64 116 Q72 106 84 114 L80 130 Q70 130 64 124 Z" fill={a.dark} stroke={a.trim} strokeWidth={1.5} />
          <Path d="M136 116 Q128 106 116 114 L120 130 Q130 130 136 124 Z" fill={a.dark} stroke={a.trim} strokeWidth={1.5} />
        </G>
      )}
      {armor === 'armor-steel' && (
        <G>
          <Path d="M84 126 Q100 120 116 126 L114 160 Q100 168 86 160 Z" fill={a.light} opacity={0.55} />
          <Path d="M100 124 L100 166" stroke={a.dark} strokeWidth={2} />
          <Path d="M82 170 L118 170 M84 180 L116 180" stroke={a.dark} strokeWidth={2} />
          <Path d="M88 112 Q100 104 112 112 L110 122 Q100 118 90 122 Z" fill={a.dark} stroke={a.trim} strokeWidth={1.5} />
          <Path d="M56 128 Q58 108 80 112 L82 134 Q66 140 56 128 Z" fill={a.base} stroke={a.trim} strokeWidth={2} />
          <Path d="M144 128 Q142 108 120 112 L118 134 Q134 140 144 128 Z" fill={a.base} stroke={a.trim} strokeWidth={2} />
          <Path d="M60 122 Q66 114 78 116" stroke={a.light} strokeWidth={2} fill="none" />
        </G>
      )}
      {armor === 'armor-dragon' && (
        <G>
          {[130, 142, 154, 166, 178].map((y, r) => (
            <G key={y}>
              {[84, 94, 104, 114].map((x) => (
                <Path key={x} d={`M${x + (r % 2) * 5 - 5} ${y} q5 8 10 0`} stroke={a.light} strokeWidth={1.8} fill="none" />
              ))}
            </G>
          ))}
          <Path d="M92 136 L100 126 L108 136 L100 150 Z" fill={a.glow} opacity={0.9} />
          <Circle cx={100} cy={138} r={10} fill={a.glow} opacity={0.18} />
          <Path d="M54 130 L60 102 L70 116 L76 104 L84 118 L82 136 Q66 142 54 130 Z" fill={a.dark} stroke={a.trim} strokeWidth={2} />
          <Path d="M146 130 L140 102 L130 116 L124 104 L116 118 L118 136 Q134 142 146 130 Z" fill={a.dark} stroke={a.trim} strokeWidth={2} />
          <Path d="M74 158 L126 158" stroke={a.trim} strokeWidth={1.5} opacity={0.7} />
        </G>
      )}

      {/* belt */}
      <Rect x={79} y={186} width={42} height={10} fill={INK} />
      <Rect x={94} y={185} width={12} height={12} rx={2} fill={a.trim} />
      <Rect x={97} y={188} width={6} height={6} fill={INK} />

      {/* front arm, bent forward to hold the weapon */}
      <Path d="M128 122 Q144 134 146 156 L140 186 L128 184 L132 158 Q128 144 120 136 Z" fill={a.sleeve} />
      {metal ? <Path d="M130 166 L146 168 L142 186 L128 184 Z" fill={a.base} stroke={a.trim} strokeWidth={1.5} /> : null}
    </G>
  );
}

/** The hand that grips the weapon, drawn over it. */
function Hand({ skin }: { skin: string }) {
  return (
    <G>
      <Circle cx={138} cy={190} r={8.5} fill={skin} />
      <Path d="M131 187 Q138 182 145 187" stroke={shade(skin, -0.25)} strokeWidth={1.6} fill="none" />
    </G>
  );
}

/** Weapon drawn upright with its grip at (0,0); the caller places and rotates it. */
function WeaponArt({ id, uid }: { id: string; uid: string }) {
  if (id === 'weapon-thunder') {
    return (
      <G>
        <Defs>
          <LinearGradient id={`${uid}bolt`} x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor="#FFF3C4" />
            <Stop offset="1" stopColor="#FFB020" />
          </LinearGradient>
        </Defs>
        <Rect x={-3} y={-150} width={6} height={182} fill="#3A4452" />
        <Rect x={-3} y={-150} width={2} height={182} fill="#5B6779" />
        <Circle cx={0} cy={-170} r={22} fill="#FFB020" opacity={0.15} />
        <Path d="M2 -196 L-12 -166 L-2 -166 L-10 -142 L12 -174 L1 -174 L8 -196 Z" fill={`url(#${uid}bolt)`} stroke="#B87400" strokeWidth={1} />
        <Rect x={-6} y={-146} width={12} height={6} fill="#FFB020" />
        <Rect x={-4} y={-8} width={8} height={16} fill="#2A1E17" />
      </G>
    );
  }
  const look = {
    'weapon-wood': { blade: '#B0804A', edge: '#7A5228', guard: '#6B4423', len: 96, w: 6 },
    'weapon-iron': { blade: '#D6DEE7', edge: '#8E9AA8', guard: '#6E7A88', len: 112, w: 7 },
    'weapon-dragon': { blade: '#7FF0FF', edge: '#0B7C8C', guard: '#0B3A44', len: 128, w: 9 },
  }[id] ?? { blade: '#B0804A', edge: '#7A5228', guard: '#6B4423', len: 96, w: 6 };
  const { len, w } = look;
  const glow = id === 'weapon-dragon';
  return (
    <G>
      <Defs>
        <LinearGradient id={`${uid}blade`} x1="0" y1="0" x2="1" y2="0">
          <Stop offset="0" stopColor={shade(look.blade, 0.35)} />
          <Stop offset="0.5" stopColor={look.blade} />
          <Stop offset="1" stopColor={look.edge} />
        </LinearGradient>
      </Defs>
      {glow ? <Path d={`M0 ${-len - 26} L${w + 8} -14 L${-w - 8} -14 Z`} fill="#2DE2FF" opacity={0.18} /> : null}
      <Path d={`M${-w} -12 L${-w} ${-len} L0 ${-len - 16} L${w} ${-len} L${w} -12 Z`} fill={`url(#${uid}blade)`} stroke={look.edge} strokeWidth={1.2} />
      {id !== 'weapon-wood' ? <Path d={`M0 -16 L0 ${-len + 2}`} stroke={look.edge} strokeWidth={1.4} /> : (
        <Path d={`M-2 -24 L-2 ${-len + 10} M2 -40 L2 ${-len + 24}`} stroke={look.edge} strokeWidth={1} />
      )}
      {glow ? (
        <Path d={`M-16 -10 Q-22 -20 -14 -26 L-6 -14 L6 -14 L14 -26 Q22 -20 16 -10 Z`} fill={look.guard} stroke="#2DE2FF" strokeWidth={1.5} />
      ) : (
        <Rect x={-15} y={-14} width={30} height={6} rx={2} fill={look.guard} />
      )}
      <Rect x={-3.5} y={-8} width={7} height={20} fill="#2A1E17" />
      <Path d="M-3.5 -4 L3.5 -1 M-3.5 3 L3.5 6" stroke="#4A3626" strokeWidth={1.4} />
      <Circle cx={0} cy={15} r={4.5} fill={look.guard} />
      {glow ? <Circle cx={0} cy={15} r={2} fill="#2DE2FF" /> : null}
    </G>
  );
}

function Head({ c, id }: { c: Character; id: string }) {
  const skin = SKIN_TONES[c.look.skin] ?? SKIN_TONES[0];
  const skinDark = shade(skin, -0.2);
  const hair = HAIR_COLORS[c.look.hairColor] ?? HAIR_COLORS[0];
  const hairLight = shade(hair, 0.35);
  const hairDark = shade(hair, -0.35);
  return (
    <G>
      <Defs>
        <RadialGradient id={`${id}face`} cx="0.42" cy="0.4" r="0.7">
          <Stop offset="0" stopColor={shade(skin, 0.08)} />
          <Stop offset="1" stopColor={skin} />
        </RadialGradient>
      </Defs>
      {/* hair behind the head */}
      {c.look.hair !== 2 ? <Path d="M76 66 Q72 38 100 32 Q128 38 124 66 Z" fill={hairDark} /> : null}
      {/* ears */}
      <Ellipse cx={78} cy={67} rx={4} ry={7} fill={skinDark} />
      <Ellipse cx={122} cy={67} rx={4} ry={7} fill={skinDark} />
      {/* face with a sharp, defined jaw */}
      <Path d="M79 54 Q80 36 100 34 Q120 36 121 54 L121 74 Q120 86 110 95 L100 100 L90 95 Q80 86 79 74 Z" fill={`url(#${id}face)`} />
      <Path d="M121 70 L121 76 Q119 88 109 96 L100 100 L104 95 Q115 87 117 74 Z" fill={skinDark} opacity={0.8} />
      <Path d="M84 84 Q90 93 100 96" stroke={skinDark} strokeWidth={1} fill="none" opacity={0.6} />
      {/* brows */}
      <Path d="M83 57 L97 60 L97 63 L84 61 Z" fill={hairDark} />
      <Path d="M103 60 L117 57 L116 61 L103 63 Z" fill={hairDark} />
      {/* eyes */}
      <Path d="M85 67 Q90 62.5 97 66 Q91 70 85 67 Z" fill="#FFFFFF" />
      <Path d="M103 66 Q110 62.5 115 67 Q109 70 103 66 Z" fill="#FFFFFF" />
      <Circle cx={92} cy={66.3} r={2.7} fill="#1B2A3A" />
      <Circle cx={108} cy={66.3} r={2.7} fill="#1B2A3A" />
      <Circle cx={92.9} cy={65.4} r={0.9} fill="#FFFFFF" />
      <Circle cx={108.9} cy={65.4} r={0.9} fill="#FFFFFF" />
      <Path d="M85 67 Q90 62.5 97 66 M103 66 Q110 62.5 115 67" stroke={INK} strokeWidth={1.4} fill="none" />
      {/* nose and mouth */}
      <Path d="M100 69 L98 78 L101.5 78.5" stroke={skinDark} strokeWidth={1.4} fill="none" />
      <Path d="M94 86 Q100 88 107 84.5" stroke={shade(skin, -0.45)} strokeWidth={1.6} fill="none" />

      {/* hair styles */}
      {c.look.hair === 0 && (
        <G>
          <Path d="M76 64 L73 42 L81 46 L78 26 L90 35 L93 15 L102 30 L112 13 L114 32 L127 23 L122 42 L131 45 L124 64 L120 50 Q102 40 82 50 Z" fill={hair} />
          <Path d="M90 35 L93 22 L97 32 M112 20 L113 32 L118 28 M80 36 L84 44" stroke={hairLight} strokeWidth={2} fill="none" />
          <Path d="M82 50 Q90 44 100 44 L94 52 Z" fill={hairDark} opacity={0.5} />
        </G>
      )}
      {c.look.hair === 1 && (
        <G>
          <Path d="M77 60 Q74 30 100 29 Q127 30 123 60 L119 48 L112 52 L108 44 L100 50 L92 44 L86 52 L81 48 Z" fill={hair} />
          <Path d="M86 36 Q100 30 114 36" stroke={hairLight} strokeWidth={2.4} fill="none" />
        </G>
      )}
      {c.look.hair === 2 && (
        <G>
          <Path d="M79 56 Q80 40 90 36 L90 50 Z M121 56 Q120 40 110 36 L110 50 Z" fill={hairDark} opacity={0.55} />
          <Path d="M90 50 L88 30 L94 32 L96 12 L101 22 L106 8 L108 30 L113 28 L110 50 Q100 44 90 50 Z" fill={hair} />
          <Path d="M97 16 L99 30 M105 14 L105 28" stroke={hairLight} strokeWidth={2} />
        </G>
      )}
    </G>
  );
}

// ---------- the component ----------

type Mode = 'portrait' | 'full';

/** Ezy's character. `display` decides face or full body unless `mode` overrides it. */
export function Hero({ c, size = 56, mode, animated = false, swing = 0 }: {
  c: Character; size?: number; mode?: Mode; animated?: boolean; swing?: number;
}) {
  const uid = useId().replace(/[^a-zA-Z0-9]/g, '');
  const m = mode ?? c.display;
  const skin = SKIN_TONES[c.look.skin] ?? SKIN_TONES[0];
  if (m === 'portrait') {
    return (
      <Svg width={size} height={size} viewBox="54 8 92 92" accessibilityLabel="Ezy avatar">
        <Head c={c} id={uid} />
      </Svg>
    );
  }
  const w = (size * 200) / 300;
  const a = ARMOR[c.armor] ?? ARMOR['armor-basic'];
  return (
    <View style={{ width: w, height: size }} accessibilityLabel="Ezy with gear">
      <Svg width={w} height={size} viewBox={VB} style={{ position: 'absolute' }}>
        <Ellipse cx={100} cy={288} rx={52} ry={7} fill="#000000" opacity={0.4} />
      </Svg>
      <Layer w={w} h={size} sway={animated ? 'cape' : undefined}>
        <Cape a={a} />
      </Layer>
      <Layer w={w} h={size} sway={animated ? 'breathe' : undefined}>
        <Body armor={c.armor} skin={skin} id={uid} />
      </Layer>
      <Layer w={w} h={size} sway={animated ? 'weapon' : undefined} swing={swing}>
        <G transform="translate(138 190) rotate(14)">
          <WeaponArt id={c.weapon} uid={uid} />
        </G>
        <Hand skin={skin} />
      </Layer>
      <Layer w={w} h={size} sway={animated ? 'head' : undefined}>
        <Head c={c} id={`${uid}h`} />
      </Layer>
    </View>
  );
}

/** One SVG layer of the hero, optionally moving on its own loop. */
function Layer({ w, h, sway, swing = 0, children }: {
  w: number; h: number; sway?: 'cape' | 'breathe' | 'weapon' | 'head'; swing?: number; children: ReactNode;
}) {
  const [v] = useState(() => new Animated.Value(0));
  const [hit] = useState(() => new Animated.Value(0));
  useEffect(() => {
    if (!sway) return;
    const dur = sway === 'cape' ? 1400 : sway === 'weapon' ? 1700 : 1600;
    const loop = Animated.loop(Animated.sequence([
      Animated.timing(v, { toValue: 1, duration: dur, easing: Easing.inOut(Easing.sin), useNativeDriver: native }),
      Animated.timing(v, { toValue: 0, duration: dur, easing: Easing.inOut(Easing.sin), useNativeDriver: native }),
    ]));
    loop.start();
    return () => loop.stop();
  }, [sway, v]);
  useEffect(() => {
    if (!swing) return;
    hit.setValue(0);
    Animated.sequence([
      Animated.timing(hit, { toValue: -1, duration: 160, easing: Easing.out(Easing.quad), useNativeDriver: native }),
      Animated.timing(hit, { toValue: 1, duration: 120, easing: Easing.in(Easing.quad), useNativeDriver: native }),
      Animated.spring(hit, { toValue: 0, friction: 5, useNativeDriver: native }),
    ]).start();
  }, [swing, hit]);

  const transform = !sway ? [] : sway === 'breathe'
    ? [{ translateY: v.interpolate({ inputRange: [0, 1], outputRange: [0, -1.2] }) }, { scaleY: v.interpolate({ inputRange: [0, 1], outputRange: [1, 1.008] }) }]
    : sway === 'head'
      ? [{ translateY: v.interpolate({ inputRange: [0, 1], outputRange: [0, -1.8] }) }]
      : sway === 'cape'
        ? [{ skewX: v.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '2.5deg'] }) }]
        : [
          { rotate: v.interpolate({ inputRange: [0, 1], outputRange: ['-2deg', '3deg'] }) },
          { rotate: hit.interpolate({ inputRange: [-1, 0, 1], outputRange: ['-28deg', '0deg', '42deg'] }) },
        ];
  // Weapon turns around the hand; the cape hangs from the shoulders.
  const origin = sway === 'weapon' ? '69% 63%' : sway === 'cape' ? '50% 40%' : '50% 100%';
  return (
    <Animated.View style={{ position: 'absolute', width: w, height: h, transform, transformOrigin: origin }}>
      <Svg width={w} height={h} viewBox={VB}>{children}</Svg>
    </Animated.View>
  );
}

/** A gear item on its own, for the shop tabs. */
export function GearIcon({ id, size = 48, locked }: { id: string; size?: number; locked?: boolean }) {
  const uid = useId().replace(/[^a-zA-Z0-9]/g, '');
  const op = locked ? 0.35 : 1;
  if (id.startsWith('weapon-')) {
    return (
      <Svg width={size} height={size} viewBox="-70 -70 140 140" opacity={op}>
        <G transform={id === 'weapon-thunder' ? 'rotate(40) scale(0.6) translate(0 82)' : `rotate(40) translate(0 ${id === 'weapon-dragon' ? 60 : 50})`}>
          <WeaponArt id={id} uid={uid} />
        </G>
      </Svg>
    );
  }
  return (
    <Svg width={size} height={size} viewBox="50 100 100 100" opacity={op}>
      <Body armor={id} skin="#00000000" id={uid} />
    </Svg>
  );
}
