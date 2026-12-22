import { Platform } from 'react-native';
import * as Haptics from 'expo-haptics';

/** Short vibrations for game moments. They do nothing on the web preview. */
const on = Platform.OS !== 'web';
const safe = (p: () => Promise<void>) => {
  if (on) p().catch(() => {});
};

export const feel = {
  correct: () => safe(() => Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success)),
  wrong: () => safe(() => Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error)),
  tap: () => safe(() => Haptics.selectionAsync()),
  hit: () => safe(() => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy)),
  levelUp: () =>
    safe(async () => {
      await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      await new Promise((r) => setTimeout(r, 180));
      await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);
    }),
};
