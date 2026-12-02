import { router } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { colors, ui } from '@/constants/hunterTheme';
import { usePlayer } from '@/hooks/usePlayer';
import { Icon, IconButton } from './Controls';

export function PlayerControls() {
  const player = usePlayer();
  const available = !!player.current || player.tracks.length > 0;
  return <View style={ui.row}>
    <IconButton icon="play-skip-back" label="Previous track" onPress={player.previous} disabled={!available} />
    <IconButton raised icon={player.playing ? 'pause' : 'play'} label={player.playing ? 'Pause music' : 'Play music'}
      onPress={player.toggle} disabled={!available} />
    <IconButton icon="play-skip-forward" label="Next track" onPress={player.next} disabled={!available} />
  </View>;
}

export function MiniPlayer() {
  const { current, playing, tracks } = usePlayer();
  return <View style={[ui.card, ui.between, styles.card]}>
    <Pressable accessibilityRole="button" accessibilityLabel="Open music library" onPress={() => router.navigate('/music')}
      style={[ui.row, ui.grow]}>
      <View style={styles.art}><Icon name="musical-note" size={18} color={colors.textMuted} /></View>
      <View style={ui.grow}>
        <Text style={ui.label} numberOfLines={1}>{current?.title ?? 'Music library'}</Text>
        <Text style={ui.muted} numberOfLines={1}>{current ? (playing ? 'Playing' : 'Paused')
          : tracks.length ? `${tracks.length} on-device tracks` : 'Play audio on this phone'}</Text>
      </View>
    </Pressable>
    <PlayerControls />
  </View>;
}

const styles = StyleSheet.create({
  card: { paddingHorizontal: 10, paddingVertical: 10, gap: 2 },
  art: { width: 36, height: 36, borderRadius: 10, backgroundColor: colors.surfaceHigh,
    alignItems: 'center', justifyContent: 'center' },
});
