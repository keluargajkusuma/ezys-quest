import { useCallback, useEffect, useState } from 'react';
import { Pressable, RefreshControl, ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router, useFocusEffect } from 'expo-router';
import { useSignedIn } from '@/lib/AppContext';
import { formatValue } from '@/lib/rules';
import { QUEST_SUBJECTS, weeklyQuests } from '@/lib/weekly';
import { dayKey, dayName, shiftDay } from '@/lib/days';
import { GAME_START, isTrial, TRIAL_END } from '@/lib/season';
import { SUBJECTS, shortTopic, topicName } from '@/lib/questions';
import { PRACTICE_BELOW, inLastDays, scoreOf, topicStats } from '@/lib/progress';
import { Button, s } from '@/components/ui';
import { Icon } from '@/components/Icon';
import { ScoreRow } from '@/components/ScoreRow';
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
  const avg = scoreOf(week);
  const quests = weeklyQuests(snap, QUEST_SUBJECTS);
  const today = dayKey(new Date());
  const braceWeek = Array.from({ length: quests.brace.goal }, (_, k) => {
    const day = shiftDay(quests.start, k);
    return { day, label: 'SMTWTFS'[new Date(`${day}T12:00:00`).getDay()], worn: snap.braceDays.includes(day), future: day > today };
  });
  const fitWeek = snap.submissions.filter((x) => x.status === 'approved' && new Date(x.createdAt).getTime() >= since).length;

  const month = inLastDays(snap.attempts, 30);
  const practice = topicStats(month).filter((x) => x.score < PRACTICE_BELOW).slice(0, 3);

  const pending = [
    ...snap.submissions.filter((x) => x.status === 'pending').map((x) => {
      const c = snap.challenges.find((y) => y.id === x.challengeId);
      return {
        kind: 'submission' as const, id: x.id, createdAt: x.createdAt, label: x.videoPath ? 'FITNESS CHALLENGE · VIDEO' : 'FITNESS CHALLENGE',
        video: x.videoPath ?? null,
        title: `${c?.title ?? 'Challenge'}: ${c ? formatValue(c.kind, x.value) : x.value}`,
        detail: `${new Date(x.createdAt).toLocaleString('en-GB', { dateStyle: 'medium', timeStyle: 'short' })}${c ? ` · target ${formatValue(c.kind, c.target)} · +${c.xp} XP` : ''}`,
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
          <View style={{ flex: 1 }}>
            <Text style={[s.h1, { color: C.pText }]}>Parent mode</Text>
            <Text style={[s.muted, { color: C.pMuted }]}>
              {snap.childName}: Level {stats.level} · {stats.xp.toLocaleString('en-US')} XP · {stats.coins.toLocaleString('en-US')} coins
              {stats.streak ? ` · ${stats.streak}-day streak` : ''}
            </Text>
          </View>
          <Pressable accessibilityRole="button" accessibilityLabel="Sign out" onPress={signOut} style={{ padding: 10 }}>
            <Icon name="logout" color={C.pText} />
          </Pressable>
        </View>

        <View style={{ flexDirection: 'row', gap: 10 }}>
          <Stat value={String(week.length)} label="quizzes, last 7 days" />
          <Stat value={avg === null ? '-' : `${avg}%`} label="average, last 7 days" />
          <Stat value={String(fitWeek)} label="fitness, last 7 days" />
        </View>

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

        <Text style={[s.h2, { color: C.pText }]}>This week</Text>
        {isTrial() ? <Text style={[s.muted, { color: C.pMuted }]}>Trial until {dayName(TRIAL_END)}. From {dayName(GAME_START)} everything counts from zero.</Text> : null}
        {quests.start === GAME_START ? <Text style={[s.muted, { color: C.pMuted }]}>The first quests run from {dayName(quests.start)} to {dayName(quests.end)}.</Text> : null}
        <View style={{ backgroundColor: C.pCard, borderWidth: 1, borderColor: C.pLine, borderRadius: 8, padding: 14, gap: 8 }}>
          {quests.subjects.map((x) => (
            <Text key={x.subject} style={[s.muted, { color: C.pMuted }]}>{x.subject}: {x.stages * 10} of 30 questions</Text>
          ))}
          <Text style={[s.muted, { color: C.pMuted }]}>Fitness: {quests.fitness.approved} of 5 sessions approved</Text>
          <Text style={[s.bodyMd, { color: C.pText }]}>Myobrace: {quests.brace.days} of {quests.brace.goal} days</Text>
          <View style={{ flexDirection: 'row', gap: 6 }}>
            {braceWeek.map((d) => (
              <View key={d.day} style={{ flex: 1, alignItems: 'center', gap: 2 }}>
                <Text style={[s.muted, { color: C.pMuted, fontSize: 12 }]}>{d.label}</Text>
                <Text style={{ color: d.worn ? C.cyan : C.pMuted, fontSize: 16 }}>{d.worn ? '✓' : d.future ? '·' : '✕'}</Text>
              </View>
            ))}
          </View>
        </View>

        <Text style={[s.h2, { color: C.pText }]}>{snap.childName}{"'s results"}</Text>
        <View style={{ backgroundColor: C.pCard, borderWidth: 1, borderColor: C.pLine, borderRadius: 8, padding: 14, gap: 12 }}>
          <Text style={[s.muted, { color: C.pMuted }]}>Average score by subject, last 30 days</Text>
          {SUBJECTS.map((x) => <ScoreRow key={x} label={x} score={scoreOf(month.filter((a) => a.subject === x))} />)}
          {practice.length ? (
            <View style={{ gap: 4 }}>
              <Text style={[s.bodyMd, { color: C.pText }]}>Needs practice</Text>
              {practice.map((x) => (
                <Text key={x.topic} style={[s.muted, { color: C.pMuted }]}>{x.subject} · {topicName(x.topic)}: {x.score}%</Text>
              ))}
            </View>
          ) : null}
          <Button title="See all results" kind="light" onPress={() => router.push('/parent/stats')} />
        </View>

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
