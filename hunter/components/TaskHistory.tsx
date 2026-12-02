import { useEffect, useState } from 'react';
import { FlatList, Modal, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ui } from '@/constants/hunterTheme';
import { dueLabel, errorText, listTaskEvents, type TaskEvent } from '@/lib/tasks';
import { IconButton, Notice } from './Controls';

export function TaskHistory({ onClose }: { onClose: () => void }) {
  const [events, setEvents] = useState<TaskEvent[]>([]);
  const [status, setStatus] = useState('Loading recent activity…');

  useEffect(() => {
    let active = true;
    void listTaskEvents().then(rows => {
      if (active) { setEvents(rows); setStatus('No task activity yet.'); }
    }).catch(failure => { if (active) setStatus(errorText(failure)); });
    return () => { active = false; };
  }, []);

  return <Modal animationType="slide" onRequestClose={onClose}>
    <SafeAreaView style={ui.screen}>
      <View style={[ui.between, styles.header]}>
        <Text accessibilityRole="header" style={[ui.display, ui.grow]}>Task history</Text>
        <IconButton label="Close task history" icon="close" onPress={onClose} />
      </View>
      <FlatList contentContainerStyle={styles.list} data={events} keyExtractor={event => String(event.id)}
        ListEmptyComponent={<Notice icon="time-outline">{status}</Notice>}
        renderItem={({ item }) => <View style={ui.card}>
          <Text style={ui.label}>{item.task?.title ?? 'Task'}</Text>
          <Text style={ui.muted}>{item.action[0].toUpperCase() + item.action.slice(1)} · {dueLabel(item.created_at)}</Text>
        </View>} />
    </SafeAreaView>
  </Modal>;
}

const styles = StyleSheet.create({
  header: { paddingHorizontal: 24, paddingTop: 18, paddingBottom: 14 },
  list: { paddingHorizontal: 24, paddingBottom: 24, gap: 8 },
});
