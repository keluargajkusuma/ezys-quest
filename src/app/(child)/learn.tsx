import { SubjectIcon } from '@/components/SubjectIcon';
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
      <Text style={s.h1}>Practice</Text>
      <Muted>Practise any topic as often as you like for XP. Coins come from your weekly quests on Home: 40 questions per subject, 4 coins for a right first try, then 2, then 1. Score 80% or more on the first try to clear a topic.</Muted>
      {SUBJECTS.map((subj) => (
        <View key={subj} style={{ gap: 10 }}>
          <View style={[s.row, { gap: 10 }]}>
            <SubjectIcon subject={subj} size={30} />
            <H2>{subj}</H2>
          </View>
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
                    <Muted>{n} questions · {tries.length ? `best score ${best}%` : 'not tried yet'}</Muted>
                  </View>
                  {best >= 80 ? <Label>CLEARED</Label> : <Icon name="chevron" size={18} color={C.muted} />}
                </Card>
              </Pressable>
            );
          })}
        </View>
      ))}
      <Text style={{ fontFamily: F.body, fontSize: 12, color: C.muted }}>
        Original questions that follow the Cambridge Lower Secondary Stage 8 framework. Some Maths and Science questions are from Stage 9 or IGCSE. They are not official Cambridge questions.
      </Text>
    </Screen>
  );
}
