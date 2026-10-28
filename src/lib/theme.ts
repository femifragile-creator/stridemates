// "First light" — the Stridemates visual direction.
// Pale morning ground, dark track ink, one warm colour for commitment.

export const colors = {
  mist: '#F3F5F0', // app background
  surface: '#FFFFFF',
  track: '#17231B', // primary ink, dark panels
  muted: '#56635A', // secondary text (passes 4.5:1 on mist and white)
  line: '#DDE3DA',
  lineStrong: '#C9D2C6',
  soft: '#EDF1EA',
  sunrise: '#C2410C', // actions: join, I am here, post
  sunriseDeep: '#9A3412',
  sunriseSoft: '#FDE7D9',
  field: '#1E6B47', // arrived, safe, good news
  fieldSoft: '#DDEFE4',
  onDark: '#F3F5F0',
  onDarkMuted: '#C9D2C6',
} as const;

export const fonts = {
  display: 'BricolageGrotesque_800ExtraBold',
  displaySemi: 'BricolageGrotesque_600SemiBold',
  body: 'DMSans_400Regular',
  medium: 'DMSans_500Medium',
  bold: 'DMSans_700Bold',
} as const;

export const radius = { sm: 12, md: 14, lg: 16, xl: 20, xxl: 24, pill: 999 } as const;

// Colour + symbol pairs used to recognise a meetup group in person.
export const PAIR_COLOURS: Record<string, string> = {
  Blue: '#1D4ED8',
  Green: '#1E6B47',
  Orange: '#C2410C',
  Purple: '#6B3FA0',
  Teal: '#0F766E',
  Red: '#B91C1C',
  Gold: '#8A5A00',
  Navy: '#1E3A8A',
};
