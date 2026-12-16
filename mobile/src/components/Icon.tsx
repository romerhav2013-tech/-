import { isRTL } from '@/lib/i18n';
import Svg, { Circle, Ellipse, Path, Rect } from 'react-native-svg';

/** Hand-drawn 24×24 stroke icons (no icon font needed). Direction-aware for RTL. */
export type IconName =
  | 'home' | 'grid' | 'sparkles' | 'chart' | 'user' | 'lock' | 'play' | 'pause' | 'skip' | 'close'
  | 'check' | 'chevron' | 'back' | 'flame' | 'trophy' | 'calendar' | 'settings' | 'bell' | 'video'
  | 'users' | 'target' | 'clock' | 'star' | 'plus' | 'minus' | 'trash' | 'info' | 'shield' | 'undo'
  | 'volume' | 'refresh' | 'mail' | 'paddle' | 'bolt' | 'medal' | 'sunrise' | 'spiral' | 'cpu' | 'cap'
  | 'strength' | 'ball' | 'search' | 'alert' | 'crown' | 'filter' | 'chevronDown';

const P: Record<IconName, string> = {
  home: 'M3 11l9-7 9 7v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z',
  grid: 'M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z',
  sparkles: 'M11 3l1.9 5.1L18 10l-5.1 1.9L11 17l-1.9-5.1L4 10l5.1-1.9zM18.5 15l.8 2.2 2.2.8-2.2.8-.8 2.2-.8-2.2-2.2-.8 2.2-.8z',
  chart: 'M3 20h18M6 20v-7M11 20V5M16 20v-10M21 20v-4',
  user: 'M4 21c0-4 3.6-6.5 8-6.5s8 2.5 8 6.5',
  lock: 'M8 11V8a4 4 0 0 1 8 0v3',
  play: 'M7 4.5l12.5 7.5L7 19.5z',
  pause: 'M7 5h3.5v14H7zM13.5 5H17v14h-3.5z',
  skip: 'M5 5l9.5 7L5 19zM18 5v14',
  close: 'M6 6l12 12M18 6L6 18',
  check: 'M5 12.5l4.5 4.5L19 7',
  chevron: 'M9 5l7 7-7 7',
  back: 'M15 5l-7 7 7 7',
  flame: 'M12 3c2.5 3.5 6 6 6 11a6 6 0 0 1-12 0c0-3 1.7-5 3-6.5.2 2 1.2 3.2 2.4 3.6C11 8.5 11.4 5.5 12 3z',
  trophy: 'M8 4h8v5a4 4 0 0 1-8 0zM8 6H4.5c0 3 1.5 4.5 3.7 4.8M16 6h3.5c0 3-1.5 4.5-3.7 4.8M12 13v4M8.5 20h7M10 17h4v3h-4z',
  calendar: 'M4 6h16v14H4zM4 10h16M8 3v4M16 3v4',
  settings: 'M4 7h10M18 7h2M4 17h4M12 17h8M16 5v4M10 15v4',
  bell: 'M6 16V11a6 6 0 0 1 12 0v5l1.5 2h-15zM10 20.5a2 2 0 0 0 4 0',
  video: 'M3 7h12v10H3zM15 10.5l6-3.5v10l-6-3.5z',
  users: 'M2.5 20c0-3.3 2.9-5.5 6.5-5.5s6.5 2.2 6.5 5.5M16 14.7c3 .3 5.5 2.2 5.5 5.3',
  target: 'M12 12h.01',
  clock: 'M12 7v5l3 2',
  star: 'M12 3.5l2.6 5.3 5.9.9-4.3 4.1 1 5.8L12 16.9l-5.2 2.7 1-5.8-4.3-4.1 5.9-.9z',
  plus: 'M12 5v14M5 12h14',
  minus: 'M5 12h14',
  trash: 'M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13',
  info: 'M12 11v6M12 7.5h.01',
  alert: 'M12 7v6.5M12 16.8h.01',
  shield: 'M12 3l8 3v6c0 4.5-3.4 8-8 9-4.6-1-8-4.5-8-9V6z',
  undo: 'M9 14L4 9l5-5M4 9h10a6 6 0 0 1 0 12h-3',
  volume: 'M4 9h4l5-4v14l-5-4H4zM16.5 8.5a5 5 0 0 1 0 7M19 6a8.5 8.5 0 0 1 0 12',
  refresh: 'M20 11a8 8 0 1 0-2.3 5.7M20 4v7h-7',
  mail: 'M3 6h18v12H3zM3 7l9 6 9-6',
  paddle: '',
  bolt: 'M13 2.5L4.5 13.5H11l-1 8 8.5-11H12z',
  medal: 'M8 3l2.5 6M16 3l-2.5 6M12 21a5.5 5.5 0 1 0 0-11 5.5 5.5 0 0 0 0 11zM12 13v5',
  sunrise: 'M3 18h18M6.5 18a5.5 5.5 0 0 1 11 0M12 3v4M4.6 9.6l2 2M19.4 9.6l-2 2M7 21h10',
  spiral: 'M12 12a1.5 1.5 0 1 1 1.5 1.5 3.5 3.5 0 1 1 0-7 5.5 5.5 0 1 1-5.5 5.5 7.5 7.5 0 1 1 7.5 7.5',
  cpu: 'M7 7h10v10H7zM10 10h4v4h-4zM10 3v4M14 3v4M10 17v4M14 17v4M3 10h4M3 14h4M17 10h4M17 14h4',
  cap: 'M2.5 9.5L12 5l9.5 4.5L12 14zM6.5 11.5v4.5c3.3 2.4 7.7 2.4 11 0v-4.5M21.5 9.5v5',
  strength: 'M4 9v6M7 7v10M17 7v10M20 9v6M7 12h10',
  ball: 'M12 12h.01',
  search: 'M20 20l-4.6-4.6',
  crown: 'M3.5 8l4.5 4 4-6.5 4 6.5 4.5-4-1.8 10.5H5.3z',
  filter: 'M4 5h16l-6.2 7.6v5.9l-3.6 1.8v-7.7z',
  chevronDown: 'M6 9l6 6 6-6',
};

