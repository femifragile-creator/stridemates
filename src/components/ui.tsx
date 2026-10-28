import { router } from 'expo-router';
import type { ReactNode } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
  type TextInputProps,
  type TextStyle,
  type ViewStyle,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { colors, fonts, radius } from '../lib/theme';
import { Icon, ICONS } from './Icon';

// ---------- Text ----------
type TxtProps = { children: ReactNode; style?: TextStyle | TextStyle[]; variant?: keyof typeof text; color?: string; numberOfLines?: number };
export function Txt({ children, style, variant = 'body', color, numberOfLines }: TxtProps) {
  return (
    <Text numberOfLines={numberOfLines} style={[text[variant], color ? { color } : null, style as TextStyle]}>
      {children}
    </Text>
  );
}
const text = StyleSheet.create({
  hero: { fontFamily: fonts.display, fontSize: 44, lineHeight: 46, letterSpacing: -1.4, color: colors.track },
  h1: { fontFamily: fonts.display, fontSize: 30, lineHeight: 34, letterSpacing: -0.6, color: colors.track },
  h2: { fontFamily: fonts.display, fontSize: 22, lineHeight: 27, letterSpacing: -0.3, color: colors.track },
  title: { fontFamily: fonts.bold, fontSize: 17, lineHeight: 22, color: colors.track },
  body: { fontFamily: fonts.body, fontSize: 16, lineHeight: 23, color: colors.track },
  small: { fontFamily: fonts.body, fontSize: 14, lineHeight: 20, color: colors.muted },
  label: { fontFamily: fonts.bold, fontSize: 14, lineHeight: 18, color: colors.track },
  tiny: { fontFamily: fonts.bold, fontSize: 12, lineHeight: 16, color: colors.muted, letterSpacing: 0.5 },
});

// ---------- Buttons ----------
type BtnKind = 'primary' | 'dark' | 'secondary' | 'ghost' | 'light';
export function Button({ label, onPress, kind = 'primary', loading, disabled, style }: {
  label: string; onPress?: () => void; kind?: BtnKind; loading?: boolean; disabled?: boolean; style?: ViewStyle;
}) {
  const k = btn[kind];
  const off = disabled || loading;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled: !!off, busy: !!loading }}
      onPress={off ? undefined : onPress}
      style={({ pressed }) => [btn.base, k.box, off && { opacity: 0.55 }, pressed && !off && { opacity: 0.85 }, style]}
    >
      {loading ? <ActivityIndicator color={k.text.color as string} /> : <Text style={[btn.text, k.text]}>{label}</Text>}
    </Pressable>
  );
}
const btn = {
  base: { minHeight: 54, borderRadius: radius.lg, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 20 } as ViewStyle,
  text: { fontFamily: fonts.bold, fontSize: 17 } as TextStyle,
  primary: { box: { backgroundColor: colors.sunrise }, text: { color: '#FFFFFF' } },
  dark: { box: { backgroundColor: colors.track }, text: { color: '#FFFFFF' } },
  secondary: { box: { backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.lineStrong }, text: { color: colors.track } },
  ghost: { box: { backgroundColor: 'transparent', borderWidth: 2, borderColor: colors.muted, borderStyle: 'dashed' }, text: { color: colors.track, fontSize: 15 } },
  light: { box: { backgroundColor: colors.mist }, text: { color: colors.track } },
} as const;

export function LinkButton({ label, onPress, color = colors.sunriseDeep }: { label: string; onPress: () => void; color?: string }) {
  return (
    <Pressable accessibilityRole="button" onPress={onPress} style={{ minHeight: 44, justifyContent: 'center' }}>
      <Text style={{ fontFamily: fonts.bold, fontSize: 15, color, textDecorationLine: 'underline' }}>{label}</Text>
    </Pressable>
  );
}

// ---------- Pills / options ----------
export function Pill({ label, on, onPress }: { label: string; on: boolean; onPress: () => void }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected: on }}
      onPress={onPress}
      style={[pill.box, on && pill.on]}
    >
      <Text style={[pill.text, on && { color: '#FFFFFF' }]}>{label}</Text>
    </Pressable>
  );
}
const pill = StyleSheet.create({
  box: { height: 40, paddingHorizontal: 16, borderRadius: radius.pill, borderWidth: 1, borderColor: colors.lineStrong, backgroundColor: colors.surface, justifyContent: 'center' },
  on: { backgroundColor: colors.track, borderColor: colors.track },
  text: { fontFamily: fonts.medium, fontSize: 14, color: colors.track },
});

export function Option({ label, on, onPress }: { label: string; on: boolean; onPress: () => void }) {
  return (
    <Pressable
      accessibilityRole="radio"
      accessibilityState={{ checked: on }}
      onPress={onPress}
      style={[opt.box, on && opt.on]}
    >
      <Text style={[opt.text, on && { fontFamily: fonts.bold }]}>{label}</Text>
    </Pressable>
  );
}
const opt = StyleSheet.create({
  box: { minHeight: 54, paddingHorizontal: 16, borderRadius: radius.md, borderWidth: 1, borderColor: colors.lineStrong, backgroundColor: colors.surface, justifyContent: 'center' },
  on: { borderWidth: 2, borderColor: colors.track, backgroundColor: colors.soft },
  text: { fontFamily: fonts.medium, fontSize: 15, color: colors.track },
});

