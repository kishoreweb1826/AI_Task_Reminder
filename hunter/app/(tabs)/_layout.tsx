import { Tabs } from 'expo-router';
import { useState, type ComponentProps } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Icon, type IconName } from '@/components/Controls';
import { UndoBar } from '@/components/UndoBar';
import { VoiceSheet } from '@/components/VoiceSheet';
import { colors, radius, ui } from '@/constants/hunterTheme';
import { useAuth } from '@/hooks/useAuth';
import { PlayerProvider } from '@/hooks/usePlayer';
import { TasksProvider } from '@/hooks/useTasks';

type BarProps = Parameters<NonNullable<ComponentProps<typeof Tabs>['tabBar']>>[0];
const icons: Record<string, IconName> = { index: 'home-outline', tasks: 'checkbox-outline',
  music: 'musical-notes-outline', account: 'person-circle-outline' };

function TabBar({ state, descriptors, navigation, openVoice }: BarProps & { openVoice: () => void }) {
  const { bottom } = useSafeAreaInsets();
  const tabs = state.routes.map((route, index) => {
    const selected = index === state.index;
    const color = selected ? colors.red : colors.textMuted;
    const title = descriptors[route.key].options.title ?? route.name;
    return <Pressable key={route.key} accessibilityRole="tab" accessibilityState={{ selected }}
      onPress={() => {
        const event = navigation.emit({ type: 'tabPress', target: route.key, canPreventDefault: true });
        if (!selected && !event.defaultPrevented) navigation.navigate(route.name, route.params);
      }} style={({ pressed }) => [styles.tab, pressed && ui.pressed]}>
      <Icon name={icons[route.name]} size={21} color={color} />
      <Text style={[styles.tabLabel, { color }]} numberOfLines={1}>{title}</Text>
    </Pressable>;
  });

  return <View style={styles.bottom}>
    <UndoBar />
    <View style={[styles.bar, { paddingBottom: Math.max(bottom, 8) }]}>
      {tabs.slice(0, 2)}
      <View style={styles.micSlot}>
        <Pressable accessibilityRole="button" accessibilityLabel="Open voice assistant" onPress={openVoice}
          style={({ pressed }) => [styles.mic, pressed && ui.pressed]}>
          <Icon name="mic" size={26} color={colors.white} />
        </Pressable>
      </View>
      {tabs.slice(2)}
    </View>
  </View>;
}

export default function TabsLayout() {
  const { session } = useAuth();
  const [voice, setVoice] = useState(false);
  if (!session) return null;

  return <PlayerProvider>
    <TasksProvider userId={session.user.id} key={session.user.id}>
      <Tabs screenOptions={{ headerShown: false, sceneStyle: { backgroundColor: colors.bg } }}
        tabBar={props => <TabBar {...props} openVoice={() => setVoice(true)} />}>
        <Tabs.Screen name="index" options={{ title: 'Home' }} />
        <Tabs.Screen name="tasks" options={{ title: 'Tasks' }} />
        <Tabs.Screen name="music" options={{ title: 'Music' }} />
        <Tabs.Screen name="account" options={{ title: 'Account' }} />
      </Tabs>
      <VoiceSheet visible={voice} onClose={() => setVoice(false)} />
    </TasksProvider>
  </PlayerProvider>;
}

const styles = StyleSheet.create({
  bottom: { backgroundColor: colors.bg },
  bar: { flexDirection: 'row', paddingHorizontal: 10, backgroundColor: colors.surface,
    borderTopWidth: 1, borderColor: colors.border, minHeight: 65 },
  tab: { flex: 1, minHeight: 54, alignItems: 'center', justifyContent: 'center', gap: 3 },
  tabLabel: { fontSize: 11, fontWeight: '600' },
  micSlot: { width: 68, alignItems: 'center' },
  mic: { width: 59, height: 59, marginTop: -13, borderRadius: radius.pill, backgroundColor: colors.red,
    borderWidth: 4, borderColor: colors.bg, alignItems: 'center', justifyContent: 'center' },
});
