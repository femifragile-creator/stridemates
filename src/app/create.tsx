import { router, useLocalSearchParams } from 'expo-router';
import { useMemo, useState } from 'react';
import { Pressable, View } from 'react-native';
import { AreaPicker } from '../components/AreaPicker';
import { Button, Card, ErrorText, Field, Pill, Screen, Txt, errMsg } from '../components/ui';
import { api } from '../lib/api';
import { areaName } from '../lib/areas';
import { dayOf, localSlot } from '../lib/format';
import { looksLikeContactDetails } from '../lib/rules';
import { useSession } from '../lib/session';
import { colors } from '../lib/theme';
import { ACTIVITIES, type Activity } from '../lib/types';

const HOURS = [
  [5, 30], [6, 0], [6, 30], [7, 0], [8, 0], [10, 0], [16, 0], [17, 0], [18, 0], [19, 0],
] as const;
const label = (h: number, m: number) => `${h % 12 === 0 ? 12 : h % 12}:${String(m).padStart(2, '0')} ${h < 12 ? 'AM' : 'PM'}`;

// Three steps: activity, time, landmark. Group size and joining style have sensible defaults.
export default function Create() {
  const params = useLocalSearchParams<{ area?: string; activity?: string }>();
  const { profile } = useSession();
  const [activity, setActivity] = useState<Activity>((ACTIVITIES as readonly string[]).includes(params.activity ?? '') ? (params.activity as Activity) : profile?.activities[0] ?? 'Walking');
  const [day, setDay] = useState(1);
  const [slot, setSlot] = useState<readonly [number, number]>([6, 0]);
  const [areaId, setAreaId] = useState(params.area ?? profile!.areaId);
  const [changingArea, setChangingArea] = useState(false);
  const [landmark, setLandmark] = useState('');
  const [vibe, setVibe] = useState('');
  const [size, setSize] = useState(6);
  const [approval, setApproval] = useState<'manual' | 'auto'>('manual');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const days = useMemo(() => Array.from({ length: 7 }, (_, i) => ({ i, label: dayOf(localSlot(i, 12, 0)) })), []);
  const startsAt = localSlot(day, slot[0], slot[1]);
  const inPast = new Date(startsAt).getTime() <= Date.now() + 30 * 60_000;
  const contact = looksLikeContactDetails(landmark + ' ' + vibe);

  const post = async () => {
    setBusy(true);
    setError(null);
    try {
      const res = await api.createMeetup({ activity, areaId, landmark: landmark.trim(), startsAt, maxSize: size, vibe: vibe.trim(), approval });
      router.replace({ pathname: '/created', params: { id: res.id, founded: res.foundedArea ? '1' : '0', area: areaId } });
    } catch (e) {
      setError(errMsg(e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Screen back footer={<Button label="Post meetup" loading={busy} disabled={landmark.trim().length < 3 || inPast || contact} onPress={post} />}>
      <View style={{ gap: 6 }}>
        <Txt variant="h1">Plan a stride</Txt>
        <Pressable accessibilityRole="button" onPress={() => setChangingArea((v) => !v)} style={{ minHeight: 32, justifyContent: 'center' }}>
          <Txt variant="small">In {areaName(areaId)} · <Txt variant="label" color={colors.sunriseDeep}>change</Txt></Txt>
        </Pressable>
      </View>
      {changingArea && <AreaPicker label="Area" value={areaId} onChange={(a) => { setAreaId(a); setChangingArea(false); }} />}

      <View style={{ gap: 10 }}>
        <Txt variant="label">1 · What are you doing?</Txt>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
          {ACTIVITIES.map((a) => <Pill key={a} label={a} on={activity === a} onPress={() => setActivity(a)} />)}
        </View>
      </View>

      <View style={{ gap: 10 }}>
        <Txt variant="label">2 · When?</Txt>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
          {days.map((d) => <Pill key={d.i} label={d.label} on={day === d.i} onPress={() => setDay(d.i)} />)}
        </View>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
          {HOURS.map(([h, m]) => <Pill key={`${h}:${m}`} label={label(h, m)} on={slot[0] === h && slot[1] === m} onPress={() => setSlot([h, m])} />)}
        </View>
        {inPast ? <ErrorText error="That time has passed or is too soon. Pick a later one." /> : null}
      </View>

      <Field label="3 · Where do you meet?" value={landmark} onChangeText={setLandmark} maxLength={140}
        placeholder="A landmark, e.g. the main gate of the market" hint="Somewhere public that locals know. Never a home address." />

      <Field label="The vibe, in one line (optional)" value={vibe} onChangeText={setVibe} maxLength={160}
        placeholder="Easy pace, lots of talking." error={contact ? "Leave out phone numbers, emails and social handles." : null} />

      <Card style={{ gap: 14 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
          <Txt variant="label" style={{ fontSize: 15 }}>Group size</Txt>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
            <Pressable accessibilityRole="button" accessibilityLabel="Fewer people" onPress={() => setSize((s) => Math.max(2, s - 1))}
              style={{ width: 44, height: 44, borderRadius: 22, borderWidth: 1, borderColor: colors.lineStrong, alignItems: 'center', justifyContent: 'center' }}>
              <Txt variant="h2">−</Txt>
            </Pressable>
            <Txt variant="h2" style={{ minWidth: 28, textAlign: 'center' }}>{size}</Txt>
            <Pressable accessibilityRole="button" accessibilityLabel="More people" onPress={() => setSize((s) => Math.min(50, s + 1))}
              style={{ width: 44, height: 44, borderRadius: 22, borderWidth: 1, borderColor: colors.lineStrong, alignItems: 'center', justifyContent: 'center' }}>
              <Txt variant="h2">+</Txt>
            </Pressable>
          </View>
        </View>
        <View style={{ gap: 8 }}>
          <Txt variant="label" style={{ fontSize: 15 }}>Who can join?</Txt>
          <View style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap' }}>
            <Pill label="I approve each person" on={approval === 'manual'} onPress={() => setApproval('manual')} />
            <Pill label="First come, first served" on={approval === 'auto'} onPress={() => setApproval('auto')} />
          </View>
        </View>
      </Card>
      <ErrorText error={error} />
    </Screen>
  );
}
