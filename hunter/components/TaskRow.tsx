import { Pressable, StyleSheet, Text, View } from 'react-native';

import { colors, ui } from '@/constants/hunterTheme';
import { dueLabel, type Task } from '@/lib/tasks';
import { Icon, IconButton } from './Controls';

export function TaskRow({ task, now, busy, onEdit, onToggle, onDelete }: {
  task: Task; now: number; busy?: boolean; onEdit: () => void; onToggle: () => void; onDelete?: () => void;
}) {
  const done = task.status === 'done';
  const overdue = !done && !!task.due_at && Date.parse(task.due_at) < now;
  const detail = [task.due_at && dueLabel(task.due_at), task.category, task.priority === 'high' && 'High priority']
    .filter(Boolean).join('  ·  ');

  return <View style={[ui.row, styles.row]}>
    <Pressable accessibilityRole="checkbox" accessibilityLabel={`${done ? 'Reopen' : 'Complete'} ${task.title}`}
      accessibilityState={{ checked: done, disabled: busy }} disabled={busy} onPress={onToggle} style={styles.checkArea}>
      <View style={[styles.check, done && styles.checked]}>{done && <Icon name="checkmark" size={15} color={colors.bg} />}</View>
    </Pressable>
    <Pressable accessibilityRole="button" accessibilityLabel={`Edit ${task.title}`} onPress={onEdit}
      style={({ pressed }) => [ui.grow, styles.copy, pressed && ui.pressed]}>
      <Text numberOfLines={2} style={[ui.label, done && styles.done]}>{task.title}</Text>
      {!!detail && <Text numberOfLines={2} style={[ui.muted, overdue && styles.overdue]}>{overdue ? `Overdue · ${detail}` : detail}</Text>}
    </Pressable>
    {onDelete && <IconButton label={`Delete ${task.title}`} icon="trash-outline" disabled={busy} onPress={onDelete} />}
    {!onDelete && <IconButton label={`Edit ${task.title}`} icon="chevron-forward" onPress={onEdit} />}
  </View>;
}

const styles = StyleSheet.create({
  row: { minHeight: 66, paddingRight: 6, paddingVertical: 7, gap: 3 },
  checkArea: { width: 48, height: 46, alignItems: 'center', justifyContent: 'center' },
  check: { width: 22, height: 22, borderRadius: 7, borderWidth: 1, borderColor: colors.textMuted,
    alignItems: 'center', justifyContent: 'center' },
  checked: { backgroundColor: colors.success, borderColor: colors.success },
  copy: { minHeight: 44, justifyContent: 'center', gap: 2 },
  done: { color: colors.textMuted, textDecorationLine: 'line-through' },
  overdue: { color: colors.red },
});
