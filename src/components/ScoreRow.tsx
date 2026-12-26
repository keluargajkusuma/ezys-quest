import { Text, View } from 'react-native';
import { C, F } from '@/lib/theme';

/** A labelled score bar for parent mode. A null score means there are no quizzes yet. */
export function ScoreRow({ label, note, score }: { label: string; note?: string; score: number | null }) {
  const value = score === null ? 'No quizzes' : `${score}%`;
  return (
    <View accessible accessibilityLabel={[label, value, note].filter(Boolean).join(', ')} style={{ gap: 5 }}>
      <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 10 }}>
        <Text style={{ flex: 1, fontFamily: F.bodyMd, fontSize: 14, color: C.pText }}>{label}</Text>
        <Text style={score === null ? { fontFamily: F.body, fontSize: 13, color: C.pMuted } : { fontFamily: F.bodyBold, fontSize: 14, color: C.pText }}>{value}</Text>
      </View>
      <View style={{ height: 8, borderRadius: 4, backgroundColor: C.pLine, overflow: 'hidden' }}>
        <View style={{ width: `${score ?? 0}%`, height: '100%', borderRadius: 4, backgroundColor: C.pOk }} />
      </View>
      {note ? <Text style={{ fontFamily: F.body, fontSize: 12, color: C.pMuted }}>{note}</Text> : null}
    </View>
  );
}
