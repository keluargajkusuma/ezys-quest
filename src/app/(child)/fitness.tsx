import { useCallback } from 'react';
import { Pressable, Text, View } from 'react-native';
import { router, useFocusEffect } from 'expo-router';
import { useSignedIn } from '@/lib/AppContext';
import { dayKey, formatValue } from '@/lib/rules';
import { FITNESS_COINS, QUEST_SUBJECTS, weeklyQuests } from '@/lib/weekly';
import { Bar, Card, H2, Label, Muted, Screen, s } from '@/components/ui';
import { Icon } from '@/components/Icon';
import { C } from '@/lib/theme';
import { KIND_LABEL } from '@/components/kinds';


const STATUS = { pending: 'Waiting for approval', approved: 'Approved', rejected: 'Rejected' } as const;

export default function Fitness() {
  const { snap, refresh } = useSignedIn();
  useFocusEffect(useCallback(() => { refresh(); }, [refresh]));
  const today = dayKey(new Date());
  const recent = [...snap.submissions].reverse().slice(0, 8);
  const week = weeklyQuests(snap, QUEST_SUBJECTS).fitness;

  return (
    <Screen>
      <Text style={s.h1}>Fitness challenges</Text>
      <Muted>Do it, log your result, then a parent approves it. XP and coins arrive after approval.</Muted>
      <Card style={{ gap: 8 }}>
        <View style={[s.row, { justifyContent: 'space-between' }]}>
          <Text style={s.bodyMd}>Fitness quest this week</Text>
          <Muted>{week.reached} of {week.total} targets</Muted>
        </View>
        <Bar ratio={week.ratio} height={8} color={C.fire} />
        <Muted>
          Everything you do in a week adds up. A full weekly target pays +{FITNESS_COINS} coins, half of it pays half. Every challenge counts, and every approved session gives XP. One full target finishes this quest.
          {week.pending ? ` ${week.pending} waiting for approval.` : ''}
        </Muted>
      </Card>
      {snap.challenges.filter((c) => c.active).map((c) => {
        const k = KIND_LABEL[c.kind];
        const done = week.byChallenge.get(c.id);
        const todays = snap.submissions.filter((x) => x.challengeId === c.id && dayKey(x.createdAt) === today && x.status !== 'rejected');
        return (
          <Pressable key={c.id} accessibilityRole="button" onPress={() => router.push({ pathname: '/challenge/[id]', params: { id: c.id } })}>
            <Card style={[s.row, { padding: 14 }]}>
              <View style={{ width: 52, height: 52, borderRadius: 6, backgroundColor: C.line, alignItems: 'center', justifyContent: 'center' }}>
                <Icon name={k.icon} size={26} color={k.color} />
              </View>
              <View style={{ flex: 1, gap: 2 }}>
                <Label color={k.color}>{k.label}</Label>
                <Text style={s.bodyMd}>{c.title}</Text>
                <Muted>{formatValue(c.kind, done?.total ?? 0)} of {formatValue(c.kind, c.target)} this week · +{c.xp} XP</Muted>
                <Bar ratio={done?.share ?? 0} height={6} color={k.color} />
              </View>
              {todays.length ? <Label>TODAY ✓</Label> : <Icon name="chevron" size={18} color={C.muted} />}
            </Card>
          </Pressable>
        );
      })}

      <H2>History</H2>
      {recent.length === 0 ? <Muted>No challenges sent yet.</Muted> : null}
      {recent.map((x) => {
        const c = snap.challenges.find((y) => y.id === x.challengeId);
        const color = x.status === 'approved' ? C.cyan : x.status === 'rejected' ? C.danger : C.amber;
        return (
          <Card key={x.id} dim style={{ padding: 12, gap: 4 }}>
            <Text style={s.bodyMd}>{c?.title ?? 'Challenge'} · {c ? formatValue(c.kind, x.value) : x.value}</Text>
            <Muted style={{ color }}>{STATUS[x.status]} · {new Date(x.createdAt).toLocaleDateString('en-GB')}</Muted>
          </Card>
        );
      })}
    </Screen>
  );
}
