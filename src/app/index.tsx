import { Redirect } from 'expo-router';
import { useApp } from '@/lib/AppContext';
import { Loading } from '@/components/ui';

export default function Index() {
  const { ready, snap } = useApp();
  if (!ready) return <Loading />;
  if (!snap) return <Redirect href="/login" />;
  return <Redirect href={snap.role === 'parent' ? '/parent' : '/home'} />;
}
