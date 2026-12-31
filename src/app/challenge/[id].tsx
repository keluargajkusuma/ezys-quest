import { useState } from 'react';
import { Pressable, Text, TextInput, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import * as ImagePicker from 'expo-image-picker';
import { useSignedIn } from '@/lib/AppContext';
import { dayName, shiftDay } from '@/lib/days';
import { dayKey, fitnessBoost, formatValue, skillLevels } from '@/lib/rules';
import { coinsForSession, QUEST_SUBJECTS, questWeek, weeklyQuests } from '@/lib/weekly';
import { Bar, Button, Card, Label, Muted, Screen, TopBar, s } from '@/components/ui';
import { Icon } from '@/components/Icon';
import { KIND_LABEL } from '@/components/kinds';
import { C, F } from '@/lib/theme';
import type { Challenge } from '@/lib/types';
import { VIDEO_MAX_MB, VIDEO_MAX_SECONDS, type VideoFile } from '@/lib/store';

export default function ChallengeScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { snap, act } = useSignedIn();
  const c = snap.challenges.find((x) => x.id === id);
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [video, setVideo] = useState<VideoFile | null>(null);

  if (!c) {
    return (
      <Screen>
        <TopBar title="Challenge" />
        <Muted>Challenge not found.</Muted>
      </Screen>
    );
  }

  const k = KIND_LABEL[c.kind];
  const value = readValue(c.kind, text);
  const today = dayKey(new Date());
  const boost = fitnessBoost(skillLevels(snap), today);
  const xp = c.xp + Math.round(c.xp * boost.xp);
  const quests = weeklyQuests(snap, QUEST_SUBJECTS);
  const approved = quests.fitness.byChallenge.get(c.id)?.total ?? 0;
  const waiting = snap.submissions
    .filter((x) => x.challengeId === c.id && x.status === 'pending' && questWeek(dayKey(x.createdAt)) === quests.week)
    .reduce((n, x) => n + x.value, 0);
  const before = approved + waiting;
  const left = Math.max(0, c.target - before);
  // Before Ezy starts, the card shows what reaching the weekly target would pay.
  const base = coinsForSession(snap, c.id, value || left);
  const coins = base + Math.ceil(base * boost.coins);
  const pendingToday = snap.submissions.find(
    (x) => x.challengeId === c.id && dayKey(x.createdAt) === today && x.status !== 'rejected',
  );

  const step = c.kind === 'distance' ? 0.1 : c.kind === 'timed' ? 5 : 1;
  const bump = (d: number) => {
    const next = Math.max(0, Math.round((value + d) * 10) / 10);
    setText(next ? String(next) : '');
  };

  const pickVideo = async (from: 'camera' | 'library') => {
    setError(null);
    try {
      const perm = from === 'camera'
        ? await ImagePicker.requestCameraPermissionsAsync()
        : await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (!perm.granted) {
        setError(from === 'camera' ? 'Allow the camera in your phone settings to record a video.' : 'Allow access to your videos in your phone settings.');
        return;
      }
      const opts: ImagePicker.ImagePickerOptions = { mediaTypes: ['videos'], videoMaxDuration: VIDEO_MAX_SECONDS, quality: 0.7 };
      const res = from === 'camera' ? await ImagePicker.launchCameraAsync(opts) : await ImagePicker.launchImageLibraryAsync(opts);
      const a = res.canceled ? null : res.assets[0];
      if (!a) return;
      // Some camera apps ignore the limit, so check the clip here too.
      if (a.duration && a.duration > (VIDEO_MAX_SECONDS + 0.9) * 1000) {
        setError(`That video is ${Math.round(a.duration / 1000)} seconds. Keep it to ${VIDEO_MAX_SECONDS} seconds or less.`);
        return;
      }
      if (a.fileSize && a.fileSize > VIDEO_MAX_MB * 1024 * 1024) {
        setError(`That video is too big (${Math.round(a.fileSize / 1048576)} MB). Record a shorter clip.`);
        return;
      }
      setVideo({ uri: a.uri, mimeType: a.mimeType, duration: a.duration, size: a.fileSize });
    } catch (e) {
      setError((e as Error).message);
    }
  };

  const send = async () => {
    setBusy(true);
    setError(null);
    try {
      await act((st) => st.submitChallenge(c.id, value, video));
      router.back();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  const unit = c.kind === 'timed' ? 'seconds' : c.kind === 'distance' ? 'km' : 'reps';

  return (
    <Screen>
      <TopBar title="Fitness challenge" />
      <Card style={{ gap: 16, padding: 18 }}>
        <View style={[s.row, { justifyContent: 'space-between', alignItems: 'flex-start' }]}>
          <View style={{ flex: 1 }}>
            <Label color={k.color}>{k.label}</Label>
            <Text style={{ fontFamily: F.head, fontSize: 24, color: C.text }}>{c.title}</Text>
          </View>
          <Muted style={{ textAlign: 'right' }}>+{xp} XP{'\n'}+{coins} coins</Muted>
        </View>
        <View style={{ gap: 6 }}>
          <View style={[s.row, { justifyContent: 'space-between' }]}>
            <Text style={s.bodyMd}>This week</Text>
            <Muted>{formatValue(c.kind, approved)} of {formatValue(c.kind, c.target)}</Muted>
          </View>
          <Bar ratio={(before + value) / c.target} height={8} color={k.color} />
          {waiting ? <Muted>{formatValue(c.kind, waiting)} waiting for approval.</Muted> : null}
        </View>
        {left === 0 ? (
          <Muted>
            You reached this weekly target, so this session gives XP only. Coins start again on {dayName(shiftDay(quests.end, 1))}.
          </Muted>
        ) : null}
        {boost.xp > 0 || boost.coins > 0 ? (
          <Label color={C.amber}>SKILL BONUS: +{Math.round(boost.xp * 100)}% XP, +{Math.round(boost.coins * 100)}% COINS</Label>
        ) : null}

        {pendingToday ? (
          <View style={[s.row, { backgroundColor: C.amberDim, borderRadius: 6, padding: 12 }]}>
            <Icon name="clock" color={C.amber} />
            <Text style={[s.body, { flex: 1, fontSize: 14 }]}>
              {pendingToday.status === 'approved'
                ? `Approved today: ${formatValue(c.kind, pendingToday.value)}. Great job!`
                : `Sent today (${formatValue(c.kind, pendingToday.value)}). Waiting for a parent to approve.`}
            </Text>
          </View>
        ) : (
          <>
            <View style={[s.row, { justifyContent: 'center', gap: 12 }]}>
              <Step icon="minus" onPress={() => bump(-step)} label="Decrease" />
              <View style={{ alignItems: 'center', flex: 1, gap: 4 }}>
                <TextInput
                  value={text} onChangeText={setText} placeholder="0" placeholderTextColor={C.muted}
                  keyboardType={c.kind === 'distance' ? 'decimal-pad' : 'number-pad'} maxLength={5} selectTextOnFocus
                  accessibilityLabel={`Result in ${unit}`}
                  style={{
                    fontFamily: F.head, fontSize: 44, textAlign: 'center', width: '100%', paddingVertical: 6, borderRadius: 8,
                    borderWidth: 1, borderColor: C.line, color: value > 0 && value >= left ? C.cyan : C.text,
                  }}
                />
                <Muted>{unit}{c.kind === 'timed' && value >= 60 ? ` = ${formatValue('timed', value)}` : ''}</Muted>
              </View>
              <Step icon="plus" onPress={() => bump(step)} label="Increase" />
            </View>
            <View style={{ flexDirection: 'row', gap: 8 }}>
              {(c.kind === 'distance' ? [0.5, 1] : c.kind === 'timed' ? [10, 30] : [10, 50]).map((n) => (
                <Button key={n} title={`+${n}`} kind="ghost" onPress={() => bump(n)} style={{ flex: 1 }} />
              ))}
            </View>
            <Muted>
              {c.kind === 'reps' && 'Tap the number and type how many you did, all sets added up.'}
              {c.kind === 'timed' && 'Tap the number and type how many seconds you held, all sets added up.'}
              {c.kind === 'distance' && 'Tap the number and type the distance from your running app or watch.'}
            </Muted>
            <View style={{ gap: 8, borderTopWidth: 1, borderTopColor: C.line, paddingTop: 14 }}>
              <Label color={c.videoRequired ? C.amber : C.muted}>
                {c.videoRequired ? `VIDEO PROOF NEEDED · UP TO ${VIDEO_MAX_SECONDS} SEC` : `VIDEO PROOF · OPTIONAL · UP TO ${VIDEO_MAX_SECONDS} SEC`}
              </Label>
              {video ? (
                <View style={[s.row, { backgroundColor: C.cyanDim, borderRadius: 6, padding: 12 }]}>
                  <Icon name="check" color={C.cyan} />
                  <Text style={[s.body, { flex: 1, fontSize: 14 }]}>
                    Video attached{video.duration && video.duration >= 1000 ? ` (${Math.round(video.duration / 1000)} sec)` : ''}
                  </Text>
                  <Pressable accessibilityRole="button" onPress={() => setVideo(null)} style={{ padding: 6 }}>
                    <Text style={{ fontFamily: F.bodyMd, color: C.muted }}>Remove</Text>
                  </Pressable>
                </View>
              ) : (
                <View style={{ flexDirection: 'row', gap: 8 }}>
                  <Button title="Record video" kind="ghost" onPress={() => pickVideo('camera')} style={{ flex: 1 }} />
                  <Button title="From gallery" kind="ghost" onPress={() => pickVideo('library')} style={{ flex: 1 }} />
                </View>
              )}
            </View>
            {error ? <Text style={{ color: C.danger, fontFamily: F.body }}>{error}</Text> : null}
            <Button
              title={busy && video ? 'Uploading video…' : 'Send for approval'}
              onPress={send} busy={busy} disabled={value <= 0 || (!!c.videoRequired && !video)}
            />
          </>
        )}
      </Card>
    </Screen>
  );
}

/** The typed result: whole reps and seconds, kilometres to one decimal. Anything that is not a number counts as 0. */
function readValue(kind: Challenge['kind'], text: string) {
  const n = Number(text.replace(',', '.'));
  if (!Number.isFinite(n) || n < 0) return 0;
  return kind === 'distance' ? Math.round(n * 10) / 10 : Math.round(n);
}

function Step({ icon, onPress, label }: { icon: 'plus' | 'minus'; onPress: () => void; label: string }) {
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={label} onPress={onPress}
      style={({ pressed }) => ({ width: 60, height: 60, borderRadius: 8, backgroundColor: C.line, alignItems: 'center', justifyContent: 'center', opacity: pressed ? 0.7 : 1 })}>
      <Icon name={icon} size={28} />
    </Pressable>
  );
}
