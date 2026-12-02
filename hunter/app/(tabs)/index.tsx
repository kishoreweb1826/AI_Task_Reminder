import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, RefreshControl, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Icon, IconButton, Notice, Section } from '@/components/Controls';
import { MiniPlayer } from '@/components/PlayerControls';
import { TaskEditor } from '@/components/TaskEditor';
import { TaskRow } from '@/components/TaskRow';
import { colors, ui } from '@/constants/hunterTheme';
import { useClock } from '@/hooks/useClock';
import { useTasks } from '@/hooks/useTasks';
import { dueLabel, errorText, type Task } from '@/lib/tasks';

const segments = Array.from({ length: 36 }, (_, index) => {
  const angle = index * 10 - 90;
  const radians = angle * Math.PI / 180;
  return { left: 44 + Math.cos(radians) * 36, top: 41 + Math.sin(radians) * 36,
    transform: [{ rotate: `${angle + 90}deg` }] } as const;
});

function ProgressRing({ done, total }: { done: number; total: number }) {
  const progress = total ? Math.round(100 * done / total) : 0;
  return <View accessible accessibilityRole="progressbar" accessibilityLabel="Today’s completion"
    accessibilityValue={{ min: 0, max: 100, now: progress }} style={styles.ring}>
    {segments.map((segment, index) => <View key={index} style={[styles.segment, segment,
      { backgroundColor: index < Math.round(segments.length * progress / 100) ? colors.red : colors.border }]} />)}
    <Text style={styles.percent}>{progress}%</Text>
  </View>;
}

export default function Home() {
  const store = useTasks();
  const now = useClock();
  const [draft, setDraft] = useState('');
  const [error, setError] = useState('');
  const [adding, setAdding] = useState(false);
  const [toggling, setToggling] = useState<string>();
  const [editing, setEditing] = useState<Task>();
  const today = new Date(now);
  const start = new Date(today.getFullYear(), today.getMonth(), today.getDate()).getTime();
  const end = new Date(today.getFullYear(), today.getMonth(), today.getDate() + 1).getTime();
  const todayTasks = store.tasks.filter(task => {
    const day = Date.parse(task.due_at ?? task.created_at);
    return day >= start && day < end;
  });
  const done = todayTasks.filter(task => task.status === 'done').length;
  const upcoming = store.tasks.filter(task => task.status === 'pending' && task.due_at && Date.parse(task.due_at) > now).slice(0, 3);
  const hour = today.getHours();
  const greeting = hour < 12 ? 'Good morning' : hour < 18 ? 'Good afternoon' : 'Good evening';

  async function add() {
    const title = draft.trim();
    if (adding || !title) return;
    setAdding(true);
    setError('');
    try {
      await store.save({ title });
      setDraft(current => current.trim() === title ? '' : current);
    } catch (failure) { setError(errorText(failure)); }
    finally { setAdding(false); }
  }

  async function toggle(task: Task) {
    if (toggling) return;
    setToggling(task.id);
    setError('');
    try { await store.changeStatus(task, task.status === 'done' ? 'pending' : 'done'); }
    catch (failure) { setError(errorText(failure)); }
    finally { setToggling(undefined); }
  }

  return <SafeAreaView edges={['top', 'left', 'right']} style={ui.screen}>
    <ScrollView contentContainerStyle={ui.page} keyboardShouldPersistTaps="handled"
      refreshControl={<RefreshControl refreshing={store.loading} onRefresh={() => void store.refresh()} tintColor={colors.text} />}>
      <View style={styles.heading}>
        <View style={ui.between}>
          <View style={styles.brand}><Icon name="pulse" size={15} /><Text style={styles.wordmark}>HUNTER</Text></View>
          <Text style={ui.caption}>{today.toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric' }).toUpperCase()}</Text>
        </View>
        <Text accessibilityRole="header" style={ui.display}>{greeting}</Text>
      </View>

      <View style={[ui.card, ui.between, styles.progress]}>
        <View style={[ui.grow, styles.progressText]}>
          <Text style={ui.caption}>TODAY’S PROGRESS</Text>
          <Text style={styles.count}>{store.loaded ? `${done} / ${todayTasks.length}` : '—'}</Text>
          <Text style={ui.muted}>{store.loaded ? 'Tasks completed' : 'Loading your tasks'}</Text>
        </View>
        <ProgressRing done={done} total={todayTasks.length} />
      </View>

      {!!(error || store.error) && <Notice icon="alert-circle-outline">{error || store.error}</Notice>}
      <Section title="Today's tasks" action={<Pressable accessibilityRole="button" onPress={() => router.navigate('/tasks')}>
        <Text style={ui.muted}>View all ›</Text></Pressable>}>
        {todayTasks.length ? <View style={[ui.card, styles.taskCard]}>
          {todayTasks.slice(0, 4).map((task, index) => <View key={task.id} style={index ? styles.divider : undefined}>
            <TaskRow task={task} now={now} busy={!!toggling} onEdit={() => setEditing(task)} onToggle={() => void toggle(task)} />
          </View>)}
        </View> : <Notice icon="checkbox-outline">{store.loaded ? 'No tasks for today.' : 'Your tasks will appear here.'}</Notice>}
      </Section>

      <Section title="Upcoming reminders">
        {upcoming.length ? <View style={[ui.card, styles.taskCard]}>{upcoming.map((task, index) => (
          <Pressable key={task.id} accessibilityRole="button" onPress={() => setEditing(task)}
            style={[ui.row, styles.reminder, index > 0 && styles.divider]}>
            <Icon name="alarm-outline" size={21} color={colors.textMuted} />
            <View style={ui.grow}>
              <Text numberOfLines={1} style={ui.label}>{task.title}</Text>
              <Text style={ui.muted}>{dueLabel(task.due_at!)}</Text>
            </View>
            <Icon name="chevron-forward" size={16} color={colors.textMuted} />
          </Pressable>
        ))}</View> : <Notice icon="alarm-outline">No upcoming reminders.</Notice>}
      </Section>

      <Section title="Quick add">
        <View style={ui.row}>
          <TextInput accessibilityLabel="Quick add task" maxLength={180} value={draft} onChangeText={setDraft}
            placeholder="What needs doing?" placeholderTextColor={colors.textMuted} style={[ui.input, ui.grow]}
            returnKeyType="done" onSubmitEditing={() => void add()} />
          <IconButton label="Add task" icon="add" raised disabled={adding || !draft.trim()} onPress={() => void add()} />
        </View>
      </Section>
      <MiniPlayer />
    </ScrollView>
    {editing && <TaskEditor task={editing} onClose={() => setEditing(undefined)} />}
  </SafeAreaView>;
}

const styles = StyleSheet.create({
  heading: { gap: 10 },
  brand: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  wordmark: { color: colors.text, fontSize: 13, letterSpacing: 2, fontWeight: '800' },
  progress: { minHeight: 125, paddingVertical: 13 },
  progressText: { gap: 3 },
  count: { color: colors.text, fontSize: 33, fontWeight: '800', letterSpacing: -0.8 },
  ring: { width: 90, height: 90, alignItems: 'center', justifyContent: 'center' },
  segment: { position: 'absolute', width: 2.5, height: 8, borderRadius: 1.3 },
  percent: { color: colors.text, fontWeight: '800', fontSize: 20, fontVariant: ['tabular-nums'] },
  taskCard: { padding: 0, gap: 0 },
  divider: { borderTopWidth: 1, borderColor: colors.border },
  reminder: { minHeight: 61, paddingHorizontal: 16, paddingVertical: 8 },
});