const FILLED: IconName[] = ['play', 'pause', 'skip', 'crown'];
const MIRROR: IconName[] = ['chevron', 'back', 'skip', 'undo'];

export function Icon({ name, size = 24, color = '#fff', strokeWidth = 2 }: { name: IconName; size?: number; color?: string; strokeWidth?: number }) {
  const filled = FILLED.includes(name);
  const flip = isRTL() && MIRROR.includes(name);
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" style={flip ? { transform: [{ scaleX: -1 }] } : undefined}>
      {name === 'user' && <Circle cx={12} cy={8} r={4} stroke={color} strokeWidth={strokeWidth} fill="none" />}
      {name === 'users' && <Circle cx={9} cy={8} r={3.5} stroke={color} strokeWidth={strokeWidth} fill="none" />}
      {name === 'users' && <Path d="M15.5 4.8a3.4 3.4 0 0 1 0 6.4" stroke={color} strokeWidth={strokeWidth} fill="none" strokeLinecap="round" />}
      {name === 'lock' && <Rect x={5} y={11} width={14} height={10} rx={2} stroke={color} strokeWidth={strokeWidth} fill="none" />}
      {/* paddle: a solid blade (rubber), a short flared handle, the ball beside it */}
      {name === 'paddle' && <Ellipse cx={14.2} cy={9.6} rx={6.9} ry={7.4} transform="rotate(45 14.2 9.6)" fill={color} />}
      {name === 'paddle' && <Path d="M8.4 13.1l2.5 2.5-1.2 1.3-3.6 3.6a1.75 1.75 0 0 1-2.5-2.5l3.6-3.6z" fill={color} />}
      {name === 'paddle' && <Circle cx={4.6} cy={5.4} r={2} fill={color} />}
      {name === 'search' && <Circle cx={10.5} cy={10.5} r={6.5} stroke={color} strokeWidth={strokeWidth} fill="none" />}
      {name === 'ball' && <Circle cx={12} cy={12} r={8} fill={color} />}
      {name === 'target' && <Circle cx={12} cy={12} r={9} stroke={color} strokeWidth={strokeWidth} fill="none" />}
      {name === 'target' && <Circle cx={12} cy={12} r={5} stroke={color} strokeWidth={strokeWidth} fill="none" />}
      {(name === 'clock' || name === 'info' || name === 'alert') && <Circle cx={12} cy={12} r={9} stroke={color} strokeWidth={strokeWidth} fill="none" />}
      {P[name] ? (
        <Path d={P[name]} stroke={color} strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round" fill={filled ? color : 'none'} />
      ) : null}
    </Svg>
  );
}
