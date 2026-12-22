import { Text, View } from 'react-native';
import { Icon } from './Icon';
import { F } from '@/lib/theme';

export const SUBJECT_COLOR: Record<string, string> = {
  Maths: '#2DE2FF',
  Science: '#3DDC97',
  English: '#FFB020',
  Arabic: '#B388FF',
};

/** A small coloured tile for a subject: Σ for Maths, a flask for Science, Aa for English, ع for Arabic. */
export function SubjectIcon({ subject, size = 42 }: { subject: string; size?: number }) {
  const color = SUBJECT_COLOR[subject] ?? '#9AA6B5';
  const inner = Math.round(size * 0.52);
  return (
    <View style={{ width: size, height: size, borderRadius: 4, backgroundColor: color + '22', borderWidth: 1, borderColor: color + '66', alignItems: 'center', justifyContent: 'center' }}>
      {subject === 'Maths' ? <Icon name="sigma" size={inner} color={color} stroke={2.4} /> : null}
      {subject === 'Science' ? <Icon name="flask" size={inner} color={color} /> : null}
      {subject === 'English' ? <Text style={{ fontFamily: F.head, fontSize: inner * 0.85, color }}>Aa</Text> : null}
      {subject === 'Arabic' ? <Text style={{ fontSize: inner, color, lineHeight: inner * 1.5, fontWeight: '700' }}>ع</Text> : null}
    </View>
  );
}
