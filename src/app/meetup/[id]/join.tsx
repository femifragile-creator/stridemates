import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';
import { Button, ErrorText, Field, Notice, Screen, Txt, errMsg } from '../../../components/ui';
import { api } from '../../../lib/api';
import { looksLikeContactDetails } from '../../../lib/rules';
import { useSession } from '../../../lib/session';
import { useMeetup } from '../../../lib/useMeetup';

export default function Join() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { meetup } = useMeetup(id);
  const { profile } = useSession();
  const [why, setWhy] = useState('');
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const contact = looksLikeContactDetails(why + ' ' + note);

  const send = async () => {
    if (contact) return;
    setBusy(true);
    setError(null);
    try {
      await api.requestToJoin(id, why, note);
      router.back();
    } catch (e) {
      setError(errMsg(e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Screen back footer={<Button label="Send request" loading={busy} disabled={why.trim().length < 3 || note.trim().length < 3 || contact} onPress={send} />}>
      <View style={{ gap: 8 }}>
        <Txt variant="h1">Say hello to {meetup?.organiser.alias ?? 'the organiser'}</Txt>
        <Txt variant="small" style={{ fontSize: 15, lineHeight: 22 }}>Organisers read every request. A couple of honest lines is plenty.</Txt>
      </View>
      <Field label="Why this meetup?" value={why} onChangeText={setWhy} multiline maxLength={400} placeholder="I walk most mornings on my own and I'd like company." />
      <Field label="A little about you" value={note} onChangeText={setNote} multiline maxLength={400} placeholder="Quiet at first, chatty by the second kilometre."
        error={contact ? "Leave out phone numbers, emails and social handles. That's for your safety." : null} />
      {profile && profile.meetupsCompleted === 0 ? (
        <Notice tone="sunrise">New Striders can join one meetup at a time. After your first stride, everything opens up.</Notice>
      ) : null}
      <ErrorText error={error} />
    </Screen>
  );
}
