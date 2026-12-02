import Slider from '@react-native-community/slider';
import { useState } from 'react';
import { FlatList, Linking, Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Button, Icon, IconButton, Notice } from '@/components/Controls';
import { PlayerControls } from '@/components/PlayerControls';
import { YouTubeMusic } from '@/components/YouTubeMusic';
import { colors, ui } from '@/constants/hunterTheme';
import { supportsBackgroundAudio, usePlayer } from '@/hooks/usePlayer';
import { formatTime } from '@/lib/music';

export default function Music() {
  const player = usePlayer();
  const [source, setSource] = useState<'device' | 'youtube'>('device');

  return <SafeAreaView edges={['top', 'left', 'right']} style={ui.screen}>
    <View style={styles.top}>
      <View style={ui.between}>
        <Text accessibilityRole="header" style={[ui.display, ui.grow]}>Music</Text>
        {source === 'device' && <IconButton icon="refresh" label="Refresh music library"
          onPress={() => void player.load()} disabled={player.loading} />}
      </View>
      <View style={ui.row} accessibilityRole="tablist">
        <Pressable accessibilityRole="tab" accessibilityState={{ selected: source === 'device' }}
          onPress={() => setSource('device')} style={[ui.button, source === 'device' && styles.selected]}>
          <Icon name="phone-portrait-outline" size={17} /><Text style={ui.label}>On device</Text>
        </Pressable>
        <Pressable accessibilityRole="tab" accessibilityState={{ selected: source === 'youtube' }}
          onPress={() => setSource('youtube')} style={[ui.button, source === 'youtube' && styles.selected]}>
          <Icon name="logo-youtube" size={19} /><Text style={ui.label}>YouTube</Text>
        </Pressable>
      </View>
    </View>
    {source === 'youtube' ? <YouTubeMusic /> : <FlatList data={player.tracks} keyExtractor={item => item.id}
      contentContainerStyle={[ui.page, styles.list]} refreshing={player.loading} onRefresh={() => void player.load()}
      ListHeaderComponent={<View style={styles.header}>
        <View style={[ui.card, styles.player]}>
          <View style={styles.art}><Icon name="musical-notes" size={47} color={colors.text} /></View>
          <View style={styles.trackInfo}>
            <Text style={ui.caption}>{player.playing ? 'NOW PLAYING' : player.current ? 'PAUSED' : 'ON-DEVICE PLAYER'}</Text>
            <Text numberOfLines={2} style={[ui.section, styles.center]}>{player.current?.title ?? 'Choose a track'}</Text>
          </View>
          <View style={styles.full}>
            <Slider accessibilityLabel="Playback position" minimumValue={0} maximumValue={player.duration || 1}
              value={Math.min(player.position, player.duration || 1)} disabled={!player.current || !player.duration}
              onSlidingComplete={player.seek} minimumTrackTintColor={colors.text} maximumTrackTintColor={colors.border}
              thumbTintColor={colors.text} />
            <View style={ui.between}><Text style={ui.muted}>{formatTime(player.position)}</Text>
              <Text style={ui.muted}>{formatTime(player.duration)}</Text></View>
          </View>
          <PlayerControls />
          <View style={[ui.row, styles.full]}>
            <Icon name="volume-low-outline" size={19} color={colors.textMuted} />
            <Slider accessibilityLabel="Volume" style={ui.grow} minimumValue={0} maximumValue={1} value={player.volume}
              onValueChange={player.changeVolume} minimumTrackTintColor={colors.text} maximumTrackTintColor={colors.border}
              thumbTintColor={colors.text} />
            <Icon name="volume-high-outline" size={19} color={colors.textMuted} />
          </View>
        </View>
        <View style={ui.between}><Text accessibilityRole="header" style={ui.section}>Library</Text>
          {player.permission === 'granted' && <Text style={ui.muted}>{player.tracks.length} tracks</Text>}</View>
        {!supportsBackgroundAudio && <Notice>Install a HUNTER APK for background playback and lock-screen controls.</Notice>}
        {!!player.error && <Notice icon="alert-circle-outline">{player.error}</Notice>}
      </View>}
      ListEmptyComponent={player.loading ? <Notice>Reading your music library…</Notice>
        : player.permission === 'granted' ? <Notice icon="musical-notes-outline">Copy audio files into the phone’s Music folder, then refresh.</Notice>
        : <View style={ui.card}>
            <Text style={ui.body}>Allow access to play audio files from this phone.</Text>
            <Button label="Allow music access" onPress={() => void player.load(true)} />
            {player.permission === 'denied' && <Button label="Android settings" onPress={() => void Linking.openSettings().catch(() => undefined)} />}
          </View>}
      renderItem={({ item }) => <Pressable accessibilityRole="button" accessibilityLabel={`Play ${item.title}`}
        accessibilityState={{ selected: item.id === player.current?.id }} onPress={() => player.playTrack(item)}
        style={({ pressed }) => [ui.card, ui.row, styles.libraryRow, pressed && ui.pressed]}>
        <Icon name={item.id === player.current?.id ? 'volume-high-outline' : 'musical-note-outline'} color={colors.textMuted} />
        <Text numberOfLines={2} style={[ui.label, ui.grow]}>{item.title}</Text>
        <Text style={ui.muted}>{formatTime(item.duration)}</Text>
      </Pressable>} />}
  </SafeAreaView>;
}

const styles = StyleSheet.create({
  top: { paddingHorizontal: 24, paddingTop: 18, paddingBottom: 6, gap: 12 },
  list: { paddingTop: 8 },
  selected: { borderColor: colors.textMuted },
  header: { gap: 18 },
  player: { alignItems: 'center', gap: 13, padding: 18 },
  art: { width: 113, height: 113, borderRadius: 26, borderWidth: 1, borderColor: colors.border,
    backgroundColor: colors.surfaceHigh, alignItems: 'center', justifyContent: 'center' },
  trackInfo: { alignItems: 'center', gap: 4 },
  center: { textAlign: 'center' },
  full: { alignSelf: 'stretch' },
  libraryRow: { minHeight: 58, paddingVertical: 10, marginTop: -12 },
});
