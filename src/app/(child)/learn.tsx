import { Pressable, Text, View } from 'react-native';
import { router } from 'expo-router';
import { useSignedIn } from '@/lib/AppContext';
import { SUBJECTS, TOPICS, questionsFor } from '@/lib/questions';
import { Card, H2, Label, Muted, Screen, s } from '@/components/ui';
import { Icon } from '@/components/Icon';
import { C, F } from '@/lib/theme';

export default function Learn() {
  const { snap } = useSignedIn();
  return (
    <Screen>
      <Text style={s.h1}>Quest pelajaran</Text>
      <Muted>Cambridge Stage 8. Skor 80% ke atas memberi bonus 20 XP dan menandai topik sebagai selesai.</Muted>
      {SUBJECTS.map((subj) => (
        <View key={subj} style={{ gap: 10 }}>
          <H2>{subj}</H2>
          {TOPICS.filter((t) => t.subject === subj).map((t) => {
            const tries = snap.attempts.filter((a) => a.topic === t.topic);
            const best = tries.reduce((m, a) => Math.max(m, Math.round((a.correct / a.total) * 100)), 0);
            const n = questionsFor(t.topic).length;
            return (
              <Pressable
                key={t.topic}
                accessibilityRole="button"
                onPress={() => router.push({ pathname: '/quiz/[topic]', params: { topic: t.topic } })}
              >
                <Card style={[s.row, { padding: 14 }]}>
                  <View style={{ flex: 1, gap: 4 }}>
                    <Text style={s.bodyMd}>{t.topic}</Text>
                    <Muted>{n} soal · {tries.length ? `skor terbaik ${best}%` : 'belum dicoba'}</Muted>
                  </View>
                  {best >= 80 ? <Label>SELESAI</Label> : <Icon name="chevron" size={18} color={C.muted} />}
                </Card>
              </Pressable>
            );
          })}
        </View>
      ))}
      <Text style={{ fontFamily: F.body, fontSize: 12, color: C.muted }}>
        Soal ditulis sendiri mengikuti kerangka Cambridge Lower Secondary Stage 8, bukan soal resmi Cambridge.
      </Text>
    </Screen>
  );
}
