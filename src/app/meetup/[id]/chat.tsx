import { useLocalSearchParams } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Pressable, ScrollView, TextInput, View } from 'react-native';
import { Avatar } from '../../../components/Avatar';
import { Icon, ICONS } from '../../../components/Icon';
import { ErrorText, Screen, Txt, errMsg } from '../../../components/ui';
import { api } from '../../../lib/api';
import { timeOf, when } from '../../../lib/format';
import { looksLikeContactDetails } from '../../../lib/rules';
import { colors, fonts, radius } from '../../../lib/theme';
import type { ChatMessage } from '../../../lib/types';
import { useMeetup } from '../../../lib/useMeetup';

export default function Chat() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { meetup } = useMeetup(id);
  const [msgs, setMsgs] = useState<ChatMessage[]>([]);
  const [text, setText] = useState('');
  const [error, setError] = useState<string | null>(null);
  const scroller = useRef<any>(null);

  const load = useCallback(() => api.listMessages(id).then(setMsgs).catch((e) => setError(errMsg(e))), [id]);
  useEffect(() => {
    load();
    return api.onMessages(id, load);
  }, [id, load]);

  const contact = looksLikeContactDetails(text);
  const send = async () => {
    const body = text.trim();
    if (!body || contact) return;
    setText('');
    try { await api.sendMessage(id, body); await load(); } catch (e) { setError(errMsg(e)); setText(body); }
  };

  return (
    <Screen back title={meetup ? `${meetup.activity} · ${when(meetup.startsAt)}` : ''} scroll={false}>
      <View style={{ padding: 10, borderRadius: radius.sm, backgroundColor: colors.fieldSoft, marginTop: -8 }}>
        <Txt variant="small" color={colors.track}>Keep it to the stride. Don't share your phone number, real name or social handles here.</Txt>
      </View>
      <ScrollView ref={scroller} style={{ flex: 1 }} contentContainerStyle={{ gap: 12, paddingVertical: 8 }}
        onContentSizeChange={() => scroller.current?.scrollToEnd({ animated: false })}>
        {msgs.length === 0 && <Txt variant="small" style={{ textAlign: 'center', marginTop: 24 }}>No messages yet. Say hello.</Txt>}
        {msgs.map((m) => m.mine ? (
          <View key={m.id} style={{ alignSelf: 'flex-end', maxWidth: '80%', backgroundColor: colors.track, padding: 12, borderRadius: 18, borderBottomRightRadius: 4 }}>
            <Txt color={colors.onDark} style={{ fontSize: 15 }}>{m.text}</Txt>
          </View>
        ) : (
          <View key={m.id} style={{ flexDirection: 'row', gap: 8, alignItems: 'flex-end', maxWidth: '85%' }}>
            <View style={{ flexShrink: 0 }}><Avatar index={m.avatar} size={30} /></View>
            <View style={{ gap: 4, flexShrink: 1 }}>
              <Txt variant="tiny">{m.alias} · {timeOf(m.sentAt)}</Txt>
              <View style={{ backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.line, padding: 12, borderRadius: 18, borderBottomLeftRadius: 4 }}>
                <Txt style={{ fontSize: 15 }}>{m.text}</Txt>
              </View>
            </View>
          </View>
        ))}
      </ScrollView>
      {contact ? <ErrorText error="That looks like contact details. Keep them off Stridemates for your safety." /> : <ErrorText error={error} />}
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: colors.surface, borderRadius: radius.pill, borderWidth: 1, borderColor: colors.line, paddingLeft: 16, paddingRight: 4 }}>
        <TextInput accessibilityLabel="Message the group" placeholder="Message the group" placeholderTextColor="#7A867D" value={text} onChangeText={setText}
          onSubmitEditing={send} returnKeyType="send" style={{ flex: 1, minHeight: 48, fontFamily: fonts.body, fontSize: 15, color: colors.track }} />
        <Pressable accessibilityRole="button" accessibilityLabel="Send" onPress={send}
          style={{ width: 44, height: 44, borderRadius: 22, backgroundColor: text.trim() && !contact ? colors.sunrise : colors.soft, alignItems: 'center', justifyContent: 'center' }}>
          <Icon d={ICONS.send} size={20} color={text.trim() && !contact ? '#FFFFFF' : colors.muted} />
        </Pressable>
      </View>
    </Screen>
  );
}
