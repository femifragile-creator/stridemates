import { router } from 'expo-router';
import { View } from 'react-native';
import Svg, { Circle, Path, Rect } from 'react-native-svg';
import { Button, Chip, Screen, Txt } from '../components/ui';
import { api } from '../lib/api';
import { colors } from '../lib/theme';

export default function Welcome() {
  return (
    <Screen dark scroll={false}>
      <View style={{ flex: 1, justifyContent: 'space-between', paddingTop: 32, paddingBottom: 8 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
          <Svg width={40} height={40} viewBox="0 0 40 40" accessibilityElementsHidden importantForAccessibility="no">
            <Circle cx={20} cy={24} r={10} fill={colors.sunrise} />
            <Rect x={2} y={24} width={36} height={16} fill={colors.track} />
            <Path d="M4 28h32M8 33h24" stroke={colors.onDark} strokeWidth={2.5} strokeLinecap="round" />
          </Svg>
          <Txt variant="h2" color={colors.onDark}>Stridemates</Txt>
          {api.mode === 'demo' ? <Chip label="Demo" tone="sunrise" /> : null}
        </View>
        <View style={{ gap: 18 }}>
          <Txt variant="hero" color={colors.onDark}>Find your stride. Find your people.</Txt>
          <Txt color={colors.onDarkMuted} style={{ fontSize: 17, lineHeight: 25 }}>
            Walk, run, cycle or hike with people who live near you. You meet at a landmark you both know, under an alias, and you show up for each other.
          </Txt>
        </View>
        <View style={{ gap: 14 }}>
          <Button label="Get started" onPress={() => router.push('/verify')} />
          <Txt variant="small" color={colors.onDarkMuted} style={{ textAlign: 'center' }}>No real names · No photos · No GPS tracking</Txt>
        </View>
      </View>
    </Screen>
  );
}
