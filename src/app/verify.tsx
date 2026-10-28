import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';
import { ICONS } from '../components/Icon';
import { Button, ErrorText, Field, Notice, Screen, Txt, errMsg } from '../components/ui';
import { api } from '../lib/api';
import { useSession } from '../lib/session';

type Step = 'email' | 'emailCode' | 'phone' | 'phoneCode';

// Both email and phone are required. Neither is ever shown to other users.
export default function Verify() {
  const { refresh } = useSession();
  const resume = useLocalSearchParams<{ step?: string }>().step === 'phone';
  const [step, setStep] = useState<Step>(resume ? 'phone' : 'email');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('+234');
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const run = async (fn: () => Promise<void>, next: Step | 'done') => {
    setBusy(true);
    setError(null);
    try {
      await fn();
      setCode('');
      if (next === 'done') {
        await refresh();
        router.replace('/profile-setup');
      } else setStep(next);
    } catch (e) {
      setError(errMsg(e));
    } finally {
      setBusy(false);
    }
  };

  const demoHint = api.mode === 'demo' ? ' Demo mode: any 6 digits work.' : '';

  return (
    <Screen
      back
      title={step.startsWith('email') ? 'Step 1 of 3' : 'Step 2 of 3'}
      footer={
        step === 'email' ? <Button label="Send email code" loading={busy} onPress={() => run(() => api.startEmail(email.trim()), 'emailCode')} />
        : step === 'emailCode' ? <Button label="Confirm email" loading={busy} onPress={() => run(() => api.confirmEmail(email.trim(), code.trim()), 'phone')} />
        : step === 'phone' ? <Button label="Send SMS code" loading={busy} onPress={() => run(() => api.startPhone(phone.replace(/\s/g, '')), 'phoneCode')} />
        : <Button label="Confirm phone" loading={busy} onPress={() => run(() => api.confirmPhone(phone.replace(/\s/g, ''), code.trim()), 'done')} />
      }
    >
      <View style={{ gap: 10 }}>
        <Txt variant="h1">First, let's check it's really you</Txt>
        <Txt variant="small" style={{ fontSize: 15, lineHeight: 22 }}>
          We ask for an email and a phone number to keep everyone safe. Nobody on Stridemates will ever see them.
        </Txt>
      </View>

      {step === 'email' && (
        <Field label="Email" value={email} onChangeText={setEmail} placeholder="you@example.com" keyboardType="email-address" autoCapitalize="none" autoComplete="email" textContentType="emailAddress" />
      )}
      {step === 'emailCode' && (
        <Field label={`Code sent to ${email}`} value={code} onChangeText={setCode} placeholder="6-digit code" keyboardType="number-pad" maxLength={6} autoComplete="one-time-code" hint={'Check your inbox.' + demoHint} />
      )}
      {step === 'phone' && (
        <Field label="Phone number" value={phone} onChangeText={setPhone} placeholder="+234 800 000 0000" keyboardType="phone-pad" autoComplete="tel" textContentType="telephoneNumber" hint="Include the country code." />
      )}
      {step === 'phoneCode' && (
        <Field label={`Code sent to ${phone}`} value={code} onChangeText={setCode} placeholder="6-digit code" keyboardType="number-pad" maxLength={6} autoComplete="sms-otp" hint={'Check your messages.' + demoHint} />
      )}
      <ErrorText error={error} />

      <Notice icon={ICONS.shield}>
        If an account is removed for harming others, its email and phone number can never be used to sign up again.
      </Notice>
    </Screen>
  );
}
