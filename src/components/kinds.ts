import { C } from '@/lib/theme';
import type { ChallengeKind } from '@/lib/types';

export const KIND_LABEL: Record<ChallengeKind, { label: string; color: string; icon: 'dumbbell' | 'clock' | 'run' }> = {
  reps: { label: 'HITUNGAN', color: C.fire, icon: 'dumbbell' },
  timed: { label: 'TIMER DI APLIKASI', color: C.cyan, icon: 'clock' },
  distance: { label: 'CATAT JARAK', color: '#B8C2CF', icon: 'run' },
};

