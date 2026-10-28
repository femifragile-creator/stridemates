import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';
import { api } from './api';
import type { Profile } from './types';

type Session = {
  ready: boolean;
  signedIn: boolean;
  phoneVerified: boolean;
  profile: Profile | null;
  refresh: () => Promise<void>;
  setSignedIn: (v: boolean) => void;
};

const Ctx = createContext<Session | null>(null);

export function SessionProvider({ children }: { children: ReactNode }) {
  const [ready, setReady] = useState(false);
  const [signedIn, setSignedIn] = useState(false);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [phoneVerified, setPhoneVerified] = useState(false);

  const refresh = useCallback(async () => {
    const s = await api.hasSession();
    const v = s ? await api.verification().catch(() => ({ email: false, phone: false })) : { email: false, phone: false };
    setSignedIn(s);
    setPhoneVerified(v.phone);
    setProfile(s && v.phone ? await api.getMyProfile().catch(() => null) : null);
  }, []);

  useEffect(() => {
    refresh().finally(() => setReady(true));
  }, [refresh]);

  return <Ctx.Provider value={{ ready, signedIn, phoneVerified, profile, refresh, setSignedIn }}>{children}</Ctx.Provider>;
}

export function useSession(): Session {
  const s = useContext(Ctx);
  if (!s) throw new Error('useSession outside SessionProvider');
  return s;
}
