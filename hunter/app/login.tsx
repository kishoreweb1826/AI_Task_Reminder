import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Button, Icon, Notice } from '@/components/Controls';
import { colors, ui } from '@/constants/hunterTheme';
import { supabase } from '@/lib/supabase';
import { errorText } from '@/lib/tasks';

export default function Login() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [creating, setCreating] = useState(false);
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState('');

  async function submit() {
    if (!supabase || busy || !email.trim() || !password) return;
    setBusy(true);
    setFeedback('');
    const credentials = { email: email.trim(), password };
    try {
      const result = creating ? await supabase.auth.signUp(credentials)
        : await supabase.auth.signInWithPassword(credentials);
      if (result.error) throw result.error;
      if (creating && !result.data.session) {
        setCreating(false);
        setFeedback('Check your email to confirm your account, then sign in.');
      }
    } catch (failure) {
      setFeedback(errorText(failure));
    } finally {
      setBusy(false);
    }
  }

  return <SafeAreaView style={ui.screen}>
    <ScrollView contentContainerStyle={[ui.page, styles.page]} keyboardShouldPersistTaps="handled">
      <View style={styles.brand}>
        <View style={styles.mark}><Icon name="pulse" size={34} /></View>
        <Text accessibilityRole="header" style={styles.wordmark}>HUNTER</Text>
        <Text style={ui.muted}>Voice assistant, tasks, and music</Text>
      </View>
      <View style={[ui.card, styles.form]}>
        <Text style={ui.section}>{creating ? 'Create your account' : 'Sign in'}</Text>
        <View style={styles.field}>
          <Text style={ui.label}>Email</Text>
          <TextInput accessibilityLabel="Email" editable={!!supabase && !busy} value={email} onChangeText={setEmail}
            keyboardType="email-address" autoComplete="email" autoCapitalize="none" style={ui.input} />
        </View>
        <View style={styles.field}>
          <Text style={ui.label}>Password</Text>
          <TextInput accessibilityLabel="Password" editable={!!supabase && !busy} value={password} onChangeText={setPassword}
            secureTextEntry autoComplete={creating ? 'new-password' : 'current-password'} style={ui.input}
            returnKeyType="go" onSubmitEditing={() => void submit()} />
        </View>
        {!!feedback && <Text accessibilityLiveRegion="polite" style={ui.muted}>{feedback}</Text>}
        <Button label={busy ? 'Please wait…' : creating ? 'Create account' : 'Sign in'} icon="arrow-forward"
          disabled={!supabase || busy || !email.trim() || !password} onPress={() => void submit()} />
        <Pressable accessibilityRole="button" disabled={busy || !supabase} style={styles.switch} onPress={() => {
          setCreating(!creating);
          setFeedback('');
        }}><Text style={ui.label}>{creating ? 'Use an existing account' : 'Create an account'}</Text></Pressable>
      </View>
      {!supabase && <Notice>Connect a Supabase project in hunter/.env to enable sign-in.</Notice>}
    </ScrollView>
  </SafeAreaView>;
}

const styles = StyleSheet.create({
  page: { justifyContent: 'center', maxWidth: 520, width: '100%', alignSelf: 'center' },
  brand: { alignItems: 'flex-start', gap: 8, marginBottom: 6 },
  mark: { width: 62, height: 62, borderRadius: 19, backgroundColor: colors.surfaceHigh, borderWidth: 1,
    borderColor: colors.border, alignItems: 'center', justifyContent: 'center' },
  wordmark: { color: colors.text, fontSize: 55, fontWeight: '900', letterSpacing: -3 },
  form: { gap: 14 },
  field: { gap: 7 },
  switch: { minHeight: 44, alignItems: 'center', justifyContent: 'center' },
});
