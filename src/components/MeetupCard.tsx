import { Pressable, View } from 'react-native';
import { badgeName } from '../lib/badges';
import { spotsLeft, when } from '../lib/format';
import { colors, radius } from '../lib/theme';
import type { MeetupSummary } from '../lib/types';
import { Avatar } from './Avatar';
import { ACTIVITY_ICONS, Icon, ICONS } from './Icon';
import { Chip, Txt } from './ui';

export function ActivityTile({ activity, size = 44 }: { activity: MeetupSummary['activity']; size?: number }) {
  return (
    <View style={{ width: size, height: size, borderRadius: size * 0.27, backgroundColor: colors.sunriseSoft, alignItems: 'center', justifyContent: 'center' }}>
      <Icon d={ACTIVITY_ICONS[activity]} size={size * 0.55} color={colors.sunriseDeep} width={1.8} />
    </View>
  );
}

export function MeetupCard({ m, onPress }: { m: MeetupSummary; onPress: () => void }) {
  const full = m.confirmedCount >= m.maxSize;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${m.activity}, ${when(m.startsAt)}, ${m.landmark}`}
      onPress={onPress}
      style={({ pressed }) => ({ backgroundColor: colors.surface, borderRadius: radius.xl, borderWidth: 1, borderColor: colors.line, padding: 16, gap: 12, opacity: pressed ? 0.9 : 1 })}
    >
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
        <ActivityTile activity={m.activity} />
        <View style={{ flex: 1 }}>
          <Txt variant="title">{m.activity}</Txt>
          <Txt variant="small">{when(m.startsAt)}</Txt>
        </View>
        <Chip label={spotsLeft(m.maxSize, m.confirmedCount)} tone={full ? 'muted' : 'field'} />
      </View>
      {m.vibe ? <Txt style={{ fontSize: 15, lineHeight: 22 }}>“{m.vibe}”</Txt> : null}
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
        <Icon d={ICONS.pin} size={16} color={colors.muted} />
        <Txt variant="small" style={{ flex: 1 }}>{m.landmark}</Txt>
      </View>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, paddingTop: 12, borderTopWidth: 1, borderTopColor: colors.soft }}>
        <Avatar index={m.organiser.avatar} size={28} />
        <Txt variant="label">{m.organiser.alias}</Txt>
        {m.organiser.topBadge ? <Chip label={badgeName(m.organiser.topBadge)} tone="sunrise" /> : null}
      </View>
    </Pressable>
  );
}
