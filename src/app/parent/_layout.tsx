import { Redirect, Stack } from 'expo-router';
import { useApp } from '@/lib/AppContext';
import { C } from '@/lib/theme';

export default function ParentLayout() {
  const { snap } = useApp();
  if (!snap) return <Redirect href="/" />;
  if (snap.role !== 'parent') return <Redirect href="/home" />;
  return <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: C.pBg } }} />;
}
