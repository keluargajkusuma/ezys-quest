import { Text, type StyleProp, type TextStyle } from 'react-native';

const ARABIC = /([\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF\uFB50-\uFDFF\uFE70-\uFEFF]+(?:[\s\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF\uFB50-\uFDFF\uFE70-\uFEFF]*[\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF\uFB50-\uFDFF\uFE70-\uFEFF])?)/;

/**
 * Text that may hold Arabic words. Arabic runs are drawn larger in the system font, which has
 * Arabic glyphs and vowel marks, and are kept in their own direction inside English sentences.
 */
export function MixedText({ children, style, arabicScale = 1.35 }: { children: string; style?: StyleProp<TextStyle>; arabicScale?: number }) {
  if (!ARABIC.test(children)) return <Text style={style}>{children}</Text>;
  const base = (Array.isArray(style) ? Object.assign({}, ...style.flat(Infinity as 1)) : style ?? {}) as TextStyle;
  const size = Math.round((base.fontSize ?? 16) * arabicScale);
  // An English sentence that starts with an Arabic word must still read left to right, so mark it as such.
  const parts = (/[A-Za-z]/.test(children) ? '\u200E' + children : children).split(ARABIC);
  return (
    <Text style={[style, base.lineHeight ? { lineHeight: Math.max(base.lineHeight, size * 1.6) } : { lineHeight: size * 1.6 }]}>
      {parts.map((p, i) =>
        i % 2 === 1 ? (
          <Text key={i} style={{ fontFamily: undefined, fontWeight: '500', fontSize: size }}>{'\u2067' + p + '\u2069'}</Text>
        ) : (
          p
        ),
      )}
    </Text>
  );
}
