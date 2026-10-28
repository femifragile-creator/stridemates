import { router } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';
import { Button, ErrorText, Field, Pill, Screen, Txt, errMsg } from '../components/ui';
import { api } from '../lib/api';
import { useSession } from '../lib/session';
import { ACTIVITIES, type Activity, type StrideGroup } from '../lib/types';

const FREQ: { id: StrideGroup['frequency']; label: string; example: string }[] = [
  { id: 'daily', label: 'Daily', example: 'Every day, 6:00 AM' },
  { id: 'weekly', label: 'Weekly', example: 'Saturdays, 7:00 AM' },
  { id: 'monthly', label: 'Monthly', example: 'First Sunday of the month' },
];

export default function NewGroup() {
  const { profile } = useSession();
  const [name, setName] = useState('');
  const [activity, setActivity] = useState<Activity>(profile?.activities[0] ?? 'Walking');
  const [frequency, setFrequency] = useState<StrideGroup['frequency']>('daily');
  const [schedule, setSchedule] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const create = async () => {
    setBusy(true);
    setError(null);
    try {
      await api.createGroup({ name: name.trim(), activity, areaId: profile!.areaId, frequency, schedule: schedule.trim() || FREQ.find((f) => f.id === frequency)!.example });
      router.replace('/groups');
    } catch (e) {
      setError(errMsg(e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Screen back footer={<Button label="Create group" loading={busy} disabled={name.trim().length < 3} onPress={create} />}>
      <Txt variant="h1">Start a Stride Group</Txt>
      <Field label="Group name" value={name} onChangeText={setName} maxLength={60} placeholder="Bodija Dawn Walkers" />
      <View style={{ gap: 10 }}>
        <Txt variant="label">Activity</Txt>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
          {ACTIVITIES.map((a) => <Pill key={a} label={a} on={activity === a} onPress={() => setActivity(a)} />)}
        </View>
      </View>
      <View style={{ gap: 10 }}>
        <Txt variant="label">How often?</Txt>
        <View style={{ flexDirection: 'row', gap: 8 }}>
          {FREQ.map((f) => <Pill key={f.id} label={f.label} on={frequency === f.id} onPress={() => setFrequency(f.id)} />)}
        </View>
      </View>
      <Field label="When exactly?" value={schedule} onChangeText={setSchedule} maxLength={80} placeholder={FREQ.find((f) => f.id === frequency)!.example} />
      <Txt variant="small">People ask to join, and you approve them. Groups with no activity for 90 days get a nudge, and rest after 120. Any member can wake them up again.</Txt>
      <ErrorText error={error} />
    </Screen>
  );
}
