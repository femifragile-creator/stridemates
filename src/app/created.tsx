import { router, useLocalSearchParams } from 'expo-router';
import { useEffect } from 'react';
import { View } from 'react-native';
import { useSession } from '../lib/session';
import { Icon, ICONS } from '../components/Icon';
import { Button, Screen, Txt } from '../components/ui';
import { areaName } from '../lib/areas';
import { colors } from '../lib/theme';

export default function Created() {
  const { id, founded, area } = useLocalSearchParams<{ id: string; founded: string; area: string }>();
  const isFounder = founded === '1';
  const { refresh } = useSession();
  useEffect(() => { refresh(); }, [refresh]);
  return (
    <Screen dark footer={<Button kind="light" label="See my meetup" onPress={() => router.replace(`/meetup/${id}`)} />}>
      <View style={{ flex: 1, justifyContent: 'center', gap: 18 }}>
        <View style={{ width: 96, height: 96, borderRadius: 48, backgroundColor: colors.sunrise, alignItems: 'center', justifyContent: 'center' }}>
          <Icon d={isFounder ? ICONS.flag : ICONS.Star} size={48} color="#FFFFFF" width={1.8} />
        </View>
        {isFounder ? (
          <>
            <Txt variant="tiny" color="#F4A27A">BADGE EARNED</Txt>
            <Txt variant="hero" color={colors.onDark}>Founding Strider</Txt>
            <Txt color={colors.onDarkMuted} style={{ fontSize: 16, lineHeight: 24 }}>
              You planned the first stride in {areaName(area)}. Whoever joins next is joining something you started. The badge is yours for good.
            </Txt>
          </>
        ) : (
          <>
            <Txt variant="hero" color={colors.onDark}>Your stride is live</Txt>
            <Txt color={colors.onDarkMuted} style={{ fontSize: 16, lineHeight: 24 }}>People near {areaName(area)} can see it now. You'll be told when someone asks to join.</Txt>
          </>
        )}
      </View>
    </Screen>
  );
}
