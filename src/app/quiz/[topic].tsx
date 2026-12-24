import { feel } from '@/lib/feedback';
import { MixedText } from '@/components/MixedText';
import { useMemo, useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { useSignedIn } from '@/lib/AppContext';
import { questionsFor, shortTopic } from '@/lib/questions';
import { coinQuizzesLeft, COIN_QUIZZES_PER_DAY, dayKey, quizBoost, quizReward, shuffle, skillLevels, skillState } from '@/lib/rules';
import { buildQuiz, dueIds, updateReview } from '@/lib/review';
import { loadReview, saveReview } from '@/lib/reviewStore';
import type { Question } from '@/lib/types';
import { EAGLE_REMOVES, EAGLE_USES, SECOND_RETRIES } from '@/lib/items';
import { Button, Card, Muted, Screen, TopBar, s } from '@/components/ui';
import { C, F } from '@/lib/theme';

export default function Quiz() {
  const { topic } = useLocalSearchParams<{ topic: string }>();
  const { snap, act } = useSignedIn();
  // Decided when the quiz opens, so finishing it does not change the answer.
  const [paysCoins] = useState(() => coinQuizzesLeft(snap) > 0);
  // Questions missed yesterday or earlier come back first; the rest are random.
  const questions = useMemo(
    () => buildQuiz(questionsFor(topic ?? ''), dueIds(loadReview(snap.childId), topic ?? '')),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [topic],
  );
  const [results, setResults] = useState<{ q: Question; right: boolean }[]>([]);
  const [i, setI] = useState(0);
  const [picked, setPicked] = useState<number | null>(null);
  const [correct, setCorrect] = useState(0);
  const [done, setDone] = useState(false);
  const [saving, setSaving] = useState(false);
  const [showPassage, setShowPassage] = useState(true);
  const [error, setError] = useState<string | null>(null);
  // Skills: how often they work depends on their level right now.
  const [lv] = useState(() => ({
    eagle: skillState(snap, 'eagle').level,
    second: skillState(snap, 'second').level,
  }));
  const [levels] = useState(() => skillLevels(snap));
  const eagleUses = lv.eagle ? EAGLE_USES[lv.eagle - 1] : 0;
  const eagleRemoves = lv.eagle ? EAGLE_REMOVES[lv.eagle - 1] : 0;
  const retries = lv.second ? SECOND_RETRIES[lv.second - 1] : 0;
  const [eagleUsed, setEagleUsed] = useState(0);
  const [retriesUsed, setRetriesUsed] = useState(0);
  const [hidden, setHidden] = useState<number[]>([]);
  const [firstWrong, setFirstWrong] = useState<number | null>(null);

  if (!questions.length) {
    return (
      <Screen>
        <TopBar title="Quiz" />
        <Muted>This topic has no questions yet.</Muted>
      </Screen>
    );
  }

  const q = questions[i];
  const total = questions.length;
  const subject = q.subject;

  const pick = (idx: number) => {
    if (picked !== null || hidden.includes(idx) || idx === firstWrong) return;
    if (idx !== q.answerIndex && firstWrong === null && retriesUsed < retries) {
      feel.wrong();
      setRetriesUsed((n) => n + 1);
      setFirstWrong(idx);
      return;
    }
    setPicked(idx);
    setResults((r) => [...r, { q, right: idx === q.answerIndex }]);
    if (idx === q.answerIndex) {
      feel.correct();
      setCorrect((c) => c + 1);
    } else feel.wrong();
  };

  const finish = async () => {
    setSaving(true);
    setError(null);
    try {
      saveReview(snap.childId, updateReview(loadReview(snap.childId), results));
      await act((st) => st.recordQuiz({ subject, topic: topic!, correct, total, ...quizReward(correct, total), ...(paysCoins ? {} : { coins: 0 }) }));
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
    setHidden(wrong.slice(0, eagleRemoves));
    setEagleUsed((n) => n + 1);
  };

  if (done) {
    const base = quizReward(correct, total);
    const pct = Math.round((correct / total) * 100);
    const boost = quizBoost(levels, dayKey(new Date()), subject, pct >= 80);
    const r = { xp: base.xp + Math.round(base.xp * boost.xp), coins: paysCoins ? base.coins + Math.ceil(base.coins * boost.coins) : 0 };
    return (
      <Screen>
        <View style={{ alignItems: 'center', gap: 10, marginTop: 40 }}>
          <Text style={{ fontFamily: F.head, fontSize: 18, color: C.cyan, letterSpacing: 2 }}>QUEST COMPLETE</Text>
          <Text style={{ fontFamily: F.head, fontSize: 56, color: C.text }}>{correct}/{total}</Text>
          <Muted>{pct >= 80 ? '80% or more: +20 XP bonus!' : 'Score 80% next time to earn the bonus.'}</Muted>
          {boost.xp > 0 || boost.coins > 0 ? (
            <Muted style={{ color: C.cyan }}>
              Skill bonus: +{Math.round(boost.xp * 100)}% XP, +{Math.round(boost.coins * 100)}% coins
            </Muted>
          ) : null}
        </View>
        <View style={{ flexDirection: 'row', gap: 10 }}>
          <Card style={{ flex: 1, alignItems: 'center' }}>
            <Text style={{ fontFamily: F.head, fontSize: 28, color: C.cyan }}>+{r.xp}</Text>
            <Muted>XP</Muted>
          </Card>
          <Card style={{ flex: 1, alignItems: 'center' }}>
            <Text style={{ fontFamily: F.head, fontSize: 28, color: C.amber }}>+{r.coins}</Text>
            <Muted>coins</Muted>
          </Card>
        </View>
        {!paysCoins ? (
          <Muted style={{ textAlign: 'center' }}>
            Only the first {COIN_QUIZZES_PER_DAY} quizzes each day earn coins. Extra practice still earns XP and trains your skills.
          </Muted>
        ) : null}
        <Button title="Back to home" onPress={() => router.dismissTo('/home')} />
      </Screen>
    );
  }

  const right = picked === q.answerIndex;
  return (
    <Screen>
      <TopBar title={shortTopic(q.topic)} sub={subject === 'Arabic' ? 'Arabic · Grade 8' : `${subject} · Cambridge Stage 8`} />
      <View style={{ gap: 8 }}>
        <View style={[s.row, { justifyContent: 'space-between' }]}>
          <Muted>Question {i + 1} of {total}</Muted>
          <Muted>Correct {correct}</Muted>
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
            <Text style={[s.bodyMd, { color: C.cyan }]}>{showPassage ? 'Hide reading passage' : 'Show reading passage'}</Text>
          </Pressable>
          {showPassage ? <Text style={[s.body, { lineHeight: 22 }]}>{q.passage}</Text> : null}
        </Card>
      ) : null}

      <Card style={{ paddingVertical: 22 }}>
        <MixedText style={{ fontFamily: F.head, fontSize: 22, color: C.text, lineHeight: 30 }}>{q.question}</MixedText>
      </Card>

      {(eagleUses > 0 || retries > 0) && picked === null ? (
        <View style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap' }}>
          {eagleUses > 0 ? (
            <Pressable
              accessibilityRole="button"
              disabled={eagleUsed >= eagleUses || hidden.length > 0}
              onPress={applyFifty}
              style={[s.pill, { borderWidth: 1, borderColor: C.cyan, opacity: eagleUsed >= eagleUses || hidden.length > 0 ? 0.45 : 1 }]}
            >
              <Text style={[s.pillText, { color: C.cyan }]}>Eagle Eye {eagleUses - eagleUsed}/{eagleUses}</Text>
            </Pressable>
          ) : null}
          {retries > 0 ? (
            <View style={[s.pill, { opacity: retriesUsed >= retries ? 0.45 : 1 }]}>
              <Text style={[s.pillText, { color: C.amber }]}>Second Chance {retries - retriesUsed}/{retries}</Text>
            </View>
          ) : null}
        </View>
      ) : null}

      {firstWrong !== null && picked === null ? (
        <View style={{ borderRadius: 6, padding: 12, backgroundColor: C.amberDim }}>
          <Text style={[s.bodyMd, { color: C.amber }]}>Second Chance! {'ABCD'[firstWrong]} is wrong. Try once more.</Text>
        </View>
      ) : null}

      <View style={{ gap: 10 }}>
        {q.options.map((opt, idx) => {
          if (hidden.includes(idx)) return null;
          let bg = C.card;
          let border = C.line;
          if (picked !== null && picked === q.answerIndex && idx === q.answerIndex) { bg = C.cyanDim; border = C.cyan; }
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
              <MixedText style={[s.bodyMd, { flex: 1, fontSize: 16 }]}>{opt}</MixedText>
            </Pressable>
          );
        })}
      </View>

      {picked !== null ? (
        <View style={{ borderRadius: 6, padding: 14, gap: 4, backgroundColor: right ? C.cyanDim : C.dangerDim }}>
          <Text style={[s.bodyMd, { fontFamily: F.bodyBold }]}>
            {right ? 'Correct! +10 XP, +1 coin' : 'Not quite.'}
          </Text>
          {right ? (
            <MixedText style={[s.body, { fontSize: 14, color: '#D5DCE6' }]} arabicScale={1.25}>{q.explanation}</MixedText>
          ) : (
            <Muted>This question will come back tomorrow. Get it right then to clear it.</Muted>
          )}
        </View>
      ) : null}
      {error ? <Text style={{ color: C.danger, fontFamily: F.body }}>Could not save: {error}</Text> : null}

      <Button title={i + 1 < total ? 'Next' : 'Finish'} onPress={next} disabled={picked === null} busy={saving} />
    </Screen>
  );
}
