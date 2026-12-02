import { useMemo, useState } from 'react';
import { FlatList, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Button, Icon, IconButton, Notice } from '@/components/Controls';
import { TaskEditor } from '@/components/TaskEditor';
import { TaskHistory } from '@/components/TaskHistory';
import { TaskRow } from '@/components/TaskRow';
import { colors, ui } from '@/constants/hunterTheme';
import { useClock } from '@/hooks/useClock';
import { useTasks } from '@/hooks/useTasks';
import { errorText, type Status, type Task } from '@/lib/tasks';

const filters = ['Open', 'Done', 'All'] as const;

export default function Tasks() {
  const store = useTasks();
  const now = useClock();
  const [filter, setFilter] = useState<typeof filters[number]>('Open');
  const [search, setSearch] = useState('');
  const [editor, setEditor] = useState<{ task?: Task }>();
  const [history, setHistory] = useState(false);
  const [busy, setBusy] = useState<string>();
  const [error, setError] = useState('');
  const filtered = useMemo(() => store.tasks.filter(task => {
    const matchesFilter = filter === 'All' || (filter === 'Open' ? task.status === 'pending' : task.status === 'done');
    const query = search.trim().toLocaleLowerCase();
    return matchesFilter && [task.title, task.category, task.notes].some(value => value?.toLocaleLowerCase().includes(query));
  }), [filter, search, store.tasks]);

  async function change(task: Task, status: Status) {
    if (busy) return;
    setBusy(task.id);
    setError('');
    try { await store.changeStatus(task, status); }
    catch (failure) { setError(errorText(failure)); void store.refresh(); }
    finally { setBusy(undefined); }
  }

  return <SafeAreaView edges={['top', 'left', 'right']} style={ui.screen}>
    <View style={styles.top}>
      <View style={ui.between}>
        <Text accessibilityRole="header" style={[ui.display, ui.grow]}>Tasks</Text>
        <IconButton icon="time-outline" label="Task history" onPress={() => setHistory(true)} />
        <Button label="New task" icon="add" onPress={() => setEditor({})} />
      </View>
      <View style={[ui.row, styles.search]}>
        <Icon name="search-outline" size={19} color={colors.textMuted} />
        <TextInput accessibilityLabel="Search tasks" placeholder="Search tasks" placeholderTextColor={colors.textMuted}
          value={search} onChangeText={setSearch} style={styles.searchInput} />
      </View>
      <View style={ui.row}>{filters.map(item => <Pressable key={item} accessibilityRole="tab"
        accessibilityState={{ selected: filter === item }} onPress={() => setFilter(item)}
        style={[ui.button, styles.filter, item === filter && styles.selected]}><Text style={ui.label}>{item}</Text></Pressable>)}</View>
      {!!(error || store.error) && <Notice icon="alert-circle-outline">{error || store.error}</Notice>}
    </View>
    <FlatList contentContainerStyle={styles.list} data={filtered} keyExtractor={task => task.id}
      refreshing={store.loading} onRefresh={() => void store.refresh()} keyboardShouldPersistTaps="handled"
      renderItem={({ item }) => <View style={[ui.card, styles.task]}>
        <TaskRow task={item} now={now} busy={!!busy} onEdit={() => setEditor({ task: item })}
          onToggle={() => void change(item, item.status === 'done' ? 'pending' : 'done')}
          onDelete={() => void change(item, 'deleted')} />
      </View>}
      ListEmptyComponent={<Notice icon="checkbox-outline">{store.loading ? 'Loading tasks…' : 'No matching tasks.'}</Notice>} />
    {editor && <TaskEditor task={editor.task} onClose={() => setEditor(undefined)} />}
    {history && <TaskHistory onClose={() => setHistory(false)} />}
  </SafeAreaView>;
}

const styles = StyleSheet.create({
  top: { paddingHorizontal: 24, paddingTop: 18, paddingBottom: 14, gap: 14 },
  search: { borderRadius: 12, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, paddingHorizontal: 13 },
  searchInput: { flex: 1, minHeight: 46, color: colors.text, fontSize: 15 },
  filter: { minHeight: 42, minWidth: 66 },
  selected: { borderColor: colors.textMuted },
  list: { paddingHorizontal: 24, paddingBottom: 24, gap: 8 },
  task: { padding: 0, gap: 0 },
});
