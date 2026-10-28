import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { Pressable, View } from 'react-native';
import { Avatar } from '../../../components/Avatar';
import { Button, ErrorText, Field, Notice, Option, Screen, Txt, errMsg } from '../../../components/ui';
import { ICONS } from '../../../components/Icon';
import { api } from '../../../lib/api';
import { isUrgent } from '../../../lib/rules';
import { colors, radius } from '../../../lib/theme';
import type { BoardEntry, ReportCategory } from '../../../lib/types';

const CATEGORIES: { id: ReportCategory; label: string }[] = [
  { id: 'disrespect', label: 'Disrespect' },
  { id: 'bullying', label: 'Bullying' },
  { id: 'sexual_harassment', label: 'Sexual harassment' },
  { id: 'physical_threat', label: 'A physical threat' },
  { id: 'theft', label: 'Theft' },
];

export default function Report() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const [people, setPeople] = useState<BoardEntry[]>([]);
  const [who, setWho] = useState<string | null>(null);
  const [category, setCategory] = useState<ReportCategory | null>(null);
  const [details, setDetails] = useState('');
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => { api.board(id).then((b) => setPeople(b.filter((x) => !x.isMe))).catch(() => {}); }, [id]);

  const submit = async () => {
    if (!who || !category) return;
    setBusy(true);
    setError(null);
    try {
      await api.report({ reportedUserId: who, meetupId: id, category, details });
      setSent(true);
    } catch (e) {
      setError(errMsg(e));
    } finally {
      setBusy(false);
    }
  };

  if (sent) {
    return (
      <Screen footer={<Button label="Done" onPress={() => router.back()} />}>
        <Txt variant="h1">Thank you for telling us</Txt>
        <Txt>We review every report. {category && isUrgent(category) ? 'Because this is serious, their account is suspended while we look into it.' : 'We will follow up if we need anything else.'}</Txt>
        <Notice icon={ICONS.shield} tone="sunrise">Your safety matters beyond this app. If you were harmed or threatened, please consider reporting it to the police too.</Notice>
      </Screen>
    );
  }

  return (
    <Screen back footer={<Button label="Send report" disabled={!who || !category} loading={busy} onPress={submit} />}>
      <Txt variant="h1">Report a problem</Txt>
      <View style={{ gap: 10 }}>
        <Txt variant="label">Who was it?</Txt>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
          {people.map((p) => (
            <Pressable key={p.userId} accessibilityRole="radio" accessibilityState={{ checked: who === p.userId }} onPress={() => setWho(p.userId)}
              style={{ flexDirection: 'row', alignItems: 'center', gap: 8, paddingVertical: 6, paddingLeft: 6, paddingRight: 14, borderRadius: radius.pill,
                borderWidth: who === p.userId ? 2 : 1, borderColor: who === p.userId ? colors.track : colors.lineStrong, backgroundColor: colors.surface }}>
              <Avatar index={p.avatar} size={30} />
              <Txt variant="label">{p.alias}</Txt>
            </Pressable>
          ))}
        </View>
      </View>
      <View style={{ gap: 10 }}>
        <Txt variant="label">What happened?</Txt>
        {CATEGORIES.map((c) => <Option key={c.id} label={c.label} on={category === c.id} onPress={() => setCategory(c.id)} />)}
      </View>
      {category && isUrgent(category) ? <Notice tone="sunrise" icon={ICONS.shield}>Serious reports suspend the account straight away while we review.</Notice> : null}
      <Field label="Anything else we should know? (optional)" value={details} onChangeText={setDetails} multiline maxLength={2000} />
      <ErrorText error={error} />
    </Screen>
  );
}
