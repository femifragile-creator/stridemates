import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';
import { Button, ErrorText, LinkButton, Option, Pill, Screen, Txt, errMsg } from '../../../components/ui';
import { api } from '../../../lib/api';
import { useSession } from '../../../lib/session';
import type { Weather } from '../../../lib/types';

const SCORES = [
  { score: 4, label: 'Great energy, I want to go again' },
  { score: 3, label: 'Good, glad I went' },
  { score: 2, label: 'It was okay' },
  { score: 1, label: 'Not great' },
];

// Experience-based, not person-based. A good rating counts for everyone who checked in.
export default function Rate() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { refresh } = useSession();
  const [score, setScore] = useState<number | null>(null);
  const [weather, setWeather] = useState<Weather | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const submit = async () => {
    if (!score) return;
    setBusy(true);
    setError(null);
    try {
      await api.rate(id, score, weather);
      await refresh();
      router.replace(`/meetup/${id}/done`);
    } catch (e) {
      setError(errMsg(e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Screen back footer={<Button label="Submit" disabled={!score} loading={busy} onPress={submit} />}>
      <View style={{ gap: 8 }}>
        <Txt variant="h1">How was the stride?</Txt>
        <Txt variant="small" style={{ fontSize: 15, lineHeight: 22 }}>You're rating the experience, not a person. Nobody sees what you chose.</Txt>
      </View>
      <View style={{ gap: 10 }} accessibilityRole="radiogroup">
        {SCORES.map((s) => <Option key={s.score} label={s.label} on={score === s.score} onPress={() => setScore(s.score)} />)}
      </View>
      <View style={{ gap: 10 }}>
        <Txt variant="label">What was the weather like? (optional)</Txt>
        <View style={{ flexDirection: 'row', gap: 8 }}>
          {(['clear', 'rain', 'heat'] as Weather[]).map((w) => (
            <Pill key={w} label={{ clear: 'Fine', rain: 'Rain', heat: 'Very hot' }[w]} on={weather === w} onPress={() => setWeather(weather === w ? null : w)} />
          ))}
        </View>
      </View>
      <LinkButton label="Something wasn't right? Report it" onPress={() => router.push(`/meetup/${id}/report`)} />
      <ErrorText error={error} />
    </Screen>
  );
}
