import { useCallback, useEffect, useState } from 'react';
import { Pressable, RefreshControl, ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router, useFocusEffect } from 'expo-router';
import { useSignedIn } from '@/lib/AppContext';
import { formatValue } from '@/lib/rules';
import { SUBJECTS, shortTopic } from '@/lib/questions';
import { Button, s } from '@/components/ui';
import { Icon } from '@/components/Icon';
import { VideoProof } from '@/components/VideoProof';
import { C, F } from '@/lib/theme';

const WEEK = 7 * 86400000;

export default function ParentHome() {
  const { snap, stats, refresh, act, signOut, demo, store } = useSignedIn();
  const [busy, setBusy] = useState<string | null>(null);
  const [pulling, setPulling] = useState(false);
  const [since, setSince] = useState(0);
  useFocusEffect(useCallback(() => { setSince(Date.now() - WEEK); refresh(); }, [refresh]));
  // Old proof videos are deleted a week after review, whenever a parent opens this screen.
  useEffect(() => { store.cleanupVideos().catch(() => {}); }, [store]);

  const week = snap.attempts.filter((a) => new Date(a.createdAt).getTime() >= since);
  const avg = week.length ? Math.round((week.reduce((t, a) => t + a.correct / a.total, 0) / week.length) * 100) : null;
  const fitWeek = snap.submissions.filter((x) => x.status === 'approved' && new Date(x.createdAt).getTime() >= since).length;

  const weakest = SUBJECTS.map((subj) => {
    const xs = snap.attempts.filter((a) => a.subject === subj);
    return { subj, n: xs.length, pct: xs.length ? Math.round((xs.reduce((t, a) => t + a.correct / a.total, 0) / xs.length) * 100) : null };
  });

  const pending = [
    ...snap.submissions.filter((x) => x.status === 'pending').map((x) => {
      const c = snap.challenges.find((y) => y.id === x.challengeId);
      return {
        kind: 'submission' as const, id: x.id, createdAt: x.createdAt, label: x.videoPath ? 'FITNESS CHALLENGE · VIDEO' : 'FITNESS CHALLENGE',
        video: x.videoPath ?? null,
        title: `${c?.title ?? 'Challenge'}: ${c ? formatValue(c.kind, x.value) : x.value}`,
        detail: `${new Date(x.createdAt).toLocaleString('en-GB', { dateStyle: 'medium', timeStyle: 'short' })}${c ? ` · target ${formatValue(c.kind, c.target)} · +${c.xp} XP, +${c.coins} coins` : ''}`,
      };
    }),
    ...snap.redemptions.filter((x) => x.status === 'pending').map((x) => {
      const r = snap.rewards.find((y) => y.id === x.rewardId);
      return {
        kind: 'redemption' as const, id: x.id, createdAt: x.createdAt, label: 'REWARD REDEMPTION', video: null,
        title: r?.name ?? 'Reward',
        detail: `${x.price.toLocaleString('en-US')} coins · ${snap.childName} now has ${stats.coins.toLocaleString('en-US')} coins`,
      };
    }),
  ].sort((a, b) => a.createdAt.localeCompare(b.createdAt));

  const review = async (kind: 'submission' | 'redemption', id: string, ok: boolean) => {
    setBusy(id);
    try {
      await act((st) => st.review(kind, id, ok));
    } finally {
      setBusy(null);
    }
  };

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: C.pBg }} edges={['top', 'left', 'right']}>
      <ScrollView
        contentContainerStyle={[s.screen, { gap: 14 }]}
        refreshControl={<RefreshControl refreshing={pulling} onRefresh={async () => { setPulling(true); await refresh(); setPulling(false); }} />}
      >
        <View style={[s.row, { justifyContent: 'space-between' }]}>
          <View>
            <Text style={[s.h1, { color: C.pText }]}>Parent mode</Text>
            <Text style={[s.muted, { color: C.pMuted }]}>
              {snap.childName}: Level {stats.level} · {stats.xp.toLocaleString('en-US')} XP · {stats.coins.toLocaleString('en-US')} coins
            </Text>
          </View>
          <Pressable accessibilityRole="button" accessibilityLabel="Sign out" onPress={signOut} style={{ padding: 10 }}>
            <Icon name="logout" color={C.pText} />
          </Pressable>
        </View>

        <View style={{ flexDirection: 'row', gap: 10 }}>
          <Stat value={String(week.length)} label="quizzes this week" />
          <Stat value={avg === null ? '-' : `${avg}%`} label="average score" />
          <Stat value={String(fitWeek)} label="fitness approved" />
        </View>
        <Text style={[s.muted, { color: C.pMuted }]}>
          {weakest.map((w) => `${w.subj} ${w.pct === null ? 'no data' : `${w.pct}%`}`).join(' · ')}
          {stats.streak ? ` · ${stats.streak}-day streak` : ''}
        </Text>

        <View style={[s.row, { justifyContent: 'space-between' }]}>
          <Text style={[s.h2, { color: C.pText }]}>Waiting for approval</Text>
          <Text style={[s.muted, { color: C.pMuted }]}>{pending.length} item{pending.length === 1 ? '' : 's'}</Text>
        </View>
        {pending.length === 0 ? <Text style={[s.muted, { color: C.pMuted }]}>Nothing to approve.</Text> : null}
        {pending.map((p) => (
          <View key={p.id} style={{ backgroundColor: C.pCard, borderWidth: 1, borderColor: C.pLine, borderRadius: 8, padding: 14, gap: 10 }}>
            <View style={{ gap: 2 }}>
              <Text style={{ fontFamily: F.bodyBold, fontSize: 11, letterSpacing: 1, color: C.pAccent }}>{p.label}</Text>
              <Text style={[s.bodyMd, { color: C.pText }]}>{p.title}</Text>
              <Text style={[s.muted, { color: C.pMuted }]}>{p.detail}</Text>
            </View>
            {p.video ? <VideoProof key={p.video} load={() => store.videoUrl(p.video!)} /> : null}
            <View style={{ flexDirection: 'row', gap: 8 }}>
              <Button title="Reject" kind="light" style={{ flex: 1 }} disabled={busy === p.id} onPress={() => review(p.kind, p.id, false)} />
              <Button title="Approve" kind="dark" style={{ flex: 1 }} busy={busy === p.id} onPress={() => review(p.kind, p.id, true)} />
            </View>
          </View>
        ))}

        <Text style={[s.h2, { color: C.pText }]}>Recent activity</Text>
        {[...snap.attempts].sort((a, b) => b.createdAt.localeCompare(a.createdAt)).slice(0, 5).map((a) => (
          <Text key={a.id} style={[s.muted, { color: C.pMuted }]}>
            {new Date(a.createdAt).toLocaleDateString('en-GB')} · {a.subject} {shortTopic(a.topic)}: {a.correct}/{a.total}
          </Text>
        ))}
        {snap.attempts.length === 0 ? <Text style={[s.muted, { color: C.pMuted }]}>No quizzes yet.</Text> : null}

        <Button title="Manage challenges and rewards" kind="dark" onPress={() => router.push('/parent/manage')} />
        <Button title="Question bank and answer key" kind="light" onPress={() => router.push('/parent/questions')} />
        {demo ? (
          <Text style={[s.muted, { color: C.pMuted }]}>Demo mode: data stays on this phone. Sign out and sign in as Ezy to try the child side.</Text>
        ) : null}
      </ScrollView>
    </SafeAreaView>
  );
}

function Stat({ value, label }: { value: string; label: string }) {
  return (
    <View style={{ flex: 1, backgroundColor: C.pCard, borderWidth: 1, borderColor: C.pLine, borderRadius: 8, padding: 12 }}>
      <Text style={{ fontFamily: F.head, fontSize: 22, color: C.pText }}>{value}</Text>
      <Text style={{ fontFamily: F.body, fontSize: 12, color: C.pMuted }}>{label}</Text>
    </View>
  );
}
