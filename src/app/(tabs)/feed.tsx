import { router, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { ActivityIndicator, Pressable, RefreshControl, ScrollView, Share, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Svg, { Circle, Path, Rect } from 'react-native-svg';
import { AreaPicker } from '../../components/AreaPicker';
import { Icon, ICONS } from '../../components/Icon';
import { MeetupCard } from '../../components/MeetupCard';
import { Button, Chip, ErrorText, Pill, Txt, errMsg } from '../../components/ui';
import { api } from '../../lib/api';
import { areaName } from '../../lib/areas';
import { useSession } from '../../lib/session';
import { colors, fonts, radius } from '../../lib/theme';
import { ACTIVITIES, type Activity, type MeetupSummary } from '../../lib/types';

export default function Feed() {
  const { profile } = useSession();
  const [areaId, setAreaId] = useState(profile!.areaId);
  const [filter, setFilter] = useState<Activity | null>(null);
  const [items, setItems] = useState<MeetupSummary[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [pickingArea, setPickingArea] = useState(false);
  const [inviting, setInviting] = useState(false);

  const load = useCallback(async () => {
    setError(null);
    try {
      setItems(await api.feed(areaId, filter));
    } catch (e) {
      setError(errMsg(e));
      setItems([]);
    }
  }, [areaId, filter]);

  useFocusEffect(useCallback(() => { load(); }, [load]));

  const area = areaName(areaId);
  const [inviteText, setInviteText] = useState('');
  const openInvite = () => {
    setInviteText(`I'm on Stridemates, an app for finding people nearby to walk, run or cycle with. Nobody's planned anything in ${area} yet. Join me and we'll be the first.`);
    setInviting(true);
  };

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.mist }} edges={['top']}>
      <ScrollView
        contentContainerStyle={{ paddingVertical: 16, gap: 16 }}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={async () => { setRefreshing(true); await load(); setRefreshing(false); }} tintColor={colors.sunrise} />}
      >
        <View style={{ paddingHorizontal: 20, flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between', gap: 12 }}>
          <View style={{ flex: 1 }}>
            <Txt variant="small">Morning, {profile!.alias}</Txt>
            <Txt variant="h1" style={{ fontSize: 28 }}>Strides near you</Txt>
          </View>
          <Pressable accessibilityRole="button" accessibilityLabel={`Area: ${area}. Change area`} onPress={() => setPickingArea((v) => !v)}
            style={{ flexDirection: 'row', alignItems: 'center', gap: 6, height: 40, paddingHorizontal: 12, borderRadius: radius.pill, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.lineStrong }}>
            <Icon d={ICONS.pin} size={16} color={colors.sunrise} />
            <Txt variant="label">{area}</Txt>
          </Pressable>
        </View>

        {pickingArea && (
          <View style={{ marginHorizontal: 20, padding: 16, borderRadius: radius.xl, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.line }}>
            <AreaPicker label="Show meetups near" value={areaId} onChange={(id) => { setAreaId(id); setPickingArea(false); setInviting(false); }} />
          </View>
        )}

        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8, paddingHorizontal: 20 }}>
          <Pill label="All" on={filter === null} onPress={() => setFilter(null)} />
          {ACTIVITIES.map((a) => <Pill key={a} label={a} on={filter === a} onPress={() => setFilter(a)} />)}
        </ScrollView>

        <View style={{ paddingHorizontal: 20, gap: 12 }}>
          <ErrorText error={error} />
          {items === null ? (
            <ActivityIndicator color={colors.sunrise} style={{ marginTop: 40 }} />
          ) : items.length > 0 ? (
            items.map((m) => <MeetupCard key={m.id} m={m} onPress={() => router.push(`/meetup/${m.id}`)} />)
          ) : (
            <View style={{ padding: 24, borderRadius: radius.xxl, backgroundColor: colors.track, gap: 18 }}>
              <Svg width={72} height={44} viewBox="0 0 72 44" accessibilityElementsHidden importantForAccessibility="no">
                <Circle cx={36} cy={34} r={18} fill={colors.sunrise} />
                <Rect x={0} y={34} width={72} height={10} fill={colors.track} />
                <Path d="M2 36h68M36 6v6M14 14l4 4M58 14l-4 4" stroke={colors.onDark} strokeWidth={2.5} strokeLinecap="round" />
              </Svg>
              <Txt variant="h2" color={colors.onDark} style={{ fontSize: 24, lineHeight: 28 }}>
                {filter ? `No ${filter.toLowerCase()} planned near you yet.` : 'No strides planned near you yet.'} But every community starts with one person who goes first.
              </Txt>
              <View style={{ gap: 10 }}>
                <Button label="Start a meetup" onPress={() => router.push({ pathname: '/create', params: { area: areaId, activity: filter ?? '' } })} />
                <Button label="Invite friends" kind="light" onPress={openInvite} />
              </View>
              {inviting && (
                <View style={{ gap: 10 }}>
                  <Txt variant="label" color={colors.onDarkMuted}>Your message (edit it however you like)</Txt>
                  <TextInput accessibilityLabel="Invite message" multiline value={inviteText} onChangeText={setInviteText}
                    style={{ minHeight: 100, borderRadius: radius.sm, backgroundColor: colors.mist, padding: 12, fontFamily: fonts.body, fontSize: 15, color: colors.track, textAlignVertical: 'top' }} />
                  <Button label="Share" kind="light" onPress={() => Share.share({ message: inviteText })} />
                </View>
              )}
              <Txt variant="small" color={colors.onDarkMuted}>Whoever plans the first meetup in {area} keeps the Founding Strider badge for good.</Txt>
            </View>
          )}
          {items && items.length > 0 ? (
            <Pressable accessibilityRole="button" onPress={() => router.push({ pathname: '/create', params: { area: areaId } })}
              style={{ minHeight: 54, borderRadius: radius.lg, borderWidth: 2, borderStyle: 'dashed', borderColor: colors.lineStrong, alignItems: 'center', justifyContent: 'center', flexDirection: 'row', gap: 8 }}>
              <Icon d={ICONS.plus} color={colors.track} />
              <Txt variant="label">Plan a stride</Txt>
            </Pressable>
          ) : null}
          {api.mode === 'demo' ? <View style={{ alignItems: 'center', paddingTop: 8 }}><Chip label="Demo mode · sample Ibadan data" tone="muted" /></View> : null}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}
