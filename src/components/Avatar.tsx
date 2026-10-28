import Svg, { Circle, Path } from 'react-native-svg';

// Curated illustrated avatars. Never photos, never uploads.
// A headband, a shirt colour and a skin tone: enough to feel like someone, not enough to identify anyone.
export const AVATARS = [
  { bg: '#FDE7D9', skin: '#8D5A3B', shirt: '#C2410C', band: '#17231B' },
  { bg: '#DDEFE4', skin: '#6B4128', shirt: '#1E6B47', band: '#E8B04B' },
  { bg: '#DBE4FB', skin: '#A0694A', shirt: '#1D4ED8', band: '#C2410C' },
  { bg: '#F6E7B8', skin: '#5A3520', shirt: '#8A5A00', band: '#1E6B47' },
  { bg: '#EADCF5', skin: '#9A6243', shirt: '#6B3FA0', band: '#17231B' },
  { bg: '#E3E7E1', skin: '#7A4A2E', shirt: '#17231B', band: '#C2410C' },
  { bg: '#FCE1E4', skin: '#B07A55', shirt: '#B91C1C', band: '#1D4ED8' },
  { bg: '#D7F0EE', skin: '#4E2E1B', shirt: '#0F766E', band: '#E8B04B' },
] as const;

export function Avatar({ index, size = 40 }: { index: number; size?: number }) {
  const a = AVATARS[index % AVATARS.length];
  return (
    <Svg width={size} height={size} viewBox="0 0 48 48" accessibilityElementsHidden importantForAccessibility="no">
      <Circle cx={24} cy={24} r={24} fill={a.bg} />
      <Path d="M9 46c2-9 8-14 15-14s13 5 15 14z" fill={a.shirt} />
      <Circle cx={24} cy={20} r={8.5} fill={a.skin} />
      <Path d="M15.5 17c2.5-5.5 14.5-5.5 17 0" stroke={a.band} strokeWidth={4} fill="none" strokeLinecap="round" />
    </Svg>
  );
}