export function Chip({ label, tone = 'field' }: { label: string; tone?: 'field' | 'sunrise' | 'muted' }) {
  const t = { field: [colors.fieldSoft, colors.field], sunrise: [colors.sunriseSoft, colors.sunriseDeep], muted: [colors.soft, colors.muted] }[tone];
  return (
    <View style={{ backgroundColor: t[0], borderRadius: radius.pill, paddingHorizontal: 10, paddingVertical: 4, alignSelf: 'flex-start' }}>
      <Text style={{ fontFamily: fonts.bold, fontSize: 12, color: t[1] }}>{label}</Text>
    </View>
  );
}

// ---------- Inputs ----------
export function Field({ label, hint, error, multiline, ...rest }: TextInputProps & { label: string; hint?: string; error?: string | null }) {
  return (
    <View style={{ gap: 8 }}>
      <Text style={text.label}>{label}</Text>
      <TextInput
        accessibilityLabel={label}
        placeholderTextColor="#7A867D"
        multiline={multiline}
        style={[field.input, multiline && field.multi, error ? { borderColor: colors.sunrise } : null]}
        {...rest}
      />
      {error ? <Text style={[text.small, { color: colors.sunriseDeep }]}>{error}</Text> : hint ? <Text style={text.small}>{hint}</Text> : null}
    </View>
  );
}
const field = StyleSheet.create({
  input: { minHeight: 52, borderRadius: radius.md, borderWidth: 1, borderColor: colors.lineStrong, backgroundColor: colors.surface, paddingHorizontal: 16, fontSize: 16, fontFamily: fonts.body, color: colors.track },
  multi: { minHeight: 96, paddingTop: 14, paddingBottom: 14, textAlignVertical: 'top' },
});

// ---------- Layout ----------
export function Screen({ children, back, title, right, scroll = true, footer, dark }: {
  children: ReactNode; back?: boolean | (() => void); title?: string; right?: ReactNode; scroll?: boolean; footer?: ReactNode; dark?: boolean;
}) {
  const bg = dark ? colors.track : colors.mist;
  const onBack = typeof back === 'function' ? back : () => (router.canGoBack() ? router.back() : router.replace('/'));
  const header = back || title || right ? (
    <View style={layout.header}>
      {back ? (
        <Pressable accessibilityRole="button" accessibilityLabel="Back" onPress={onBack} style={layout.back}>
          <Icon d={ICONS.back} color={dark ? colors.onDark : colors.track} />
        </Pressable>
      ) : <View style={{ width: 44 }} />}
      {title ? <Text style={[text.small, { fontFamily: fonts.medium }]}>{title}</Text> : null}
      <View style={{ minWidth: 44, alignItems: 'flex-end' }}>{right}</View>
    </View>
  ) : null;
  const body = scroll ? (
    <ScrollView contentContainerStyle={layout.content} keyboardShouldPersistTaps="handled">{children}</ScrollView>
  ) : (
    <View style={[layout.content, { flex: 1 }]}>{children}</View>
  );
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: bg }} edges={['top', 'bottom']}>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        {header}
        {body}
        {footer ? <View style={layout.footer}>{footer}</View> : null}
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
const layout = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 16, paddingTop: 4 },
  back: { width: 44, height: 44, justifyContent: 'center' },
  content: { padding: 24, paddingTop: 12, gap: 20, flexGrow: 1 },
  footer: { paddingHorizontal: 24, paddingBottom: 16, paddingTop: 8, gap: 10 },
});

export function Card({ children, style, dark }: { children: ReactNode; style?: ViewStyle; dark?: boolean }) {
  return (
    <View style={[{ backgroundColor: dark ? colors.track : colors.surface, borderRadius: radius.xl, borderWidth: dark ? 0 : 1, borderColor: colors.line, padding: 16, gap: 12 }, style]}>
      {children}
    </View>
  );
}

export function Notice({ children, tone = 'field', icon = ICONS.info }: { children: ReactNode; tone?: 'field' | 'sunrise' | 'muted'; icon?: string }) {
  const t = { field: [colors.fieldSoft, colors.field], sunrise: [colors.sunriseSoft, colors.sunriseDeep], muted: [colors.soft, colors.muted] }[tone];
  return (
    <View style={{ flexDirection: 'row', gap: 12, padding: 14, borderRadius: radius.md, backgroundColor: t[0] }}>
      <Icon d={icon} size={22} color={t[1]} />
      <Text style={[text.small, { color: colors.track, flex: 1 }]}>{children}</Text>
    </View>
  );
}

export function ErrorText({ error }: { error: string | null }) {
  if (!error) return null;
  return <Text accessibilityRole="alert" style={[text.small, { color: colors.sunriseDeep }]}>{error}</Text>;
}

export function Loading() {
  return (
    <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.mist }}>
      <ActivityIndicator color={colors.sunrise} />
    </View>
  );
}

export const errMsg = (e: unknown) => (e instanceof Error ? e.message : 'Something went wrong. Please try again.');
