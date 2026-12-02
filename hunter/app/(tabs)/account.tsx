import { useState } from 'react';
import { Linking, ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Button, Notice, Section } from '@/components/Controls';
import { ui } from '@/constants/hunterTheme';
import { useAuth } from '@/hooks/useAuth';
import { useTasks } from '@/hooks/useTasks';
import { requireSupabase } from '@/lib/supabase';
import { errorText } from '@/lib/tasks';

const reminderText = {
  unknown: 'Checking Android notification permissions…', enabled: 'Task reminders are enabled on this device.',
  denied: 'Allow notifications to receive reminders on this device.',
  error: 'The app could not schedule a reminder. Check notification and Alarms & reminders access in Android settings.',
};

export default function Account() {
  const { session } = useAuth();
  const { notificationStatus, enableNotifications } = useTasks();
  const [working, setWorking] = useState(false);
  const [error, setError] = useState('');

  async function signOut() {
    setWorking(true);
    setError('');
    try {
      const result = await requireSupabase().auth.signOut({ scope: 'local' });
      if (result.error) throw result.error;
    } catch (failure) {
      setError(errorText(failure));
      setWorking(false);
    }
  }

  return <SafeAreaView edges={['top', 'left', 'right']} style={ui.screen}>
    <ScrollView contentContainerStyle={ui.page}>
      <Text accessibilityRole="header" style={ui.display}>Account</Text>
      <View style={ui.card}>
        <Text style={ui.caption}>SIGNED IN AS</Text>
        <Text style={ui.label} selectable>{session?.user.email}</Text>
      </View>
      <Section title="Task reminders">
        <View style={ui.card}>
          <Text accessibilityLiveRegion="polite" style={ui.body}>{reminderText[notificationStatus]}</Text>
          {notificationStatus === 'denied' && <Button label="Allow notifications" onPress={() => void enableNotifications()} />}
          <Button label="Android settings" icon="settings-outline" onPress={() => void Linking.openSettings()
            .catch(failure => setError(errorText(failure)))} />
        </View>
      </Section>
      {!!error && <Notice icon="alert-circle-outline">{error}</Notice>}
      <Button label={working ? 'Signing out…' : 'Sign out'} icon="log-out-outline" disabled={working} onPress={() => void signOut()} />
    </ScrollView>
  </SafeAreaView>;
}
