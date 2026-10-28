import { router, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Avatar } from '../../components/Avatar';
import { ICONS } from '../../components/Icon';
import { Button, Card, Chip, ErrorText, Field, Notice, Txt, errMsg } from '../../components/ui';
import { api } from '../../lib/api';
import { canCreateGroup } from '../../lib/rules';
import { useSession } from '../../lib/session';
import { colors, fonts, radius } from '../../lib/theme';
import type { GroupAnswer, StrideGroup } from '../../lib/types';

const ANSWERS: { id: GroupAnswer; label: string }[] = [
  { id: 'striding', label: 'Striding: I am showing up' },
  { id: 'sitting_out', label: 'Sitting this one out' },
  { id: 'maybe', label: 'Maybe: I am trying' },
];

function JoinForm({ group, onDone }: { group: StrideGroup; onDone: () => void }) {
  const [why, setWhy] = useState('');
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  return (
    <View style={{ gap: 12 }}>
      <Field label="Why this group?" value={why} onChangeText={setWhy} multiline maxLength={400} />
      <Field label="A little about you" value={note} onChangeText={setNote} multiline maxLength={400} />
      <ErrorText error={error} />
      <Button label="Send request" loading={busy} disabled={why.trim().length < 3 || note.trim().length < 3}
        onPress={async () => { setBusy(true); try { await api.requestGroupJoin(group.id, why, note); onDone(); } catch (e) { setError(errMsg(e)); } finally { setBusy(false); } }} />
    </View>
  );
}

function GroupCard({ g, reload }: { g: StrideGroup; reload: () => void }) {
  const [joining, setJoining] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const member = g.myRole === 'member' || g.myRole === 'organiser';
  return (
    <Card style={{ padding: 20, gap: 14 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
        <View style={{ flex: 1 }}>
          <Txt variant="title">{g.name}</Txt>
          <Txt variant="small">{g.activity} · {g.schedule} · {g.memberCount} members</Txt>
        </View>
        {g.state === 'archived' ? <Chip label="Resting" tone="muted" /> : member ? <Chip label={g.myRole === 'organiser' ? 'Organiser' : 'Member'} /> : g.myRole === 'pending' ? <Chip label="Requested" tone="sunrise" /> : null}
      </View>

      {member ? (
        <View style={{ padding: 16, borderRadius: radius.lg, backgroundColor: colors.track, gap: 12 }}>
          <Txt variant="h2" color={colors.onDark} style={{ fontSize: 20 }}>Striders are moving today. Are you in?</Txt>
          {ANSWERS.map((a) => {
            const on = g.todayAnswer === a.id;
            return (
              <Pressable key={a.id} accessibilityRole="radio" accessibilityState={{ checked: on }}
                onPress={async () => { try { await api.groupCheckIn(g.id, a.id); reload(); } catch (e) { setError(errMsg(e)); } }}
                style={{ minHeight: 48, borderRadius: radius.sm, paddingHorizontal: 16, justifyContent: 'center', backgroundColor: on ? colors.sunrise : 'transparent', borderWidth: on ? 2 : 1, borderColor: on ? colors.sunrise : '#8A968D' }}>
                <Txt color={on ? '#FFFFFF' : colors.onDark} style={{ fontFamily: fonts.bold, fontSize: 15 }}>{a.label}</Txt>
              </Pressable>
            );
          })}
        </View>
      ) : null}

      <View style={{ gap: 8 }}>
        <Txt variant="label">Striding today · {g.stridingToday.length}</Txt>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
          {g.stridingToday.length === 0 ? <Txt variant="small">Nobody yet. Be the first.</Txt> : g.stridingToday.map((p) => (
            <View key={p.userId} style={{ flexDirection: 'row', alignItems: 'center', gap: 6, paddingVertical: 4, paddingLeft: 4, paddingRight: 12, borderRadius: radius.pill, backgroundColor: colors.soft }}>
              <Avatar index={p.avatar} size={24} />
              <Txt variant="small" color={colors.track}>{p.alias}</Txt>
            </View>
          ))}
        </View>
      </View>
      <ErrorText error={error} />
      {g.myRole === 'none' && !joining && <Button kind="secondary" label="Ask to join this group" onPress={() => setJoining(true)} />}
      {joining && <JoinForm group={g} onDone={() => { setJoining(false); reload(); }} />}
    </Card>
  );
}

export default function Groups() {
  const { profile } = useSession();
  const [groups, setGroups] = useState<StrideGroup[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const load = useCallback(() => api.groups(profile!.areaId).then(setGroups).catch((e) => { setError(errMsg(e)); setGroups([]); }), [profile]);
  useFocusEffect(useCallback(() => { load(); }, [load]));
  const unlocked = canCreateGroup(profile!.meetupsCompleted);

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.mist }} edges={['top']}>
      <ScrollView contentContainerStyle={{ padding: 20, gap: 16 }}>
        <Txt variant="h1" style={{ fontSize: 28 }}>Stride Groups</Txt>
        <Txt variant="small" style={{ marginTop: -8 }}>A meetup is the door. A group is the room you walk into after.</Txt>
        <ErrorText error={error} />
        {groups === null ? <ActivityIndicator color={colors.sunrise} /> : groups.map((g) => <GroupCard key={g.id} g={g} reload={load} />)}
        {groups?.length === 0 && <Txt variant="small">No groups near you yet.</Txt>}
        {unlocked ? (
          <Button kind="ghost" label="Start a Stride Group" onPress={() => router.push('/group-new')} />
        ) : (
          <Notice tone="muted" icon={ICONS.lock}>You can start your own Stride Group after your first meetup. Every organiser has shown up in person at least once.</Notice>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}
