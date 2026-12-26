import { useMemo, useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { useSignedIn } from '@/lib/AppContext';
import { PRACTICE_BELOW, inLastDays, scoreOf, topicStats, weeklyStats, type WeekStat } from '@/lib/progress';
import { SUBJECTS, TOPICS, topicName } from '@/lib/questions';
import { ScoreRow } from '@/components/ScoreRow';
import { H2, Screen, TopBar, s } from '@/components/ui';
import { C, F } from '@/lib/theme';

const PERIODS = [
  { label: '7 days', days: 7 },
  { label: '30 days', days: 30 },
  { label: 'All time', days: null },
];
const WEEKS = 8;
const CHART_HEIGHT = 110;

const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;
const dayMonth = (key: string) => `${Number(key.slice(8))}/${Number(key.slice(5, 7))}`;

/** Quiz results in detail, for parents. */
export default function ParentStats() {
  const { snap } = useSignedIn();
  const [period, setPeriod] = useState(PERIODS[1]);
  const [subject, setSubject] = useState<string | null>(null);

  const attempts = useMemo(() => inLastDays(snap.attempts, period.days), [snap.attempts, period]);
  const topics = useMemo(() => topicStats(attempts).filter((t) => !subject || t.subject === subject), [attempts, subject]);
  const weeks = useMemo(
    () => weeklyStats(snap.attempts.filter((a) => !subject || a.subject === subject), WEEKS),
    [snap.attempts, subject],
  );
  const weak = topics.filter((t) => t.score < PRACTICE_BELOW);
  const good = topics.filter((t) => t.score >= PRACTICE_BELOW).reverse();
  const tried = new Set(snap.attempts.map((a) => a.topic));
  const untried = TOPICS.filter((t) => (!subject || t.subject === subject) && !tried.has(t.topic)).length;
  const row = (t: (typeof topics)[number]) => (
    <ScoreRow key={t.topic} label={topicName(t.topic)} score={t.score}
      note={`${t.subject} · ${plural(t.tries, 'quiz', 'quizzes')}${t.tries > 1 ? ` · latest ${t.last}%` : ''}`} />
  );

  return (
    <Screen light>
      <TopBar title={`${snap.childName}'s results`} sub="Share of quiz questions answered correctly" light />

      <View style={{ flexDirection: 'row', gap: 8 }}>
        {PERIODS.map((p) => <Chip key={p.label} label={p.label} on={p === period} onPress={() => setPeriod(p)} />)}
      </View>

      <View style={box}>
        <H2 light>By subject</H2>
        {SUBJECTS.map((x) => {
          const xs = attempts.filter((a) => a.subject === x);
          return <ScoreRow key={x} label={x} score={scoreOf(xs)} note={xs.length ? plural(xs.length, 'quiz', 'quizzes') : undefined} />;
        })}
      </View>

      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
        <Chip label="All subjects" on={subject === null} onPress={() => setSubject(null)} />
        {SUBJECTS.map((x) => <Chip key={x} label={x} on={x === subject} onPress={() => setSubject(x)} />)}
      </View>

      <View style={box}>
        <H2 light>Week by week</H2>
        <Text style={note}>Average score, last {WEEKS} weeks. Dates are Mondays.</Text>
        <WeekChart weeks={weeks} />
      </View>

      <View style={box}>
        <H2 light>Needs practice</H2>
        <Text style={note}>Topics below {PRACTICE_BELOW}%, weakest first</Text>
        {weak.length ? weak.map(row) : <Text style={note}>{topics.length ? 'None in this period.' : 'No quizzes in this period.'}</Text>}
      </View>

      {good.length ? (
        <View style={box}>
          <H2 light>Going well</H2>
          <Text style={note}>Topics at {PRACTICE_BELOW}% or more, strongest first</Text>
          {good.map(row)}
        </View>
      ) : null}

      {untried ? <Text style={note}>{plural(untried, 'topic has', 'topics have')} not been tried yet.</Text> : null}
    </Screen>
  );
}

const box = { backgroundColor: C.pCard, borderWidth: 1, borderColor: C.pLine, borderRadius: 8, padding: 14, gap: 12 };
const note = [s.muted, { color: C.pMuted }];

function Chip({ label, on, onPress }: { label: string; on: boolean; onPress: () => void }) {
  return (
    <Pressable accessibilityRole="button" accessibilityState={{ selected: on }} onPress={onPress}
      style={{ minHeight: 44, justifyContent: 'center', borderRadius: 6, borderWidth: 1, borderColor: on ? C.pText : C.pLine, backgroundColor: on ? C.pText : C.pCard, paddingHorizontal: 14 }}>
      <Text style={{ fontFamily: F.bodyMd, fontSize: 14, color: on ? '#FFFFFF' : C.pText }}>{label}</Text>
    </Pressable>
  );
}

function WeekChart({ weeks }: { weeks: WeekStat[] }) {
  return (
    <View style={{ flexDirection: 'row', gap: 6 }}>
      {weeks.map((w) => (
        <View key={w.start} accessible style={{ flex: 1, alignItems: 'center', gap: 4 }}
          accessibilityLabel={`Week of ${dayMonth(w.start)}: ${w.score === null ? 'no quizzes' : `${w.score}%, ${plural(w.quizzes, 'quiz', 'quizzes')}`}`}>
          <View style={{ height: CHART_HEIGHT + 18, width: '100%', alignItems: 'center', justifyContent: 'flex-end', borderBottomWidth: 1, borderColor: C.pMuted }}>
            <Text style={{ fontFamily: F.bodyMd, fontSize: 11, color: w.score === null ? C.pMuted : C.pText }}>{w.score === null ? '-' : `${w.score}%`}</Text>
            <View style={{ width: '100%', maxWidth: 24, height: ((w.score ?? 0) / 100) * CHART_HEIGHT, backgroundColor: C.pOk, borderTopLeftRadius: 4, borderTopRightRadius: 4 }} />
          </View>
          <Text style={{ fontFamily: F.body, fontSize: 11, color: C.pMuted }}>{dayMonth(w.start)}</Text>
        </View>
      ))}
    </View>
  );
}
