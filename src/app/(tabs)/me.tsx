import { router } from 'expo-router';
import { ScrollView, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Avatar } from '../../components/Avatar';
import { BADGE_ICONS, Icon } from '../../components/Icon';
import { Button, Card, Chip, LinkButton, Txt } from '../../components/ui';
import { api } from '../../lib/api';
import { areaName } from '../../lib/areas';
import { BADGES } from '../../lib/badges';
import { useSession } from '../../lib/session';
import { colors, radius } from '../../lib/theme';

export default function Me() {
  const { profile: p, refresh } = useSession();
  if (!p) return null;
  const earned = new Set(p.badges);
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.mist }} edges={['top']}>
      <ScrollView contentContainerStyle={{ padding: 20, gap: 18 }}>
        <View style={{ alignItems: 'center', gap: 8 }}>
          <Avatar index={p.avatar} size={96} />
          <Txt variant="h1" style={{ fontSize: 28 }}>{p.alias}</Txt>
          <Txt variant="small">{areaName(p.areaId)} area · {p.preferredTime}</Txt>
          {p.personality ? <Txt style={{ textAlign: 'center', maxWidth: 320 }}>{p.personality}</Txt> : null}
        </View>
        <View style={{ flexDirection: 'row', gap: 10 }}>
          {[[p.meetupsCompleted, 'Meetups completed'], [p.badges.length, 'Badges earned']].map(([n, l]) => (
            <Card key={String(l)} style={{ flex: 1, gap: 2 }}>
              <Txt variant="h1">{String(n)}</Txt>
              <Txt variant="small">{l}</Txt>
            </Card>
          ))}
        </View>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
          {p.activities.map((a) => <Chip key={a} label={a} tone="muted" />)}
        </View>
        <Txt variant="title">Badges</Txt>
        <View style={{ gap: 8 }}>
          {BADGES.map((b) => {
            const on = earned.has(b.id);
            return (
              <View key={b.id} style={{ flexDirection: 'row', alignItems: 'center', gap: 12, padding: 12, borderRadius: radius.md, borderWidth: 1, borderStyle: on ? 'solid' : 'dashed', borderColor: colors.line, backgroundColor: on ? colors.surface : colors.mist }}>
                <View style={{ width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center', backgroundColor: on ? colors.sunriseSoft : '#E3E7E1' }}>
                  <Icon d={BADGE_ICONS[b.id]} size={18} color={on ? colors.sunriseDeep : colors.muted} />
                </View>
                <View style={{ flex: 1 }}>
                  <Txt variant="label" style={{ fontSize: 15 }}>{b.name}</Txt>
                  <Txt variant="small">{b.how}</Txt>
                </View>
                <Txt variant="tiny">{on ? 'Earned' : 'Locked'}</Txt>
              </View>
            );
          })}
        </View>
        <Button kind="secondary" label="Edit profile" onPress={() => router.push({ pathname: '/profile-setup', params: { edit: '1' } })} />
        <LinkButton label="Sign out" color={colors.muted} onPress={async () => { await api.signOut(); await refresh(); router.replace('/'); }} />
      </ScrollView>
    </SafeAreaView>
  );
}
