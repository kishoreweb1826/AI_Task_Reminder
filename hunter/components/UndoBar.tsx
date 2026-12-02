import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { colors, ui } from '@/constants/hunterTheme';
import { useTasks } from '@/hooks/useTasks';
import { errorText } from '@/lib/tasks';
import { Button, Icon } from './Controls';

export function UndoBar() {
  const { undoTasks, undo } = useTasks();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  if (!undoTasks.length) return null;

  async function restore() {
    setBusy(true);
    setError('');
    try { await undo(); } catch (failure) { setError(errorText(failure)); }
    finally { setBusy(false); }
  }

  return <View style={[ui.card, ui.row, styles.bar]}>
    <Icon name="trash-outline" color={colors.textMuted} />
    <Text accessibilityLiveRegion="polite" style={[ui.body, ui.grow]} numberOfLines={2}>
      {error || (undoTasks.length === 1 ? `Deleted ${undoTasks[0].title}` : `Deleted ${undoTasks.length} tasks`)}
    </Text>
    <Button label="Undo" onPress={() => void restore()} disabled={busy} />
  </View>;
}

const styles = StyleSheet.create({ bar: { marginHorizontal: 16, marginVertical: 6, paddingVertical: 7, paddingHorizontal: 12 } });
