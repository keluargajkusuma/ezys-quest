import { feel } from '@/lib/feedback';
import { MixedText } from '@/components/MixedText';
import { useEffect, useMemo, useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { useSignedIn } from '@/lib/AppContext';
import { QUESTIONS, questionsFor, shortTopic } from '@/lib/questions';
import { dayKey, quizBoost, shuffle, skillLevels, skillState } from '@/lib/rules';
import { buildQuiz, dueIds, updateReview } from '@/lib/review';
import { canSkip, nextQuestion, runStarted, skipQuestion, solvedTries, solveQuestion, startRun } from '@/lib/quizRun';
import { loadReview, saveReview } from '@/lib/reviewStore';
import { clearRun, loadRun, saveRun } from '@/lib/quizStore';
import { dayName, shiftDay } from '@/lib/days';
import { COIN_STEPS, QUEST_QUESTIONS, questQuestions, questSpan, questWeek, STAGES, stageQuestions, stageReward, stepFor, weeklyQuests, XP_STEPS, QUEST_SUBJECTS } from '@/lib/weekly';
import { EAGLE_REMOVES, EAGLE_USES, SECOND_RETRIES } from '@/lib/items';
import { Button, Card, Muted, Screen, TopBar, s } from '@/components/ui';
import { C, F } from '@/lib/theme';

/** Route: /quiz/<topic> for a practice quiz (XP only), /quiz/quest:<Subject> for the next weekly quest stage. */
export default function Quiz() {
  const { topic: param } = useLocalSearchParams<{ topic: string }>();
  const { snap, act } = useSignedIn();
  // Everything about this run is fixed when the quiz opens. An unfinished run carries on where Ezy left it.
  const [run] = useState(() => {
    const raw = param ?? '';
    if (raw.startsWith('quest:')) {
      const subject = raw.slice(6);
      const week = questWeek(dayKey(new Date()));
      const done = weeklyQuests(snap, QUEST_SUBJECTS).subjects.find((x) => x.subject === subject)?.stages ?? 0;
      const stage = done + 1;
      const saved = loadRun(snap.childId, raw, week, stage);
      const pool = stage <= STAGES ? stageQuestions(questQuestions(QUESTIONS, subject, week, snap.childId), stage) : [];
      return {
        quest: true as const,
        subject,
        week,
        stage,
        saved,
        questions: saved?.questions ?? buildQuiz(pool, [], Math.random, pool.length),
      };
    }
    const saved = loadRun(snap.childId, raw);
    const questions = saved?.questions ?? buildQuiz(questionsFor(raw), dueIds(loadReview(snap.childId), raw));
    return {
      quest: false as const,
      subject: questions[0]?.subject ?? '',
      week: null,
      stage: null,
      saved,
      questions,
    };
  });
  const { questions, saved } = run;
  const [order, setOrder] = useState(() => saved?.order ?? startRun(questions.length));
  // Kept per question, so skipping does not undo wrong answers or give Eagle Eye back.
  const [wrongBy, setWrongBy] = useState<Record<number, number[]>>(saved?.wrongBy ?? {});
  const [hiddenBy, setHiddenBy] = useState<Record<number, number[]>>(saved?.hiddenBy ?? {});
  const i = order.queue[0] ?? 0;
  const wrong = wrongBy[i] ?? [];
  const hidden = hiddenBy[i] ?? [];
  const solved = order.tries[i] != null;
  const tries = useMemo(() => solvedTries(order), [order]);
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
  const freeRetries = run.quest && lv.second ? SECOND_RETRIES[lv.second - 1] : 0;
  const [eagleUsed, setEagleUsed] = useState(saved?.eagleUsed ?? 0);
  const reward = useMemo(() => stageReward(tries, freeRetries, run.quest), [tries, freeRetries, run.quest]);

  // Autosave after every answer, skip and Eagle Eye, so going back or closing the app keeps wrong answers too.
  useEffect(() => {
    const now = { week: run.week, stage: run.stage, questions, order, wrongBy, hiddenBy, eagleUsed };
    if (runStarted(now)) saveRun(snap.childId, param ?? '', now);
  }, [run, questions, order, wrongBy, hiddenBy, eagleUsed, snap.childId, param]);

  if (run.quest && run.stage > STAGES) {
    return (
      <Screen>
        <TopBar title={`${run.subject} quest`} sub="This week" />
        <Card>
          <Text style={[s.bodyMd, { fontFamily: F.head }]}>All {STAGES} stages done this week</Text>
          <Muted>
            Great work. A new {run.subject} quest with {QUEST_QUESTIONS} new questions starts on {dayName(shiftDay(questSpan(run.week).end, 1))}. You can still practise any topic in Quests for XP.
          </Muted>
        </Card>
        <Button title="Back to home" onPress={() => router.dismissTo('/home')} />
      </Screen>
    );
  }

  if (!questions.length) {
    return (
      <Screen>
        <TopBar title="Quiz" />
        <Muted>This topic has no questions yet.</Muted>
      </Screen>
    );
  }

  const q = questions[i];
  const back = order.skipped.includes(i);
  const total = questions.length;
  const subject = q.subject;
  const attempt = wrong.length + 1;
  // Second Chance turns this question's second try into a full-reward try while free retries are left.
  const usedFree = tries.filter((t) => t === 2).length;
  const free = attempt === 2 && usedFree < freeRetries;
  const nowCoins = run.quest ? stepFor(COIN_STEPS, free ? 1 : attempt) : 0;
  const nowXp = stepFor(XP_STEPS, free ? 1 : attempt);

  const pick = (idx: number) => {
    if (solved || hidden.includes(idx) || wrong.includes(idx)) return;
    if (idx === q.answerIndex) {
      feel.correct();
      setOrder((o) => solveQuestion(o, attempt));
    } else {
      feel.wrong();
      setWrongBy((w) => ({ ...w, [i]: [...wrong, idx] }));
    }
  };

  const finish = async (all: number[]) => {
    setSaving(true);
    setError(null);
    try {
      const r = stageReward(all, freeRetries, run.quest);
      if (!run.quest) {
        saveReview(
          snap.childId,
          updateReview(
            loadReview(snap.childId),
            questions.map((x, k) => ({ q: x, right: all[k] === 1 })),
          ),
        );
      }
      await act(async (st) => {
        await st.recordQuiz({
          subject,
          topic: run.quest ? `Weekly quest · Stage ${run.stage}` : param!,
          correct: r.firstTry,
          total,
          xp: r.xp,
          coins: r.coins,
          questWeek: run.week,
          stage: run.stage,
        });
        clearRun(snap.childId, param ?? '');
      });
      setDone(true);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setSaving(false);
    }
  };

  const next = () => {
    if (order.queue.length > 1) {
      setOrder(nextQuestion);
    } else {
      finish(tries);
    }
  };

  const applyFifty = () => {
    const out = shuffle(q.options.map((_, k) => k).filter((k) => k !== q.answerIndex && !wrong.includes(k)));
    setHiddenBy((h) => ({ ...h, [i]: out.slice(0, eagleRemoves) }));
    setEagleUsed((n) => n + 1);
  };

  if (done) {
    const pct = Math.round((reward.firstTry / total) * 100);
    const boost = quizBoost(levels, dayKey(new Date()), subject, pct >= 80);
    const r = {
      xp: reward.xp + Math.round(reward.xp * boost.xp),
      coins: reward.coins + Math.ceil(reward.coins * boost.coins),
    };
    const more = run.quest && run.stage < STAGES;
    return (
      <Screen>
        <View style={{ alignItems: 'center', gap: 10, marginTop: 40 }}>
          <Text
            style={{
              fontFamily: F.head,
              fontSize: 18,
              color: C.cyan,
              letterSpacing: 2,
            }}
          >
            {run.quest ? `STAGE ${run.stage} OF ${STAGES} COMPLETE` : 'PRACTICE COMPLETE'}
          </Text>
          <Text style={{ fontFamily: F.head, fontSize: 56, color: C.text }}>
            {reward.firstTry}/{total}
          </Text>
          <Muted>right on the first try</Muted>
          {boost.xp > 0 || (run.quest && boost.coins > 0) ? (
            <Muted style={{ color: C.cyan }}>
              Skill bonus: +{Math.round(boost.xp * 100)}% XP
              {run.quest ? `, +${Math.round(boost.coins * 100)}% coins` : ''}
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
        {!run.quest ? <Muted style={{ textAlign: 'center' }}>Practice gives XP only. Coins come from your weekly quests.</Muted> : null}
        {more ? (
          <Button
            title={`Start stage ${run.stage + 1}`}
            onPress={() =>
              router.replace({
                pathname: '/quiz/[topic]',
                params: { topic: `quest:${run.subject}` },
              })
            }
          />
        ) : null}
        <Button title="Back to home" kind={more ? 'ghost' : undefined} onPress={() => router.dismissTo('/home')} />
      </Screen>
    );
  }

  return (
    <Screen>
      <TopBar
        title={run.quest ? `${subject} quest · Stage ${run.stage}` : shortTopic(q.topic)}
        sub={run.quest ? `This week · ${shortTopic(q.topic)}` : subject === 'Arabic' ? 'Arabic · practice' : `${subject} · practice`}
      />
      <View style={{ gap: 8 }}>
        <View style={[s.row, { justifyContent: 'space-between' }]}>
          <Muted>
            Question {i + 1} of {total}
            {back ? ` · skipped earlier, ${order.queue.length} left` : ''}
          </Muted>
          <Muted>{run.quest ? `+${reward.coins} coin${reward.coins === 1 ? '' : 's'} so far` : `+${reward.xp} XP so far`}</Muted>
        </View>
        <View style={{ flexDirection: 'row', gap: 4 }}>
          {questions.map((_, k) => (
            <View
              key={k}
              style={{
                flex: 1,
                height: 8,
                borderRadius: 2,
                backgroundColor: k === i ? C.amber : order.tries[k] != null ? C.cyan : order.skipped.includes(k) ? C.fire : C.line,
              }}
            />
          ))}
        </View>
        {saved ? <Muted>Saved progress: your answers and {run.quest ? 'coins' : 'XP'} carry on from last time.</Muted> : null}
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
        <MixedText
          style={{
            fontFamily: F.head,
            fontSize: 22,
            color: C.text,
            lineHeight: 30,
          }}
        >
          {q.question}
        </MixedText>
      </Card>

      {!solved ? (
        <View
          style={{
            flexDirection: 'row',
            gap: 8,
            flexWrap: 'wrap',
            alignItems: 'center',
          }}
        >
          <View style={[s.pill, { borderWidth: 1, borderColor: C.line }]}>
            <Text style={[s.pillText, { color: C.amber }]}>
              {run.quest ? `This try: +${nowCoins} coin${nowCoins === 1 ? '' : 's'} · +${nowXp} XP` : `This try: +${nowXp} XP`}
            </Text>
          </View>
          {eagleUses > 0 ? (
            <Pressable
              accessibilityRole="button"
              disabled={eagleUsed >= eagleUses || hidden.length > 0}
              onPress={applyFifty}
              style={[
                s.pill,
                {
                  borderWidth: 1,
                  borderColor: C.cyan,
                  opacity: eagleUsed >= eagleUses || hidden.length > 0 ? 0.45 : 1,
                },
              ]}
            >
              <Text style={[s.pillText, { color: C.cyan }]}>
                Eagle Eye {eagleUses - eagleUsed}/{eagleUses}
              </Text>
            </Pressable>
          ) : null}
          {freeRetries > 0 ? (
            <View style={[s.pill, { opacity: usedFree >= freeRetries ? 0.45 : 1 }]}>
              <Text style={[s.pillText, { color: C.amber }]}>
                Second Chance {Math.max(0, freeRetries - usedFree)}/{freeRetries}
              </Text>
            </View>
          ) : null}
        </View>
      ) : null}

      <View style={{ gap: 10 }}>
        {q.options.map((opt, idx) => {
          if (hidden.includes(idx)) return null;
          let bg = C.card;
          let border = C.line;
          if (solved && idx === q.answerIndex) {
            bg = C.cyanDim;
            border = C.cyan;
          } else if (wrong.includes(idx)) {
            bg = C.dangerDim;
            border = C.danger;
          }
          return (
            <Pressable
              key={idx}
              accessibilityRole="button"
              accessibilityState={{ disabled: wrong.includes(idx) }}
              onPress={() => pick(idx)}
              style={[
                s.row,
                {
                  minHeight: 56,
                  padding: 12,
                  borderRadius: 6,
                  borderWidth: 2,
                  backgroundColor: bg,
                  borderColor: border,
                  opacity: wrong.includes(idx) ? 0.6 : 1,
                },
              ]}
            >
              <View
                style={{
                  width: 32,
                  height: 32,
                  borderRadius: 4,
                  backgroundColor: C.bg,
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <Text style={{ fontFamily: F.bodyBold, color: C.text }}>{'ABCD'[idx]}</Text>
              </View>
              <MixedText style={[s.bodyMd, { flex: 1, fontSize: 16 }]}>{opt}</MixedText>
            </Pressable>
          );
        })}
      </View>

      {solved ? (
        <View
          style={{
            borderRadius: 6,
            padding: 14,
            gap: 4,
            backgroundColor: C.cyanDim,
          }}
        >
          <Text style={[s.bodyMd, { fontFamily: F.bodyBold }]}>
            {attempt === 1 ? 'Correct on the first try!' : `Correct after ${attempt} tries.`}
          </Text>
          <MixedText style={[s.body, { fontSize: 14, color: '#D5DCE6' }]} arabicScale={1.25}>
            {q.explanation}
          </MixedText>
        </View>
      ) : wrong.length ? (
        <View
          style={{
            borderRadius: 6,
            padding: 14,
            gap: 4,
            backgroundColor: C.dangerDim,
          }}
        >
          <Text style={[s.bodyMd, { fontFamily: F.bodyBold }]}>Not quite. Try again.</Text>
          <Muted>{run.quest ? 'Each new try is worth less, so think it through.' : 'Keep going until you find it.'}</Muted>
        </View>
      ) : null}
      {error ? <Text style={{ color: C.danger, fontFamily: F.body }}>Could not save: {error}</Text> : null}

      <View style={{ flexDirection: 'row', gap: 10 }}>
        {!solved && canSkip(order) ? (
          <Button title="Skip for now" kind="ghost" onPress={() => setOrder(skipQuestion)} style={{ flex: 1 }} />
        ) : null}
        <Button title={order.queue.length > 1 ? 'Next' : 'Finish'} onPress={next} disabled={!solved} busy={saving} style={{ flex: 1 }} />
      </View>
      {!solved && canSkip(order) ? <Muted style={{ textAlign: 'center' }}>Skipped questions come back at the end.</Muted> : null}
    </Screen>
  );
}
