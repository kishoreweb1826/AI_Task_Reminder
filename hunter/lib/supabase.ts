import 'react-native-url-polyfill/auto';

import AsyncStorage from '@react-native-async-storage/async-storage';
import { createClient, processLock } from '@supabase/supabase-js';

const url = process.env.EXPO_PUBLIC_SUPABASE_URL?.trim();
const key = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY?.trim();

export const supabase = url && key && /^https?:\/\/[^\s/]+/i.test(url)
  ? createClient(url, key, {
      auth: { storage: AsyncStorage, autoRefreshToken: true, persistSession: true,
        detectSessionInUrl: false, lock: processLock },
    })
  : null;

export function requireSupabase() {
  if (!supabase) throw new Error('Add your Supabase URL and public key to hunter/.env.');
  return supabase;
}
