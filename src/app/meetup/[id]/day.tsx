import { router, useLocalSearchParams } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { View } from 'react-native';
import { Avatar } from '../../../components/Avatar';
import { Icon, ICONS } from '../../../components/Icon';
import { Button, Card, Chip, ErrorText, LinkButton, Loading, Screen, Txt, errMsg } from '../../../components/ui';
import { api } from '../../../lib/api';
import { when } from '../../../lib/format';
import { colors, PAIR_COLOURS, radius } from '../../../lib/theme';
import type { BoardEntry } from '../../../lib/types';
import { useMeetup } from '../../../lib/useMeetup';

// Meetup day: the colour + symbol pair, the session code, and the live arrivals board.
export default function Day() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { meetup: m, reload } = useMeetup(id);
  const [board, setBoard] = useState<BoardEntry[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadBoard = useCallback(() => api.board(id).then(setBoard).catch(() => {}), [id]);
  useEffect(() => {
    loadBoard();
    return api.onBoard(id, loadBoard);
  }, [id, loadBoard]);

  if (!m) return <Loading />;
  if (!m.secret) return <Screen back><Txt>The meeting details open once you're confirmed.</Txt></Screen>;

  const colour = PAIR_COLOURS[m.secret.pairColour] ?? colors.track;
  const symbol = (ICONS as Record<string, string>)[m.secret.pairSymbol] ?? ICONS.Star;
  const here = board.filter((b) => b.arrived).length;
  const started = new Date(m.startsAt).getTime() <= Date.now();

  const checkIn = async () => {
    setBusy(true);
    setError(null);
    try { await api.checkIn(id); await Promise.all([reload(), loadBoard()]); } catch (e) { setError(errMsg(e)); } finally { setBusy(false); }
  };

  return (
    <Screen
      back
      footer={m.checkedIn
        ? <Button kind="dark" label="Stride done? Tell us how it went" disabled={!started || m.hasRated} onPress={() => router.push(`/meetup/${id}/rate`)} />
        : <Button label="I am here" loading={busy} onPress={checkIn} />}
    >
      <View>
        <Txt variant="small">{when(m.startsAt)}</Txt>
        <Txt variant="title">{m.landmark}</Txt>
      </View>

      <View style={{ backgroundColor: colour, borderRadius: radius.xxl, padding: 24, gap: 18 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}>
          <View style={{ width: 64, height: 64, borderRadius: 32, backgroundColor: '#FFFFFF', alignItems: 'center', justifyContent: 'center' }}>
            <Icon d={symbol} size={36} color={colour} />
          </View>
          <View>
            <Txt variant="small" color="#FFFFFF">Today's group sign</Txt>
            <Txt variant="h1" color="#FFFFFF">{m.secret.pairColour} {m.secret.pairSymbol}</Txt>
          </View>
        </View>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingTop: 16, borderTopWidth: 1, borderTopColor: 'rgba(255,255,255,0.35)' }}>
          <Txt variant="small" color="#FFFFFF">Session code</Txt>
          <Txt variant="h2" color="#FFFFFF" style={{ letterSpacing: 1 }}>{m.secret.code}</Txt>
        </View>
        <Txt color="#FFFFFF" style={{ fontSize: 14, lineHeight: 20 }}>
          Hold up your screen when you arrive. Anyone showing {m.secret.pairColour} {m.secret.pairSymbol} and this code is your group.
        </Txt>
      </View>

      <View style={{ gap: 10 }}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline' }}>
          <Txt variant="title">Who's here</Txt>
          <Txt variant="small">{here} of {board.length} arrived</Txt>
        </View>
        <Card style={{ paddingVertical: 4, gap: 0 }}>
          {board.map((b, i) => (
            <View key={b.userId} style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 10, borderBottomWidth: i === board.length - 1 ? 0 : 1, borderBottomColor: colors.soft }}>
              <Avatar index={b.avatar} size={36} />
              <Txt style={{ flex: 1, fontSize: 15 }}>{b.alias}{b.isMe ? ' (you)' : ''}</Txt>
              <Chip label={b.arrived ? 'Here' : 'On the way'} tone={b.arrived ? 'field' : 'muted'} />
            </View>
          ))}
        </Card>
      </View>
      <ErrorText error={error} />
      {api.demo && !started ? (
        <Button kind="ghost" label="Demo only: jump to meetup time" onPress={async () => { await api.demo!.startMeetupNow(id); await Promise.all([reload(), loadBoard()]); }} />
      ) : null}
      {m.checkedIn ? <LinkButton label="Something wrong? Report it" onPress={() => router.push(`/meetup/${id}/report`)} /> : null}
    </Screen>
  );
}
