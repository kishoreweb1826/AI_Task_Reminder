import Constants from 'expo-constants';
import { useEffect, useState } from 'react';
import { ActivityIndicator, AppState, Linking, Modal, ScrollView, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { WebView } from 'react-native-webview';

import { colors, radius, ui } from '@/constants/hunterTheme';
import type { YouTubeVideo } from '@/lib/api';
import { Button, Icon, IconButton, Notice } from './Controls';

const youtubeOrigin = 'https://www.youtube.com';
const appOrigin = `https://${Constants.expoConfig?.android?.package ?? 'app.hunter.assistant'}`;

export function YouTubePlayer({ video, onClose }: { video: YouTubeVideo; onClose: () => void }) {
  const { width } = useWindowDimensions();
  const [error, setError] = useState('');
  const embedUrl = `${youtubeOrigin}/embed/${encodeURIComponent(video.id)}?playsinline=1`;
  const watchUrl = `${youtubeOrigin}/watch?v=${encodeURIComponent(video.id)}`;
  const height = Math.max(200, Math.round((width - 32) * 9 / 16));

  useEffect(() => {
    const subscription = AppState.addEventListener('change', state => {
      if (state !== 'active') onClose();
    });
    return () => subscription.remove();
  }, [onClose]);

  function openLink(url: string) {
    if (!url.startsWith('https://')) return;
    void Linking.openURL(url).then(onClose).catch(() => setError('Could not open this link.'));
  }

  return <Modal animationType="slide" onRequestClose={onClose}>
    <SafeAreaView style={ui.screen}>
      <View style={styles.content}>
        <View style={ui.between}>
          <View style={ui.row}><Icon name="logo-youtube" size={24} /><Text style={ui.section}>YouTube</Text></View>
          <IconButton icon="close" label="Close YouTube player" onPress={onClose} />
        </View>
        <View style={[styles.frame, { height }]}>
          <WebView
            source={{ uri: embedUrl, headers: { Referer: `${appOrigin}/` } }}
            style={styles.browser}
            allowsFullscreenVideo
            startInLoadingState
            renderLoading={() => <View style={styles.loading}><ActivityIndicator color={colors.text} /></View>}
            onOpenWindow={({ nativeEvent }) => openLink(nativeEvent.targetUrl)}
            onError={() => setError('The YouTube player could not load. Use Open in YouTube to try there.')}
            onHttpError={({ nativeEvent }) => {
              if (nativeEvent.url === embedUrl) setError('The YouTube player could not load. Use Open in YouTube to try there.');
            }}
          />
        </View>
      </View>
      <ScrollView contentContainerStyle={styles.details}>
        <View style={styles.videoInfo}>
          <Text accessibilityRole="header" style={ui.section}>{video.title}</Text>
          <Text style={ui.muted}>{video.channel}</Text>
        </View>
        {!!error && <Notice icon="alert-circle-outline">{error}</Notice>}
        <Button label="Open in YouTube" icon="open-outline" onPress={() => openLink(watchUrl)} />
      </ScrollView>
    </SafeAreaView>
  </Modal>;
}

const styles = StyleSheet.create({
  content: { padding: 16, gap: 14 },
  details: { paddingHorizontal: 16, paddingBottom: 16, gap: 14 },
  frame: { borderRadius: radius.card, backgroundColor: '#000000', overflow: 'hidden' },
  browser: { backgroundColor: '#000000' },
  loading: { ...StyleSheet.absoluteFill, alignItems: 'center', justifyContent: 'center', backgroundColor: '#000000' },
  videoInfo: { gap: 4 },
});
