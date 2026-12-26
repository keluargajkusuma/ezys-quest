import { useMemo, useRef, useState } from 'react';
import { FlatList, Pressable, Switch, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { QUESTION_BANK, SUBJECTS, topicName } from '@/lib/questions';
import { MixedText } from '@/components/MixedText';
import { TopBar, s } from '@/components/ui';
import { C, F } from '@/lib/theme';
import type { Question } from '@/lib/types';

const inTopic = (topic: string) => QUESTION_BANK.filter((q) => q.topic === topic);

/** Topics of a subject. Those hidden from Ezy come last. */
const topicsOf = (subject: string) => {
  const topics = [...new Set(QUESTION_BANK.filter((q) => q.subject === subject).map((q) => q.topic))];
  return topics.sort((a, b) => Number(isHidden(a)) - Number(isHidden(b)));
};

const isHidden = (topic: string) => inTopic(topic).every((q) => q.status === 'hidden');

/** Read-only question bank for parents, with an answer key that can be switched off. */
export default function QuestionBank() {
  const [subject, setSubject] = useState<string>(SUBJECTS[0]);
  const [topic, setTopic] = useState(() => topicsOf(SUBJECTS[0])[0]);
  // Maths has many topics, so the list folds away once one is picked.
  const [choosing, setChoosing] = useState(true);
  const [showKey, setShowKey] = useState(true);
  const list = useRef<FlatList<Question>>(null);
  const questions = useMemo(() => inTopic(topic), [topic]);
  const passage = questions[0]?.passage;

  const pickTopic = (t: string) => {
    setTopic(t);
    list.current?.scrollToOffset({ offset: 0, animated: false });
  };

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: C.pBg }} edges={['top', 'left', 'right']}>
      <FlatList
        ref={list}
        data={questions}
        keyExtractor={(q) => q.id}
        extraData={showKey}
        contentContainerStyle={{ padding: 20, paddingBottom: 40, gap: 12 }}
        ListHeaderComponent={
          <View style={{ gap: 14 }}>
            <TopBar title="Question bank" sub="Only visible in parent mode" light />
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
              {SUBJECTS.map((x) => (
                <Chip key={x} label={x} on={x === subject} onPress={() => { setSubject(x); pickTopic(topicsOf(x)[0]); setChoosing(true); }} />
              ))}
            </View>
            <View style={{ gap: 8 }}>
              {topicsOf(subject).filter((t) => choosing || t === topic).map((t) => (
                <Chip key={t} label={topicName(t)} count={inTopic(t).length} note={isHidden(t) ? 'Hidden from Ezy' : undefined} on={t === topic} onPress={() => { pickTopic(t); setChoosing(false); }} />
              ))}
              {choosing ? null : <Chip label="Change topic" on={false} onPress={() => setChoosing(true)} />}
            </View>
            <View style={[box, { flexDirection: 'row', alignItems: 'center' }]}>
              <View style={{ flex: 1 }}>
                <Text style={[s.bodyMd, { color: C.pText }]}>Show answer key</Text>
                <Text style={[s.muted, { color: C.pMuted }]}>{"In Ezy's quiz the options appear in a different order each time."}</Text>
              </View>
              <Switch accessibilityLabel="Show answer key" value={showKey} onValueChange={setShowKey} trackColor={{ true: C.pOk, false: '#C9C2B3' }} />
            </View>
            {passage ? (
              <View style={box}>
                <Text style={[s.bodyMd, { color: C.pText }]}>Reading passage</Text>
                <Text style={[s.body, { color: C.pText, lineHeight: 22 }]}>{passage}</Text>
              </View>
            ) : null}
          </View>
        }
        renderItem={({ item, index }) => <QuestionCard q={item} n={index + 1} showKey={showKey} />}
      />
    </SafeAreaView>
  );
}

const box = { backgroundColor: C.pCard, borderWidth: 1, borderColor: C.pLine, borderRadius: 8, padding: 14, gap: 10 };

function Chip({ label, count, note, on, onPress }: { label: string; count?: number; note?: string; on: boolean; onPress: () => void }) {
  const color = on ? '#FFFFFF' : C.pText;
  return (
    <Pressable accessibilityRole="button" accessibilityState={{ selected: on }} onPress={onPress}
      style={{ minHeight: 44, borderRadius: 6, borderWidth: 1, borderColor: on ? C.pText : C.pLine, backgroundColor: on ? C.pText : C.pCard, paddingHorizontal: 14, paddingVertical: 10, flexDirection: 'row', alignItems: 'center', gap: 10 }}>
      <View style={{ flexShrink: 1, flexGrow: count === undefined ? 0 : 1 }}>
        <Text style={{ fontFamily: F.bodyMd, fontSize: 14, color }}>{label}</Text>
        {note ? <Text style={{ fontFamily: F.body, fontSize: 12, color: on ? '#FFFFFF' : C.pAccent }}>{note}</Text> : null}
      </View>
      {count === undefined ? null : <Text style={{ fontFamily: F.body, fontSize: 13, color }}>{count}</Text>}
    </Pressable>
  );
}

function QuestionCard({ q, n, showKey }: { q: Question; n: number; showKey: boolean }) {
  return (
    <View style={box}>
      <Text style={[s.muted, { color: C.pMuted }]}>{n}. {q.id} · {q.cefr ? `CEFR ${q.cefr}` : `Level ${q.difficulty}`}</Text>
      <MixedText style={{ fontFamily: F.bodyMd, fontSize: 16, lineHeight: 23, color: C.pText }}>{q.question}</MixedText>
      <View style={{ gap: 6 }}>
        {q.options.map((opt, idx) => {
          const key = showKey && idx === q.answerIndex;
          return (
            <View key={idx} accessible accessibilityLabel={`${'ABCD'[idx]}. ${opt}${key ? '. Correct answer' : ''}`}
              style={{ flexDirection: 'row', alignItems: 'center', gap: 10, padding: 10, borderRadius: 6, borderWidth: 1, borderColor: key ? C.pOk : C.pLine, backgroundColor: key ? '#E3F1EE' : C.pCard }}>
              <Text style={{ fontFamily: F.bodyBold, fontSize: 14, color: key ? C.pOk : C.pMuted }}>{'ABCD'[idx]}</Text>
              <MixedText style={{ flex: 1, fontFamily: key ? F.bodyMd : F.body, fontSize: 15, color: C.pText }}>{opt}</MixedText>
              {key ? <Text style={{ fontFamily: F.bodyBold, fontSize: 12, color: C.pOk }}>Answer</Text> : null}
            </View>
          );
        })}
      </View>
      {showKey ? <MixedText style={{ fontFamily: F.body, fontSize: 14, color: C.pMuted }} arabicScale={1.25}>{q.explanation}</MixedText> : null}
    </View>
  );
}
