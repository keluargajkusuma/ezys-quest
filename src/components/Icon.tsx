import Svg, { Circle, Path } from 'react-native-svg';

export type IconName =
  | 'home' | 'book' | 'dumbbell' | 'gift' | 'user' | 'coin' | 'flame' | 'check' | 'chevron' | 'back'
  | 'clock' | 'run' | 'plus' | 'minus' | 'logout' | 'shield' | 'sigma' | 'flask';

export function Icon({ name, size = 22, color = '#EEF2F6', stroke = 2 }: { name: IconName; size?: number; color?: string; stroke?: number }) {
  const p = { stroke: color, strokeWidth: stroke, fill: 'none', strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const };
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" accessibilityElementsHidden importantForAccessibility="no">
      {name === 'sigma' && <Path d="M17 5H7l6 7-6 7h10" {...p} />}
      {name === 'flask' && <Path d="M9 3h6M10 3v6l-5 9a2 2 0 002 3h10a2 2 0 002-3l-5-9V3M7.5 15h9" {...p} />}
      {name === 'home' && <Path d="M4 11l8-7 8 7v9H4z" {...p} />}
      {name === 'book' && <Path d="M5 4h14v16l-7-4-7 4z" {...p} />}
      {name === 'dumbbell' && <Path d="M6 8v8M18 8v8M3 10v4M21 10v4M6 12h12" {...p} />}
      {name === 'gift' && <Path d="M4 9h16v11H4zM3 5h18v4H3zM12 5v15" {...p} />}
      {name === 'user' && (<><Circle cx={12} cy={8} r={4} {...p} /><Path d="M4 21c1-4 4-6 8-6s7 2 8 6" {...p} /></>)}
      {name === 'coin' && (<><Circle cx={12} cy={12} r={9} {...p} /><Path d="M12 7v10M9 9.5h4.5a2 2 0 010 4H10" {...p} /></>)}
      {name === 'flame' && <Path d="M12 3c1 4 5 5.5 5 10a5 5 0 01-10 0c0-2.5 1.5-4 2.5-5 .5 2 1.5 3 2.5 3 0-3-1-5 0-8z" {...p} />}
      {name === 'check' && <Path d="M5 12l5 5 9-10" {...p} />}
      {name === 'chevron' && <Path d="M9 6l6 6-6 6" {...p} />}
      {name === 'back' && <Path d="M15 6l-6 6 6 6" {...p} />}
      {name === 'clock' && (<><Circle cx={12} cy={12} r={9} {...p} /><Path d="M12 7v5l3 2" {...p} /></>)}
      {name === 'run' && (<><Circle cx={14} cy={4.5} r={1.8} {...p} /><Path d="M8 21l3-6 3 2v4M7 11l3-3 4 1 2 3h3M11 15l-2-3" {...p} /></>)}
      {name === 'plus' && <Path d="M12 5v14M5 12h14" {...p} />}
      {name === 'minus' && <Path d="M5 12h14" {...p} />}
      {name === 'logout' && <Path d="M15 4h4v16h-4M10 8l-4 4 4 4M6 12h10" {...p} />}
      {name === 'shield' && (<><Path d="M12 3l7 3v5c0 4.5-3 8-7 10-4-2-7-5.5-7-10V6l7-3z" {...p} /><Path d="M9 12l2 2 4-4" {...p} /></>)}
    </Svg>
  );
}

/** The hero avatar from the mockup: spiky hair, sharp jaw. */
export function Avatar({ size = 48 }: { size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 48 48" accessibilityLabel="Ezy avatar">
      <Path d="M12 22l3-12 6 4 4-8 4 7 6-4 2 13z" fill="#2DE2FF" />
      <Path d="M14 20h20v9l-5 9h-10l-5-9z" fill="#C9D3DD" />
      <Path d="M19 38l5 4 5-4z" fill="#9AA6B5" />
      <Path d="M17 26h5M26 26h5" stroke="#0A0C10" strokeWidth={2.4} />
      <Path d="M21 33h6" stroke="#0A0C10" strokeWidth={1.6} />
    </Svg>
  );
}
