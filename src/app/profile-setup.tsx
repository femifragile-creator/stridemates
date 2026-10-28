import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Pressable, View } from 'react-native';
import { AreaPicker } from '../components/AreaPicker';
import { Avatar, AVATARS } from '../components/Avatar';
import { Button, ErrorText, Field, Pill, Screen, Txt, errMsg } from '../components/ui';
import { api } from '../lib/api';
import { aliasProblem, looksLikeContactDetails } from '../lib/rules';
import { useSession } from '../lib/session';
import { colors } from '../lib/theme';
import { ACTIVITIES, TIMES, type Activity, type PreferredTime } from '../lib/types';

export default function ProfileSetup() {
  const { profile, refresh } = useSession();
  const editing = useLocalSearchParams<{ edit?: string }>().edit === '1' && !!profile;
  const [alias, setAlias] = useState(profile?.alias ?? '');
  const [avatar, setAvatar] = useState(profile?.avatar ?? 0);
  const [personality, setPersonality] = useState(profile?.personality ?? '');
  const [activities, setActivities] = useState<Activity[]>(profile?.activities ?? []);
  const [time, setTime] = useState<PreferredTime>(profile?.preferredTime ?? 'Early morning');
  const [areaId, setAreaId] = useState(profile?.areaId ?? 'ibadan-bodija');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const aliasErr = alias ? aliasProblem(alias) : null;
  const personalityErr = looksLikeContactDetails(personality) ? "Leave out phone numbers, emails and social handles. That's for your safety." : null;

  const save = async () => {
    setError(null);
    if (!alias || aliasErr) return setError(aliasErr ?? 'Choose a fitness alias.');
    if (personalityErr) return setError(personalityErr);
    if (activities.length === 0) return setError('Pick at least one activity.');
    setBusy(true);
    try {
      await api.saveProfile({ alias, avatar, personality: personality.trim(), activities, preferredTime: time, areaId });
      await refresh();
      if (editing) router.back();
      else router.replace('/feed');
    } catch (e) {
      setError(errMsg(e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Screen
      back={editing}
      title={editing ? 'Edit profile' : 'Step 3 of 3'}
      footer={<Button label={editing ? 'Save changes' : 'Enter Stridemates'} loading={busy} onPress={save} />}
    >
      <View style={{ gap: 8 }}>
        <Txt variant="h1">{editing ? 'Your Stride Profile' : 'Build your Stride Profile'}</Txt>
        <Txt variant="small" style={{ fontSize: 15, lineHeight: 22 }}>This is the only version of you people see here, so give it some personality.</Txt>
      </View>

      <Field label="Fitness alias" value={alias} onChangeText={setAlias} placeholder="SundayStrider" autoCapitalize="none" autoCorrect={false} maxLength={20}
        error={aliasErr} hint="Not your real name. Letters, numbers and underscores." />

      <View style={{ gap: 10 }}>
        <Txt variant="label">Pick an avatar</Txt>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
          {AVATARS.map((_, i) => (
            <Pressable key={i} accessibilityRole="radio" accessibilityLabel={`Avatar ${i + 1}`} accessibilityState={{ checked: avatar === i }}
              onPress={() => setAvatar(i)}
              style={{ padding: 2, borderRadius: 40, borderWidth: 3, borderColor: avatar === i ? colors.sunrise : 'transparent' }}>
              <Avatar index={i} size={50} />
            </Pressable>
          ))}
        </View>
      </View>

      <Field label="Your stride personality" value={personality} onChangeText={setPersonality} multiline maxLength={280}
        placeholder="Slow walker, fast talker. Out before the sun most days." error={personalityErr}
        hint="Two or three sentences. Who are you when you move?" />

      <View style={{ gap: 10 }}>
        <Txt variant="label">What do you like doing?</Txt>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
          {ACTIVITIES.map((a) => (
            <Pill key={a} label={a} on={activities.includes(a)} onPress={() => setActivities((cur) => (cur.includes(a) ? cur.filter((x) => x !== a) : [...cur, a]))} />
          ))}
        </View>
      </View>

      <View style={{ gap: 10 }}>
        <Txt variant="label">When do you usually move?</Txt>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
          {TIMES.map((t) => <Pill key={t} label={t} on={time === t} onPress={() => setTime(t)} />)}
        </View>
      </View>

      <AreaPicker value={areaId} onChange={setAreaId} />
      <ErrorText error={error} />
    </Screen>
  );
}
