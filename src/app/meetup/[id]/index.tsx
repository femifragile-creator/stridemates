import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { View } from 'react-native';
import { Avatar } from '../../../components/Avatar';
import { Icon, ICONS } from '../../../components/Icon';
import { ActivityTile } from '../../../components/MeetupCard';
import { Button, Card, Chip, ErrorText, LinkButton, Loading, Notice, Screen, Txt, errMsg } from '../../../components/ui';
import { api } from '../../../lib/api';
import type { JoinRequest } from '../../../lib/api/types';
import { badgeName } from '../../../lib/badges';
import { spotsLeft, when } from '../../../lib/format';
import { colors } from '../../../lib/theme';
import { useMeetup } from '../../../lib/useMeetup';

function Row({ label, value, last }: { label: string; value: string; last?: boolean }) {
  return (
    <View style={{ flexDirection: 'row', gap: 12, paddingVertical: 12, borderBottomWidth: last ? 0 : 1, borderBottomColor: colors.soft }}>
      <Txt variant="small" style={{ width: 84 }}>{label}</Txt>
      <Txt style={{ flex: 1, fontSize: 15 }}>{value}</Txt>
    </View>
  );
}

export default function MeetupScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { meetup: m, error, reload } = useMeetup(id);
  const [requests, setRequests] = useState<JoinRequest[]>([]);
  const [busy, setBusy] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);

  useEffect(() => {
    if (m?.isOrganiser) api.joinRequests(id).then(setRequests).catch(() => {});
  }, [m?.isOrganiser, id]);

  if (!m) return error ? <Screen back><ErrorText error={error} /></Screen> : <Loading />;

  const started = new Date(m.startsAt).getTime() <= Date.now();
  const full = m.confirmedCount >= m.maxSize;
  const act = async (fn: () => Promise<unknown>) => {
    setBusy(true);
    setActionError(null);
    try { await fn(); await reload(); } catch (e) { setActionError(errMsg(e)); } finally { setBusy(false); }
  };

  let footer: React.ReactNode = null;
  if (m.myStatus === 'none' || m.myStatus === 'declined') {
    footer = <Button label={full ? 'This meetup is full' : 'Ask to join'} disabled={full || started || m.myStatus === 'declined'} onPress={() => router.push(`/meetup/${id}/join`)} />;
  } else if (m.myStatus === 'confirmed') {
    footer = (
      <>
        {m.checkedIn && started && !m.hasRated
          ? <Button label="Tell us how it went" onPress={() => router.push(`/meetup/${id}/rate`)} />
          : <Button label="Meetup day: check in" onPress={() => router.push(`/meetup/${id}/day`)} />}
        <Button label="Group chat" kind="secondary" onPress={() => router.push(`/meetup/${id}/chat`)} />
      </>
    );
  }

  return (
    <Screen back footer={footer}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}>
        <ActivityTile activity={m.activity} size={60} />
        <View style={{ flex: 1 }}>
          <Txt variant="h1">{m.activity}</Txt>
          <Txt variant="small" style={{ fontSize: 15 }}>{when(m.startsAt)}</Txt>
        </View>
      </View>
      {m.vibe ? <Txt style={{ fontSize: 18, lineHeight: 26 }}>“{m.vibe}”</Txt> : null}

      <Card style={{ paddingVertical: 4, gap: 0 }}>
        <Row label="Where" value={m.landmark} />
        <Row label="Group" value={`${m.confirmedCount} going · ${spotsLeft(m.maxSize, m.confirmedCount)} of ${m.maxSize}`} />
        <Row label="Joining" value={m.approval === 'auto' ? 'First come, first served' : 'Organiser approves each request'} last />
      </Card>

      <Card style={{ flexDirection: 'row', alignItems: 'center' }}>
        <Avatar index={m.organiser.avatar} size={44} />
        <View style={{ flex: 1 }}>
          <Txt variant="label" style={{ fontSize: 15 }}>{m.organiser.alias}</Txt>
          <Txt variant="small">Organiser · {m.organiser.meetupsCompleted} meetups completed</Txt>
        </View>
        {m.organiser.topBadge ? <Chip label={badgeName(m.organiser.topBadge)} tone="sunrise" /> : null}
      </Card>

      {m.isOrganiser && (
        <View style={{ gap: 10 }}>
          <Notice icon={ICONS.flag}>You're organising this one. Your group sign is {m.secret?.pairColour} {m.secret?.pairSymbol}, code {m.secret?.code}.</Notice>
          {requests.length > 0 && <Txt variant="title">Requests to join</Txt>}
          {requests.map((r) => (
            <Card key={r.userId}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                <Avatar index={r.avatar} size={36} />
                <Txt variant="label" style={{ flex: 1 }}>{r.alias}</Txt>
                <Txt variant="small">{r.meetupsCompleted} meetups</Txt>
              </View>
              <Txt style={{ fontSize: 15 }}><Txt variant="label">Why: </Txt>{r.why}</Txt>
              <Txt style={{ fontSize: 15 }}><Txt variant="label">About: </Txt>{r.note}</Txt>
              <View style={{ flexDirection: 'row', gap: 10 }}>
                <Button label="Approve" style={{ flex: 1 }} onPress={() => act(async () => { await api.decideRequest(id, r.userId, true); setRequests((x) => x.filter((y) => y.userId !== r.userId)); })} />
                <Button label="Decline" kind="secondary" style={{ flex: 1 }} onPress={() => act(async () => { await api.decideRequest(id, r.userId, false); setRequests((x) => x.filter((y) => y.userId !== r.userId)); })} />
              </View>
            </Card>
          ))}
        </View>
      )}

      {m.myStatus === 'pending' && (
        <View style={{ gap: 12 }}>
          <Notice icon={ICONS.clock} tone="sunrise">Request sent. We'll let you know when {m.organiser.alias} says yes. Then the group chat opens.</Notice>
          {api.demo ? <Button kind="ghost" label="Demo only: approve my request" loading={busy} onPress={() => act(() => api.demo!.approve(id))} /> : null}
        </View>
      )}
      {m.myStatus === 'declined' && <Notice tone="muted">This one didn't work out. There will be others.</Notice>}
      {(m.myStatus === 'none') && (
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
          <Icon d={ICONS.lock} size={18} color={colors.muted} />
          <Txt variant="small">The group chat and meeting details open once you're confirmed.</Txt>
        </View>
      )}
      {m.myStatus === 'confirmed' && !m.isOrganiser && !m.checkedIn && (
        <LinkButton label="I can't make it any more" onPress={() => act(async () => { await api.leaveMeetup(id); })} />
      )}
      <ErrorText error={actionError} />
    </Screen>
  );
}
