import { router } from 'expo-router';
import { View } from 'react-native';
import { Icon, BADGE_ICONS } from '../../../components/Icon';
import { Button, Card, Screen, Txt } from '../../../components/ui';
import { BADGES } from '../../../lib/badges';
import { useSession } from '../../../lib/session';
import { colors } from '../../../lib/theme';

export default function Done() {
  const { profile } = useSession();
  const n = profile?.meetupsCompleted ?? 1;
  const earned = new Set(profile?.badges ?? []);
  const next = BADGES.filter((b) => !earned.has(b.id) && ['early_riser', 'good_energy', 'all_weather'].includes(b.id));
  return (
    <Screen
      footer={
        <>
          <Button label="See Stride Groups" onPress={() => router.replace('/groups')} />
          <Button label="Back to the feed" kind="secondary" onPress={() => router.replace('/feed')} />
        </>
      }
    >
      <Card dark style={{ padding: 24 }}>
        <Txt variant="tiny" color="#F4A27A">MEETUPS COMPLETED: {n}</Txt>
        <Txt variant="h1" color={colors.onDark} style={{ fontSize: 34, lineHeight: 36 }}>{n === 1 ? 'First stride, done.' : 'Another stride, done.'}</Txt>
        <Txt color={colors.onDarkMuted} style={{ fontSize: 15 }}>
          {n === 1 ? 'You showed up. You can now join as many meetups as you like, and start a Stride Group of your own.' : 'You showed up again. That is the whole point.'}
        </Txt>
      </Card>
      {next.length > 0 && <Txt variant="title">Badges you're working towards</Txt>}
      {next.map((b) => (
        <Card key={b.id} style={{ flexDirection: 'row', alignItems: 'center' }}>
          <View style={{ width: 36, height: 36, borderRadius: 18, backgroundColor: colors.sunriseSoft, alignItems: 'center', justifyContent: 'center' }}>
            <Icon d={BADGE_ICONS[b.id]} size={18} color={colors.sunriseDeep} />
          </View>
          <View style={{ flex: 1 }}>
            <Txt variant="label" style={{ fontSize: 15 }}>{b.name}</Txt>
            <Txt variant="small">{b.how}</Txt>
          </View>
        </Card>
      ))}
    </Screen>
  );
}
