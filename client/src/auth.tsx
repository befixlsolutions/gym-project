import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import type { Profile, PublicUser, Subscription, TrainingPlan } from "@shared/types";
import { api } from "./api";
import { setLanguage } from "./i18n";

export type Session = {
  user: PublicUser;
  profile: Profile | null;
  plan: TrainingPlan | null;
  subscription: Subscription | null;
};

type AuthValue = {
  session: Session | null | undefined;
  refresh: () => Promise<void>;
  setSession: (session: Session | null) => void;
};

const AuthContext = createContext<AuthValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null | undefined>(undefined);

  async function refresh() {
    try {
      const next = await api<Session>("/api/auth/me");
      setSession(next);
      if (next.profile?.locale) await setLanguage(next.profile.locale);
    } catch {
      setSession(null);
    }
  }

  useEffect(() => {
    void refresh();
  }, []);

  const value = useMemo(() => ({ session, refresh, setSession }), [session]);
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const value = useContext(AuthContext);
  if (!value) throw new Error("AuthProvider missing");
  return value;
}
