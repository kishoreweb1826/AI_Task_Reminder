import * as Speech from 'expo-speech';
import { useCallback, useRef, useState } from 'react';
import { FlatList, Image, Keyboard, Linking, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';

import { colors, ui } from '@/constants/hunterTheme';
import { usePlayer } from '@/hooks/usePlayer';
import { searchYouTubeMusic, type YouTubeVideo } from '@/lib/api';
import { errorText } from '@/lib/tasks';
import { Button, Icon, Notice } from './Controls';
import { YouTubePlayer } from './YouTubePlayer';

export function YouTubeMusic() {
  const { pause } = usePlayer();
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<YouTubeVideo[]>([]);
  const [busy, setBusy] = useState(false);
  const [searched, setSearched] = useState(false);
  const [error, setError] = useState('');
  const [video, setVideo] = useState<YouTubeVideo | null>(null);
  const pending = useRef(false);
  const closePlayer = useCallback(() => setVideo(null), []);

  async function search() {
    const text = query.trim();
    if (pending.current || !text) return;
    pending.current = true;
    setBusy(true);
    setError('');
    setResults([]);
    Keyboard.dismiss();
    try {
      setResults(await searchYouTubeMusic(text));
      setSearched(true);
    } catch (failure) {
      setError(errorText(failure));
    } finally {
      pending.current = false;
      setBusy(false);
    }
  }

  function select(item: YouTubeVideo) {
    pause();
    void Speech.stop().catch(() => undefined);
    setVideo(item);
  }

  function openPolicy(url: string) {
    void Linking.openURL(url).catch(() => setError('Could not open this link.'));
  }

  return <>
    <FlatList data={results} keyExtractor={item => item.id} style={ui.grow}
      keyboardShouldPersistTaps="handled" contentContainerStyle={[ui.page, styles.list]}
      ListHeaderComponent={<View style={styles.header}>
        <View style={ui.row}><Icon name="logo-youtube" size={22} /><Text style={ui.section}>Search YouTube</Text></View>
        <View style={ui.row}>
          <TextInput accessibilityLabel="Search YouTube music" placeholder="Song, artist, or channel"
            placeholderTextColor={colors.textMuted} value={query} onChangeText={setQuery} maxLength={150}
            returnKeyType="search" onSubmitEditing={() => void search()} style={[ui.input, ui.grow]} />
          <Button label="Search" icon="search-outline" disabled={busy || !query.trim()} onPress={() => void search()} />
        </View>
        <Text style={ui.muted}>HUNTER sends your search to YouTube. The player shares playback and device data with Google.</Text>
        <View style={styles.policyLinks}>
          <Text accessibilityRole="link" style={styles.link} onPress={() => openPolicy('https://www.youtube.com/t/terms')}>YouTube Terms</Text>
          <Text accessibilityRole="link" style={styles.link} onPress={() => openPolicy('https://policies.google.com/privacy')}>Google Privacy Policy</Text>
        </View>
        {!!error && <Notice icon="alert-circle-outline">{error}</Notice>}
      </View>}
      ListEmptyComponent={busy ? <Notice icon="search-outline">Searching YouTube…</Notice>
        : searched && !error ? <Notice icon="musical-notes-outline">No embeddable music videos matched. Try another search.</Notice> : null}
      renderItem={({ item }) => <Pressable accessibilityRole="button" accessibilityLabel={`Watch ${item.title}`}
        onPress={() => select(item)} style={({ pressed }) => [ui.card, ui.row, styles.video, pressed && ui.pressed]}>
        {item.thumbnail_url ? <Image accessibilityIgnoresInvertColors source={{ uri: item.thumbnail_url }}
          resizeMode="contain" style={styles.thumbnail} /> : <View style={[styles.thumbnail, styles.placeholder]}>
          <Icon name="musical-note-outline" color={colors.textMuted} />
        </View>}
        <View style={ui.grow}>
          <Text numberOfLines={3} style={ui.label}>{item.title}</Text>
          <Text numberOfLines={1} style={ui.muted}>{item.channel}</Text>
        </View>
        <Icon name="chevron-forward" size={17} color={colors.textMuted} />
      </Pressable>}
    />
    {!!video && <YouTubePlayer key={video.id} video={video} onClose={closePlayer} />}
  </>;
}

const styles = StyleSheet.create({
  list: { paddingTop: 8, gap: 10 },
  header: { gap: 11, paddingBottom: 4 },
  policyLinks: { flexDirection: 'row', flexWrap: 'wrap', gap: 16 },
  link: { ...ui.muted, textDecorationLine: 'underline', minHeight: 24 },
  video: { gap: 11, padding: 9 },
  thumbnail: { width: 92, height: 52, borderRadius: 7, backgroundColor: colors.surfaceHigh },
  placeholder: { alignItems: 'center', justifyContent: 'center' },
});
