import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useFonts } from 'expo-font';
import { ChakraPetch_600SemiBold, ChakraPetch_700Bold } from '@expo-google-fonts/chakra-petch';
import { Inter_400Regular, Inter_600SemiBold, Inter_700Bold } from '@expo-google-fonts/inter';
import { AppProvider } from '@/lib/AppContext';
import { Loading } from '@/components/ui';
import { Celebrate } from '@/components/Celebrate';
import { C } from '@/lib/theme';

export default function RootLayout() {
  const [loaded] = useFonts({ ChakraPetch_600SemiBold, ChakraPetch_700Bold, Inter_400Regular, Inter_600SemiBold, Inter_700Bold });
  if (!loaded) return <Loading />;
  return (
    <AppProvider>
      <StatusBar style="light" />
      <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: C.bg } }} />
      <Celebrate />
    </AppProvider>
  );
}
