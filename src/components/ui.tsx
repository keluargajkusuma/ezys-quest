import type { ReactNode } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import { C, F } from '@/lib/theme';
import { Icon } from './Icon';

export function Screen({ children, light, scroll = true }: { children: ReactNode; light?: boolean; scroll?: boolean }) {
  const bg = light ? C.pBg : C.bg;
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: bg }} edges={['top', 'left', 'right']}>
      {scroll ? (
        <ScrollView contentContainerStyle={s.screen} keyboardShouldPersistTaps="handled">{children}</ScrollView>
      ) : (
        <View style={[s.screen, { flex: 1 }]}>{children}</View>
      )}
    </SafeAreaView>
  );
}

export function TopBar({ title, sub, right, light }: { title: string; sub?: string; right?: ReactNode; light?: boolean }) {
  return (
    <View style={s.row}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Kembali"
        onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))}
        style={[s.iconBtn, light && { backgroundColor: C.pCard, borderWidth: 1, borderColor: C.pLine }]}
      >
        <Icon name="back" size={20} color={light ? C.pText : C.text} />
      </Pressable>
      <View style={{ flex: 1 }}>
        <Text style={[s.h1, light && { color: C.pText }]} numberOfLines={1}>{title}</Text>
        {sub ? <Text style={[s.muted, light && { color: C.pMuted }]}>{sub}</Text> : null}
      </View>
      {right}
    </View>
  );
}

export function Card({ children, style, dim }: { children: ReactNode; style?: StyleProp<ViewStyle>; dim?: boolean }) {
  return <View style={[s.card, dim && { backgroundColor: C.cardDim }, style]}>{children}</View>;
}

export function H2({ children, light }: { children: ReactNode; light?: boolean }) {
  return <Text style={[s.h2, light && { color: C.pText }]}>{children}</Text>;
}

export function Muted({ children, style }: { children: ReactNode; style?: object }) {
  return <Text style={[s.muted, style]}>{children}</Text>;
}

export function Label({ children, color = C.cyan }: { children: ReactNode; color?: string }) {
  return <Text style={[s.label, { color }]}>{children}</Text>;
}

export function Button({
  title, onPress, kind = 'primary', disabled, busy, style,
}: {
  title: string; onPress: () => void; kind?: 'primary' | 'ghost' | 'dark' | 'light'; disabled?: boolean; busy?: boolean;
  style?: StyleProp<ViewStyle>;
}) {
  const look = {
    primary: { bg: C.amber, fg: C.onAmber, border: C.amber },
    ghost: { bg: 'transparent', fg: C.text, border: C.line },
    dark: { bg: C.pText, fg: '#FFFFFF', border: C.pText },
    light: { bg: C.pCard, fg: C.pText, border: '#C9C2B3' },
  }[kind];
  return (
    <Pressable
      accessibilityRole="button"
      disabled={disabled || busy}
      onPress={onPress}
      style={({ pressed }) => [
        s.btn,
        { backgroundColor: look.bg, borderColor: look.border, opacity: disabled ? 0.45 : pressed ? 0.8 : 1 },
        style,
      ]}
    >
      {busy ? <ActivityIndicator color={look.fg} /> : <Text style={[s.btnText, { color: look.fg }]}>{title}</Text>}
    </Pressable>
  );
}

export function Pill({ icon, value, color }: { icon: 'coin' | 'flame' | 'clock'; value: string | number; color: string }) {
  return (
    <View style={s.pill}>
      <Icon name={icon} size={16} color={color} />
      <Text style={s.pillText}>{value}</Text>
    </View>
  );
}

export function Bar({ ratio, height = 10, color = C.cyan }: { ratio: number; height?: number; color?: string }) {
  return (
    <View style={{ height, borderRadius: 3, backgroundColor: C.bg, overflow: 'hidden' }}>
      <View style={{ width: `${Math.max(0, Math.min(1, ratio)) * 100}%`, height: '100%', backgroundColor: color, borderRadius: 3 }} />
    </View>
  );
}

export function Loading() {
  return (
    <View style={{ flex: 1, backgroundColor: C.bg, alignItems: 'center', justifyContent: 'center' }}>
      <ActivityIndicator color={C.cyan} size="large" />
    </View>
  );
}

export const s = StyleSheet.create({
  screen: { padding: 20, gap: 16, paddingBottom: 40 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  h1: { fontFamily: F.head, fontSize: 20, color: C.text },
  h2: { fontFamily: F.head, fontSize: 17, color: C.text, textTransform: 'uppercase', letterSpacing: 1 },
  muted: { fontFamily: F.body, fontSize: 13, color: C.muted },
  body: { fontFamily: F.body, fontSize: 15, color: C.text },
  bodyMd: { fontFamily: F.bodyMd, fontSize: 15, color: C.text },
  label: { fontFamily: F.bodyBold, fontSize: 11, letterSpacing: 1 },
  card: { backgroundColor: C.card, borderRadius: 8, padding: 16, gap: 10 },
  iconBtn: { width: 44, height: 44, borderRadius: 4, backgroundColor: C.card, alignItems: 'center', justifyContent: 'center' },
  btn: { minHeight: 50, borderRadius: 6, borderWidth: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 16 },
  btnText: { fontFamily: F.bodyBold, fontSize: 15 },
  pill: { flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: C.card, borderRadius: 3, paddingVertical: 8, paddingHorizontal: 12 },
  pillText: { fontFamily: F.bodyBold, fontSize: 14, color: C.text },
});
