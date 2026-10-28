import Svg, { Path } from 'react-native-svg';
import type { Activity, BadgeId } from '../lib/types';

// Simple stroke icons, drawn on a 24×24 grid.
export const ICONS = {
  back: 'M15 5l-7 7 7 7',
  pin: 'M12 21s-6-5.5-6-11a6 6 0 0 1 12 0c0 5.5-6 11-6 11zM12 8a2 2 0 1 0 0 4a2 2 0 0 0 0-4',
  lock: 'M5 11h14v10H5zM8 11V8a4 4 0 0 1 8 0v3',
  shield: 'M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6zM8.5 12l2.5 2.5 4.5-5',
  info: 'M12 3a9 9 0 1 0 0 18a9 9 0 0 0 0-18M12 8v5M12 16h.01',
  clock: 'M12 3a9 9 0 1 0 0 18a9 9 0 0 0 0-18M12 7v5l3 2',
  home: 'M4 11l8-7 8 7v9h-5v-6H9v6H4z',
  groups: 'M9 11a3 3 0 1 0 0-6a3 3 0 0 0 0 6M17 11a3 3 0 1 0 0-6a3 3 0 0 0 0 6M3 20c0-3.5 2.7-6 6-6s6 2.5 6 6M15 14.5c3.5-.5 6 2 6 5.5',
  me: 'M12 12a4 4 0 1 0 0-8a4 4 0 0 0 0 8M4 21c1-4 4-6 8-6s7 2 8 6',
  plus: 'M12 5v14M5 12h14',
  send: 'M4 12l16-8-6 16-2-6z',
  flag: 'M5 21V4M5 4h11l-2 4 2 4H5',
  // pair symbols
  Flame: 'M12 3c.5 3.5 5 5.5 5 10.5a5 5 0 0 1-10 0c0-2.5 1.5-3.5 2-6 1 1 1.5 2 2 3 1-2.5 1-5 1-7.5z',
  Wave: 'M3 12c3-4 6 4 9 0s6 4 9 0M3 17c3-4 6 4 9 0s6 4 9 0',
  Leaf: 'M5 19c0-9 6-14 15-14 0 9-5 15-14 15zM5 19l8-8',
  Star: 'M12 3l2.5 5.5L20 9l-4 4 1 6-5-3-5 3 1-6-4-4 5.5-.5z',
  Bolt: 'M13 3L5 14h6l-1 7 8-11h-6z',
  Sun: 'M12 8a4 4 0 1 0 0 8a4 4 0 0 0 0-8M12 2v3M12 19v3M2 12h3M19 12h3M5 5l2 2M17 17l2 2M5 19l2-2M17 7l2-2',
  Moon: 'M20 14A8 8 0 1 1 10 4a6 6 0 0 0 10 10z',
  Arrow: 'M5 12h14M13 6l6 6-6 6',
} as const;

export const ACTIVITY_ICONS: Record<Activity, string> = {
  Walking: 'M13 4.5a1.5 1.5 0 1 0 0-.01M11 8l-2 5 3 2v5M11 8l3 3 3 1M9 13l-2 7',
  Running: 'M15 4.5a1.5 1.5 0 1 0 0-.01M9 9l4-1 2 4 3 1M13 8l-3 6 4 2-1 5M10 14l-5 2',
  Cycling: 'M3 17a3 3 0 1 0 6 0a3 3 0 1 0-6 0M15 17a3 3 0 1 0 6 0a3 3 0 1 0-6 0M6 17l4-7h5l3 7M10 10L9 7H7M15 10l-1-3h3',
  Picnic: 'M4 10h16l-2 10H6zM8 10l4-6 4 6M9 14h6',
  Hiking: 'M3 20l6-11 4 6 2-3 6 8z',
  Gym: 'M4 9v6M7 7v10M17 7v10M20 9v6M7 12h10',
  Adventure: 'M12 3l3 6 6 1-4.5 4 1 6-5.5-3-5.5 3 1-6L3 10l6-1z',
};

export const BADGE_ICONS: Record<BadgeId, string> = {
  founding_strider: ICONS.flag,
  early_riser: ICONS.Sun,
  all_weather: 'M7 15a4 4 0 0 1 .5-8 5 5 0 0 1 9.5 1.5A3.5 3.5 0 0 1 17 15zM9 18l-1 3M13 18l-1 3',
  trailblazer: 'M3 20l6-11 4 6 2-3 6 8z',
  anchor: 'M12 6a2 2 0 1 0 0-.01M12 8v13M5 14a7 7 0 0 0 14 0M8 11h8',
  adventure_ready: ICONS.Star,
  good_energy: 'M12 21s-7-4.5-7-10a4 4 0 0 1 7-2.5A4 4 0 0 1 19 11c0 5.5-7 10-7 10z',
};

export function Icon({ d, size = 24, color = '#17231B', width = 2 }: { d: string; size?: number; color?: string; width?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" accessibilityElementsHidden importantForAccessibility="no">
      <Path d={d} stroke={color} strokeWidth={width} strokeLinecap="round" strokeLinejoin="round" />
    </Svg>
  );
}
