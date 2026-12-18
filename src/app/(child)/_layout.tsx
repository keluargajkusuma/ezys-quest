import { Tabs } from 'expo-router/js-tabs';
import { Redirect } from 'expo-router';
import { useApp } from '@/lib/AppContext';
import { Icon, type IconName } from '@/components/Icon';
import { C, F } from '@/lib/theme';

const tab = (title: string, icon: IconName) => ({
  title,
  tabBarIcon: ({ color }: { color: unknown }) => <Icon name={icon} color={String(color ?? C.muted)} />,
});

export default function ChildTabs() {
  const { snap } = useApp();
  if (!snap) return <Redirect href="/" />;
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: C.amber,
        tabBarInactiveTintColor: C.muted,
        tabBarStyle: { backgroundColor: C.cardDim, borderTopColor: C.line, height: 64, paddingTop: 6 },
        tabBarLabelStyle: { fontFamily: F.bodyMd, fontSize: 12 },
        sceneStyle: { backgroundColor: C.bg },
      }}
    >
      <Tabs.Screen name="home" options={tab('Beranda', 'home')} />
      <Tabs.Screen name="learn" options={tab('Quest', 'book')} />
      <Tabs.Screen name="fitness" options={tab('Fisik', 'dumbbell')} />
      <Tabs.Screen name="shop" options={tab('Toko', 'gift')} />
      <Tabs.Screen name="profile" options={tab('Profil', 'user')} />
    </Tabs>
  );
}
