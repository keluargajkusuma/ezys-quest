import { SubjectIcon } from '@/components/SubjectIcon';
import { useCallback, useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { router, useFocusEffect, type Href } from 'expo-router';
import { useSignedIn } from '@/lib/AppContext';
import { XP_PER_LEVEL } from '@/lib/rules';
import { TOPICS, SUBJECTS } from '@/lib/questions';
import { BRACE_COINS, FITNESS_COINS, FITNESS_SESSIONS, QUEST_QUESTIONS, STAGE_SIZE, STAGES, WEEK_BONUS_COINS, weeklyQuests } from '@/lib/weekly';
import { Bar, Button, Card, H2, Label, Muted, Pill, Screen, s } from '@/components/ui';
import { feel } from '@/lib/feedback';
import { Icon, type IconName } from '@/components/Icon';
import { Hero } from '@/components/Hero';
import { BossArt } from '@/components/BossArt';
import { Float } from '@/components/motion';
import { allBattles } from '@/lib/boss';
import { dayName } from '@/lib/days';
import { GAME_START, isTrial, TRIAL_END } from '@/lib/season';
import { C, F } from '@/lib/theme';

export default function Home() {
  const { snap, stats, refresh, signOut, act } = useSignedIn();
  const [braceBusy, setBraceBusy] = useState(false);
  const [braceError, setBraceError] = useState<string | null>(null);
  const wearBrace = async () => {
    setBraceBusy(true);
    setBraceError(null);
    try {
      await act((st) => st.logBrace());
      feel.correct();
    } catch (e) {
      setBraceError(e instanceof Error ? e.message : 'Could not save. Try again.');
    } finally {
      setBraceBusy(false);
    }
  };
  useFocusEffect(useCallback(() => { refresh(); }, [refresh]));
  const q = weeklyQuests(snap, SUBJECTS);
  const left = q.total - q.doneCount;
  const battles = allBattles(snap);
  const boss = battles[battles.length - 1];

  return (
    <Screen>
      <View style={[s.row, { justifyContent: 'space-between' }]}>
        <View style={s.row}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Open profile"
            onPress={() => router.navigate('/profile')}
            style={{ width: 58, height: 58, borderRadius: 6, borderWidth: 2, borderColor: C.cyan, backgroundColor: C.card, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' }}
          >
            <Hero c={snap.character} size={50} mode="portrait" />
          </Pressable>
          <View>
            <Text style={{ fontFamily: F.head, fontSize: 22, color: C.text, letterSpacing: 0.5 }}>{snap.childName.toUpperCase()}</Text>
            <Text style={{ fontFamily: F.bodyBold, fontSize: 12, color: C.cyan, letterSpacing: 1 }}>
              LV {stats.level} · {stats.title.toUpperCase()}
            </Text>
          </View>
        </View>
        <View style={{ flexDirection: 'row', gap: 8 }}>
          <Pill icon="coin" value={stats.coins.toLocaleString('en-US')} color={C.amber} />
          <Pill icon="flame" value={stats.streak} color={C.fire} />
        </View>
      </View>

      <Card style={{ borderWidth: 1, borderColor: '#2DE2FF55' }}>
        <View style={[s.row, { justifyContent: 'space-between' }]}>
          <Text style={[s.bodyMd, { fontFamily: F.head }]}>Next: Level {stats.level + 1}</Text>
          <Muted>{stats.xpInLevel} / {XP_PER_LEVEL} XP</Muted>
        </View>
        <Bar ratio={stats.xpInLevel / XP_PER_LEVEL} height={12} />
        <Muted>
          {left > 0
            ? `${left} weekly quest${left > 1 ? 's' : ''} left, ${q.daysLeft} day${q.daysLeft === 1 ? '' : 's'} to go. Finish them all for +${WEEK_BONUS_COINS} coins.`
            : `Perfect week! +${WEEK_BONUS_COINS} coins bonus earned.`}
        </Muted>
      </Card>

      {isTrial() ? (
        <Card style={{ gap: 4, borderWidth: 1, borderColor: C.amber + '66' }}>
          <Label color={C.amber}>TRIAL UNTIL {dayName(TRIAL_END).toUpperCase()}</Label>
          <Muted>Try everything out! On {dayName(GAME_START)} the real game begins: you start again at level 0 with 0 coins, and your quests count.</Muted>
        </Card>
      ) : null}

      <Pressable accessibilityRole="button" onPress={() => router.push('/boss')}>
        <Card style={[s.row, { borderWidth: 1, borderColor: boss.boss.color + '66' }]}>
          <Float distance={3} duration={1300}>
            <BossArt boss={boss.boss} size={64} defeated={boss.status === 'won'} />
          </Float>
          <View style={{ flex: 1, gap: 4 }}>
            <Text style={{ fontFamily: F.bodyBold, fontSize: 11, letterSpacing: 1, color: boss.boss.color }}>{boss.kind === 'month' ? 'MONTHLY BOSS' : 'WEEKLY BOSS'}</Text>
            <Text style={[s.bodyMd, { fontFamily: F.head }]}>{boss.boss.name}</Text>
            {boss.status === 'fighting' ? (
              <>
                <Bar ratio={boss.bossHp / boss.boss.hp} height={8} color="#FF5A5F" />
                <Muted style={{ fontSize: 12 }}>{boss.bossHp} HP left · your HP {boss.heroHp}</Muted>
              </>
            ) : (
              <Muted style={{ color: boss.status === 'won' ? C.amber : C.danger }}>
                {boss.status === 'won' ? 'Defeated! Chest opened.' : `You were knocked out. A new boss comes ${boss.kind === 'month' ? 'next month' : 'on Monday'}.`}
              </Muted>
            )}
          </View>
          <Icon name="chevron" size={18} color={C.muted} />
        </Card>
      </Pressable>

      <View style={[s.row, { justifyContent: 'space-between' }]}>
        <H2>This week&apos;s quests</H2>
        <Muted>{q.doneCount} of {q.total} done</Muted>
      </View>
      {q.start === GAME_START ? <Muted>Your first quests run from {dayName(q.start)} to {dayName(q.end)}.</Muted> : null}
      {q.subjects.map((t) => (
        <QuestRow
          key={t.subject}
          icon="book"
          subject={t.subject}
          color={C.cyan}
          title={`${t.subject} quest`}
          sub={`${t.stages * STAGE_SIZE} of ${QUEST_QUESTIONS} questions · next: stage ${Math.min(t.stages + 1, STAGES)} of ${STAGES}`}
          ratio={t.stages / STAGES}
          done={t.done}
          href={{ pathname: '/quiz/[topic]', params: { topic: `quest:${t.subject}` } }}
        />
      ))}
      <QuestRow
        icon="dumbbell"
        color={C.fire}
        title="Fitness quest"
        sub={`${q.fitness.approved} of ${FITNESS_SESSIONS} sessions approved${q.fitness.pending ? ` · ${q.fitness.pending} waiting` : ''} · +${FITNESS_COINS} coins each`}
        ratio={q.fitness.approved / FITNESS_SESSIONS}
        done={q.fitness.done}
        href="/fitness"
      />
      <Card style={{ gap: 8, borderWidth: 1, borderColor: q.brace.done ? C.cyan : C.amber + '66' }}>
        <View style={[s.row, { justifyContent: 'space-between' }]}>
          <Label color={C.amber}>SPECIAL QUEST</Label>
          <Muted>{q.brace.days} of {q.brace.goal} days</Muted>
        </View>
        <Text style={s.bodyMd}>Wear my Myobrace</Text>
        <Muted>
          Wear your Myobrace every day, no skipping. Tick it each day you wear it; a missed day can&apos;t be ticked later.
          All {q.brace.goal} days earn +{BRACE_COINS} coins.
        </Muted>
        <View style={{ flexDirection: 'row', gap: 6 }}>
          {Array.from({ length: q.brace.goal }, (_, k) => (
            <View key={k} style={{ flex: 1, height: 8, borderRadius: 2, backgroundColor: k < q.brace.days ? C.amber : C.line }} />
          ))}
        </View>
        {q.brace.done ? (
          <Muted style={{ color: C.cyan }}>Worn every day. Great job!</Muted>
        ) : q.brace.today ? (
          <Muted style={{ color: C.cyan }}>Ticked for today. See you tomorrow!</Muted>
        ) : (
          <Button title="I wore my Myobrace today" onPress={wearBrace} busy={braceBusy} />
        )}
        {braceError ? <Muted style={{ color: C.danger }}>{braceError}</Muted> : null}
      </Card>

      <H2>Subjects</H2>
      <View style={{ flexDirection: 'row', gap: 10 }}>
        {SUBJECTS.map((subj) => {
          const topics = TOPICS.filter((t) => t.subject === subj);
          const cleared = topics.filter((t) => snap.attempts.some((a) => a.topic === t.topic && a.correct / a.total >= 0.8)).length;
          return (
            <Pressable key={subj} onPress={() => router.push('/learn')} style={[s.card, { flex: 1, padding: 12, gap: 8 }]} accessibilityRole="button">
              <SubjectIcon subject={subj} size={30} />
              <Text style={[s.bodyMd, { fontSize: 14 }]}>{subj}</Text>
              <Muted style={{ fontSize: 12 }}>{cleared} of {topics.length} topics</Muted>
              <Bar ratio={cleared / Math.max(topics.length, 1)} height={6} />
            </Pressable>
          );
        })}
      </View>

      <Pressable onPress={signOut} style={[s.row, { alignSelf: 'center', padding: 12 }]} accessibilityRole="button">
        <Icon name="logout" size={18} color={C.muted} />
        <Muted>Sign out</Muted>
      </Pressable>
    </Screen>
  );
}

function QuestRow({ icon, subject, color, title, sub, done, href, ratio }: { icon: IconName; subject?: string; color: string; title: string; sub: string; done: boolean; href: Href; ratio?: number }) {
  return (
    <Pressable
      accessibilityRole="button"
      onPress={() => router.push(href)}
      style={({ pressed }) => [s.card, s.row, { padding: 12, opacity: pressed ? 0.85 : 1 }, done && { backgroundColor: C.cardDim }]}
    >
      {subject && !done ? (
        <SubjectIcon subject={subject} />
      ) : (
        <View style={{ width: 42, height: 42, borderRadius: 4, backgroundColor: done ? C.cyanDim : C.line, alignItems: 'center', justifyContent: 'center' }}>
          <Icon name={done ? 'check' : icon} color={done ? C.cyan : color} />
        </View>
      )}
      <View style={{ flex: 1 }}>
        <Text style={[s.bodyMd, done && { color: C.muted, textDecorationLine: 'line-through' }]}>{title}</Text>
        <Muted style={done ? { color: C.cyan } : undefined}>{done ? 'Done' : sub}</Muted>
        {!done && ratio !== undefined ? <View style={{ marginTop: 6 }}><Bar ratio={ratio} height={6} color={color} /></View> : null}
      </View>
      <Icon name="chevron" size={18} color={C.muted} />
    </Pressable>
  );
}
