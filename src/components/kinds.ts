import { C } from '@/lib/theme';
import type { ChallengeKind } from '@/lib/types';

export const KIND_LABEL: Record<ChallengeKind, { label: string; color: string; icon: 'dumbbell' | 'clock' | 'run' }> = {
  reps: { label: 'REPS', color: C.fire, icon: 'dumbbell' },
  timed: { label: 'TIME IN SECONDS', color: C.cyan, icon: 'clock' },
  distance: { label: 'LOG DISTANCE', color: '#B8C2CF', icon: 'run' },
};

