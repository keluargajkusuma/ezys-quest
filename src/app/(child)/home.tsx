import { useCallback } from 'react';
import { Pressable, Text, View } from 'react-native';
import { router, useFocusEffect, type Href } from 'expo-router';
import { useSignedIn } from '@/lib/AppContext';
import { dailyQuests, XP_PER_LEVEL } from '@/lib/rules';
import { TOPICS, shortTopic, SUBJECTS } from '@/lib/questions';
import { Bar, Card, H2, Muted, Pill, Screen, s } from '@/components/ui';
import { Icon, type IconName } from '@/components/Icon';
import { Hero } from '@/components/Hero';
import { C, F } from '@/lib/theme';

export default function Home() {
  const { snap, stats, refresh, signOut } = useSignedIn();
  useFocusEffect(useCallback(() => { refresh(); }, [refresh]));
  const q = dailyQuests(snap, TOPICS);
  const left = q.total - q.doneCount;

  return (
    <Screen>
      <View style={[s.row, { justifyContent: 'space-between' }]}>
        <View style={s.row}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Buka profil"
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
          <Pill icon="coin" value={stats.coins.toLocaleString('id-ID')} color={C.amber} />
          <Pill icon="flame" value={stats.streak} color={C.fire} />
        </View>
      </View>

      <Card style={{ borderWidth: 1, borderColor: '#2DE2FF55' }}>
        <View style={[s.row, { justifyContent: 'space-between' }]}>
          <Text style={[s.bodyMd, { fontFamily: F.head }]}>Menuju Level {stats.level + 1}</Text>
          <Muted>{stats.xpInLevel} / {XP_PER_LEVEL} XP</Muted>
        </View>
        <Bar ratio={stats.xpInLevel / XP_PER_LEVEL} height={12} />
        <Muted>
          {left > 0
            ? `Selesaikan ${left} quest lagi hari ini. Bonus 50 XP kalau 2 kuis dan 1 tantangan fisik disetujui.`
            : 'Semua quest hari ini beres. Mantap!'}
        </Muted>
      </Card>

      <View style={[s.row, { justifyContent: 'space-between' }]}>
        <H2>Quest hari ini</H2>
        <Muted>{q.doneCount} dari {q.total} selesai</Muted>
      </View>
      {q.quizzes.map((t) => (
        <QuestRow
          key={t.topic}
          icon="book"
          color={C.cyan}
          title={`${t.subject}: ${shortTopic(t.topic)}`}
          sub="Kuis 10 soal · sampai +120 XP"
          done={t.done}
          href={{ pathname: '/quiz/[topic]', params: { topic: t.topic } }}
        />
      ))}
      {q.challenge ? (
        <QuestRow
          icon="dumbbell"
          color={C.fire}
          title={q.challenge.title}
          sub={`+${q.challenge.xp} XP · +${q.challenge.coins} koin setelah disetujui`}
          done={q.challenge.done}
          href={{ pathname: '/challenge/[id]', params: { id: q.challenge.id } }}
        />
      ) : null}

      <H2>Dunia pelajaran</H2>
      <View style={{ flexDirection: 'row', gap: 10 }}>
        {SUBJECTS.map((subj) => {
          const topics = TOPICS.filter((t) => t.subject === subj);
          const cleared = topics.filter((t) => snap.attempts.some((a) => a.topic === t.topic && a.correct / a.total >= 0.8)).length;
          return (
            <Pressable key={subj} onPress={() => router.push('/learn')} style={[s.card, { flex: 1, padding: 12, gap: 8 }]} accessibilityRole="button">
              <Text style={[s.bodyMd, { fontSize: 14 }]}>{subj}</Text>
              <Muted style={{ fontSize: 12 }}>{cleared} dari {topics.length} topik</Muted>
              <Bar ratio={cleared / Math.max(topics.length, 1)} height={6} />
            </Pressable>
          );
        })}
      </View>

      <Pressable onPress={signOut} style={[s.row, { alignSelf: 'center', padding: 12 }]} accessibilityRole="button">
        <Icon name="logout" size={18} color={C.muted} />
        <Muted>Keluar</Muted>
      </Pressable>
    </Screen>
  );
}

function QuestRow({ icon, color, title, sub, done, href }: { icon: IconName; color: string; title: string; sub: string; done: boolean; href: Href }) {
  return (
    <Pressable
      accessibilityRole="button"
      onPress={() => router.push(href)}
      style={({ pressed }) => [s.card, s.row, { padding: 12, opacity: pressed ? 0.85 : 1 }, done && { backgroundColor: C.cardDim }]}
    >
      <View style={{ width: 42, height: 42, borderRadius: 4, backgroundColor: done ? C.cyanDim : C.line, alignItems: 'center', justifyContent: 'center' }}>
        <Icon name={done ? 'check' : icon} color={done ? C.cyan : color} />
      </View>
      <View style={{ flex: 1 }}>
        <Text style={[s.bodyMd, done && { color: C.muted, textDecorationLine: 'line-through' }]}>{title}</Text>
        <Muted style={done ? { color: C.cyan } : undefined}>{done ? 'Selesai hari ini' : sub}</Muted>
      </View>
      <Icon name="chevron" size={18} color={C.muted} />
    </Pressable>
  );
}
