import { DateTimePickerAndroid } from '@react-native-community/datetimepicker';
import { useState } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { colors, ui } from '@/constants/hunterTheme';
import { useTasks } from '@/hooks/useTasks';
import { dueLabel, errorText, priorities, type Priority, type Task } from '@/lib/tasks';
import { Button, IconButton, Notice } from './Controls';

export function TaskEditor({ task, onClose }: { task?: Task; onClose: () => void }) {
  const { save } = useTasks();
  const [title, setTitle] = useState(task?.title ?? '');
  const [notes, setNotes] = useState(task?.notes ?? '');
  const [category, setCategory] = useState(task?.category ?? '');
  const [priority, setPriority] = useState<Priority>(task?.priority ?? 'medium');
  const [due, setDue] = useState(task?.due_at ? new Date(task.due_at) : null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  function pickDate() {
    const initial = due ?? new Date(Date.now() + 5 * 60000);
    DateTimePickerAndroid.open({ value: initial, mode: 'date', onError: failure => setError(failure.message),
      onValueChange: (_, day) => {
        DateTimePickerAndroid.open({ value: initial, mode: 'time', onError: failure => setError(failure.message),
          onValueChange: (_, time) => {
            day.setHours(time.getHours(), time.getMinutes(), 0, 0);
            setDue(day);
          },
        });
      },
    });
  }

  async function submit() {
    if (busy || !title.trim()) return;
    setBusy(true);
    setError('');
    try {
      await save({ title: title.trim(), notes: notes.trim() || null, category: category.trim() || null,
        priority, due_at: due?.toISOString() ?? null }, task);
      onClose();
    } catch (failure) {
      setError(errorText(failure));
      setBusy(false);
    }
  }

  return <Modal animationType="slide" onRequestClose={busy ? () => {} : onClose}>
    <SafeAreaView style={ui.screen}>
      <ScrollView contentContainerStyle={ui.page} keyboardShouldPersistTaps="handled">
        <View style={ui.between}>
          <Text accessibilityRole="header" style={[ui.display, ui.grow]}>{task ? 'Edit task' : 'New task'}</Text>
          <IconButton icon="close" label="Close task editor" onPress={onClose} disabled={busy} />
        </View>
        <View style={styles.field}>
          <Text style={ui.label}>Task name</Text>
          <TextInput accessibilityLabel="Task name" maxLength={180} value={title} onChangeText={setTitle}
            placeholder="What needs doing?" placeholderTextColor={colors.textMuted} style={ui.input} />
        </View>
        <View style={styles.field}>
          <Text style={ui.label}>Due date and time</Text>
          <View style={ui.row}>
            <Button label={due ? dueLabel(due.toISOString()) : 'Set a reminder'} icon="calendar-outline" onPress={pickDate} />
            {due && <IconButton icon="close-circle-outline" label="Clear due date" onPress={() => setDue(null)} />}
          </View>
        </View>
        <View style={styles.field}>
          <Text style={ui.label}>Priority</Text>
          <View style={ui.row}>{priorities.map(value => (
            <Pressable key={value} accessibilityRole="radio" accessibilityState={{ checked: value === priority }}
              onPress={() => setPriority(value)} style={[ui.button, ui.grow, value === priority && styles.selected]}>
              <Text style={[ui.label, styles.capitalize]}>{value}</Text>
            </Pressable>
          ))}</View>
        </View>
        <View style={styles.field}>
          <Text style={ui.label}>Category</Text>
          <TextInput accessibilityLabel="Category" maxLength={80} value={category} onChangeText={setCategory}
            placeholder="Optional" placeholderTextColor={colors.textMuted} style={ui.input} />
        </View>
        <View style={styles.field}>
          <Text style={ui.label}>Notes</Text>
          <TextInput accessibilityLabel="Notes" maxLength={2000} multiline value={notes} onChangeText={setNotes}
            placeholder="Optional" placeholderTextColor={colors.textMuted} style={[ui.input, styles.notes]} />
        </View>
        {!!error && <Notice icon="alert-circle-outline">{error}</Notice>}
        <Button label={busy ? 'Saving…' : 'Save task'} icon="checkmark" disabled={busy || !title.trim()} onPress={() => void submit()} />
      </ScrollView>
    </SafeAreaView>
  </Modal>;
}

const styles = StyleSheet.create({
  field: { gap: 8 },
  selected: { borderColor: colors.textMuted },
  capitalize: { textTransform: 'capitalize' },
  notes: { minHeight: 84, paddingTop: 12, textAlignVertical: 'top' },
});
