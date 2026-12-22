import { Platform } from 'react-native';
import * as Notifications from 'expo-notifications';
import { AndroidImportance } from 'expo-notifications';
import { TOPICS } from './questions';
import { reminderPlan } from './reminderPlan';
import type { Snapshot } from './types';

/** Local reminders for Ezy (see reminderPlan), set again each time the app loads data. Nothing goes through a server; parents get none. */
const CHANNEL = 'reminders';

let asked = false;

export async function scheduleReminders(s: Snapshot, now = new Date()): Promise<void> {
  if (Platform.OS === 'web' || s.role !== 'child') return;
  try {
    await Notifications.setNotificationChannelAsync(CHANNEL, {
      name: 'Daily quest reminders',
      importance: AndroidImportance.DEFAULT,
    });
    let { status } = await Notifications.getPermissionsAsync();
    if (status !== 'granted' && !asked) {
      asked = true;
      status = (await Notifications.requestPermissionsAsync()).status;
    }
    if (status !== 'granted') return;

    await Notifications.cancelAllScheduledNotificationsAsync();
    const plan = reminderPlan(s, TOPICS, now);
    for (const p of plan) {
      await Notifications.scheduleNotificationAsync({
        content: { title: p.title, body: p.body },
        trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date: p.when, channelId: CHANNEL },
      });
    }
  } catch {
    // A reminder that cannot be set never stops the app.
  }
}

export async function clearReminders(): Promise<void> {
  if (Platform.OS === 'web') return;
  await Notifications.cancelAllScheduledNotificationsAsync().catch(() => {});
}
