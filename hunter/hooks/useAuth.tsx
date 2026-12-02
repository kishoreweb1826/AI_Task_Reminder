import type { Session } from '@supabase/supabase-js';
import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { AppState } from 'react-native';

import { clearReminders } from '@/lib/notifications';
import { supabase } from '@/lib/supabase';

const AuthContext = createContext<{ session: Session | null; ready: boolean }>({ session: null, ready: false });

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [ready, setReady] = useState(!supabase);

  useEffect(() => {
    const client = supabase;
    if (!client) return;
    const { data: { subscription } } = client.auth.onAuthStateChange((event, next) => {
      if (event === 'SIGNED_OUT') {
        void clearReminders().catch(() => undefined);
      }
      setSession(next);
      setReady(true);
    });
    const updateRefresh = (state: string) => {
      if (state === 'active') void client.auth.startAutoRefresh();
      else void client.auth.stopAutoRefresh();
    };
    updateRefresh(AppState.currentState);
    const lifecycle = AppState.addEventListener('change', updateRefresh);
    return () => {
      subscription.unsubscribe();
      lifecycle.remove();
      void client.auth.stopAutoRefresh();
    };
  }, []);

  return <AuthContext.Provider value={{ session, ready }}>{children}</AuthContext.Provider>;
}

export const useAuth = () => useContext(AuthContext);
