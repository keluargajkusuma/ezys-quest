import { useMemo, useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { useSignedIn } from '@/lib/AppContext';
import { questionsFor, shortTopic } from '@/lib/questions';
import { owns, quizReward, shuffle, XP_BOOST } from '@/lib/rules';
import { Button, Card, Muted, Screen, TopBar, s } from '@/components/ui';
import { C, F } from '@/lib/theme';

export default function Quiz() {
  const { topic } = useLocalSearchParams<{ topic: string }>();
  const { snap, act } = useSignedIn();
  const questions = useMemo(() => shuffle(questionsFor(topic ?? '')).slice(0, 10), [topic]);
  const [i, setI] = useState(0);
  const [picked, setPicked] = useState<number | null>(null);
  const [correct, setCorrect] = useState(0);
  const [done, setDone] = useState(false);
  const [saving, setSaving] = useState(false);
  const [showPassage, setShowPassage] = useState(true);
  const [error, setError] = useState<string | null>(null);
  // Skills: each ability works once per quiz.
  const hasFifty = owns(snap, 'skill-fifty');
  const hasSecond = owns(snap, 'skill-second');
  const hasXpBoost = owns(snap, 'skill-xp');
  const [fiftyUsed, setFiftyUsed] = useState(false);
  const [secondUsed, setSecondUsed] = useState(false);
  const [hidden, setHidden] = useState<number[]>([]);
  const [firstWrong, setFirstWrong] = useState<number | null>(null);

  if (!questions.length) {
    return (
      <Screen>
        <TopBar title="Kuis" />
        <Muted>Topik ini belum punya soal.</Muted>
      </Screen>
    );
  }

  const q = questions[i];
  const total = questions.length;
  const subject = q.subject;

  const pick = (idx: number) => {
    if (picked !== null || hidden.includes(idx) || idx === firstWrong) return;
    if (idx !== q.answerIndex && hasSecond && !secondUsed) {
      setSecondUsed(true);
      setFirstWrong(idx);
      return;
    }
    setPicked(idx);
    if (idx === q.answerIndex) setCorrect((c) => c + 1);
  };

  const finish = async () => {
    setSaving(true);
    setError(null);
    try {
      await act((st) => st.recordQuiz({ subject, topic: topic!, correct, total, ...quizReward(correct, total) }));
      setDone(true);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setSaving(false);
    }
  };

  const next = () => {
    if (i + 1 < total) {
      setI(i + 1);
      setPicked(null);
      setHidden([]);
      setFirstWrong(null);
    } else {
      finish();
    }
  };

  const applyFifty = () => {
    const wrong = shuffle(q.options.map((_, k) => k).filter((k) => k !== q.answerIndex && k !== firstWrong));
    setHidden(wrong.slice(0, 2));
    setFiftyUsed(true);
  };

  if (done) {
    const base = quizReward(correct, total);
    const r = { ...base, xp: base.xp + (hasXpBoost ? Math.round(base.xp * XP_BOOST) : 0) };
    const pct = Math.round((correct / total) * 100);
    return (
      <Screen>
        <View style={{ alignItems: 'center', gap: 10, marginTop: 40 }}>
          <Text style={{ fontFamily: F.head, fontSize: 18, color: C.cyan, letterSpacing: 2 }}>QUEST SELESAI</Text>
          <Text style={{ fontFamily: F.head, fontSize: 56, color: C.text }}>{correct}/{total}</Text>
          <Muted>{pct >= 80 ? 'Skor 80% ke atas: bonus 20 XP!' : 'Coba lagi untuk dapat bonus di 80%.'}</Muted>
          {hasXpBoost ? <Muted style={{ color: C.cyan }}>Skill Otak Juara aktif: +10% XP</Muted> : null}
        </View>
        <View style={{ flexDirection: 'row', gap: 10 }}>
          <Card style={{ flex: 1, alignItems: 'center' }}>
            <Text style={{ fontFamily: F.head, fontSize: 28, color: C.cyan }}>+{r.xp}</Text>
            <Muted>XP</Muted>
          </Card>
          <Card style={{ flex: 1, alignItems: 'center' }}>
            <Text style={{ fontFamily: F.head, fontSize: 28, color: C.amber }}>+{r.coins}</Text>
            <Muted>koin</Muted>
          </Card>
        </View>
        <Button title="Kembali ke beranda" onPress={() => router.dismissTo('/home')} />
        <Button title="Ulangi kuis" kind="ghost" onPress={() => router.replace({ pathname: '/quiz/[topic]', params: { topic: topic! } })} />
      </Screen>
    );
  }

  const right = picked === q.answerIndex;
  return (
    <Screen>
      <TopBar title={shortTopic(q.topic)} sub={`${subject} · Cambridge Stage 8`} />
      <View style={{ gap: 8 }}>
        <View style={[s.row, { justifyContent: 'space-between' }]}>
          <Muted>Soal {i + 1} dari {total}</Muted>
          <Muted>Benar {correct}</Muted>
        </View>
        <View style={{ flexDirection: 'row', gap: 4 }}>
          {questions.map((_, k) => (
            <View key={k} style={{ flex: 1, height: 8, borderRadius: 2, backgroundColor: k < i ? C.cyan : k === i ? C.amber : C.line }} />
          ))}
        </View>
      </View>

      {q.passage ? (
        <Card dim>
          <Pressable onPress={() => setShowPassage(!showPassage)} accessibilityRole="button">
            <Text style={[s.bodyMd, { color: C.cyan }]}>{showPassage ? 'Sembunyikan teks bacaan' : 'Tampilkan teks bacaan'}</Text>
          </Pressable>
          {showPassage ? <Text style={[s.body, { lineHeight: 22 }]}>{q.passage}</Text> : null}
        </Card>
      ) : null}

      <Card style={{ paddingVertical: 22 }}>
        <Text style={{ fontFamily: F.head, fontSize: 22, color: C.text, lineHeight: 30 }}>{q.question}</Text>
      </Card>

      {(hasFifty || hasSecond) && picked === null ? (
        <View style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap' }}>
          {hasFifty ? (
            <Pressable
              accessibilityRole="button"
              disabled={fiftyUsed}
              onPress={applyFifty}
              style={[s.pill, { borderWidth: 1, borderColor: fiftyUsed ? C.line : C.cyan, opacity: fiftyUsed ? 0.45 : 1 }]}
            >
              <Text style={[s.pillText, { color: C.cyan }]}>{fiftyUsed ? 'Mata Elang terpakai' : 'Pakai Mata Elang'}</Text>
            </Pressable>
          ) : null}
          {hasSecond ? (
            <View style={[s.pill, { opacity: secondUsed ? 0.45 : 1 }]}>
              <Text style={[s.pillText, { color: C.amber }]}>{secondUsed ? 'Kesempatan Kedua terpakai' : 'Kesempatan Kedua siap'}</Text>
            </View>
          ) : null}
        </View>
      ) : null}

      {firstWrong !== null && picked === null ? (
        <View style={{ borderRadius: 6, padding: 12, backgroundColor: C.amberDim }}>
          <Text style={[s.bodyMd, { color: C.amber }]}>Kesempatan Kedua! Jawaban {'ABCD'[firstWrong]} salah, coba sekali lagi.</Text>
        </View>
      ) : null}

      <View style={{ gap: 10 }}>
        {q.options.map((opt, idx) => {
          if (hidden.includes(idx)) return null;
          let bg = C.card;
          let border = C.line;
          if (picked !== null && idx === q.answerIndex) { bg = C.cyanDim; border = C.cyan; }
          else if (picked === idx || firstWrong === idx) { bg = C.dangerDim; border = C.danger; }
          return (
            <Pressable
              key={idx}
              accessibilityRole="button"
              accessibilityState={{ selected: picked === idx }}
              onPress={() => pick(idx)}
              style={[s.row, { minHeight: 56, padding: 12, borderRadius: 6, borderWidth: 2, backgroundColor: bg, borderColor: border }]}
            >
              <View style={{ width: 32, height: 32, borderRadius: 4, backgroundColor: C.bg, alignItems: 'center', justifyContent: 'center' }}>
                <Text style={{ fontFamily: F.bodyBold, color: C.text }}>{'ABCD'[idx]}</Text>
              </View>
              <Text style={[s.bodyMd, { flex: 1, fontSize: 16 }]}>{opt}</Text>
            </Pressable>
          );
        })}
      </View>

      {picked !== null ? (
        <View style={{ borderRadius: 6, padding: 14, gap: 4, backgroundColor: right ? C.cyanDim : C.dangerDim }}>
          <Text style={[s.bodyMd, { fontFamily: F.bodyBold }]}>
            {right ? 'Benar! +10 XP, +1 koin' : `Belum tepat. Jawabannya ${'ABCD'[q.answerIndex]}.`}
          </Text>
          <Text style={[s.body, { fontSize: 14, color: '#D5DCE6' }]}>{q.explanation}</Text>
        </View>
      ) : null}
      {error ? <Text style={{ color: C.danger, fontFamily: F.body }}>Gagal menyimpan: {error}</Text> : null}

      <Button title={i + 1 < total ? 'Lanjut' : 'Selesai'} onPress={next} disabled={picked === null} busy={saving} />
    </Screen>
  );
}
