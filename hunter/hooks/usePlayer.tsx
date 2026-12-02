import { setAudioModeAsync, useAudioPlayer, useAudioPlayerStatus } from 'expo-audio';
import Constants, { ExecutionEnvironment } from 'expo-constants';
import * as Speech from 'expo-speech';
import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from 'react';

import { loadTracks, type Track } from '@/lib/music';
import { errorText } from '@/lib/tasks';

export const supportsBackgroundAudio = Constants.executionEnvironment !== ExecutionEnvironment.StoreClient;
export const playbackMode = {
  allowsRecording: false, playsInSilentMode: true, shouldPlayInBackground: supportsBackgroundAudio,
  interruptionMode: 'doNotMix',
} as const;

const PlayerContext = createContext<ReturnType<typeof useMusicPlayer> | null>(null);

function useMusicPlayer() {
  const player = useAudioPlayer(null, { updateInterval: 500 });
  const status = useAudioPlayerStatus(player);
  const [tracks, setTracks] = useState<Track[]>([]);
  const [current, setCurrent] = useState<Track>();
  const [loading, setLoading] = useState(false);
  const [permission, setPermission] = useState<'unknown' | 'denied' | 'granted'>('unknown');
  const [volume, setVolume] = useState(1);
  const [error, setError] = useState('');
  const loadRevision = useRef(0);
  const playRevision = useRef(0);
  const finished = useRef(false);

  const load = useCallback(async (request = false) => {
    const revision = ++loadRevision.current;
    setLoading(true);
    try {
      const items = await loadTracks(request);
      if (revision !== loadRevision.current) return;
      setPermission(items ? 'granted' : 'denied');
      setTracks(items ?? []);
      if (!items) {
        playRevision.current += 1;
        player.pause();
        if (supportsBackgroundAudio) player.setActiveForLockScreen(false);
        setCurrent(undefined);
      }
      setError('');
    } catch (failure) {
      if (revision === loadRevision.current) setError(errorText(failure));
    } finally {
      if (revision === loadRevision.current) setLoading(false);
    }
  }, [player]);

  useEffect(() => {
    void load();
    return () => { loadRevision.current += 1; playRevision.current += 1; };
  }, [load]);

  const play = useCallback(async (track: Track, replace: boolean) => {
    const revision = ++playRevision.current;
    try {
      await Speech.stop();
      await setAudioModeAsync(playbackMode);
      if (revision !== playRevision.current) return;
      if (replace) player.replace({ uri: track.uri, name: track.title });
      if (supportsBackgroundAudio) {
        player.setActiveForLockScreen(true, { title: track.title, artist: 'HUNTER' },
          { showSeekBackward: true, showSeekForward: true });
      }
      player.play();
      setCurrent(track);
      setError('');
    } catch (failure) {
      if (revision === playRevision.current) setError(errorText(failure));
    }
  }, [player]);

  const move = useCallback((direction: number) => {
    if (!tracks.length) return;
    const index = tracks.findIndex(track => track.id === current?.id);
    const target = index === -1 ? (direction > 0 ? 0 : tracks.length - 1)
      : (index + direction + tracks.length) % tracks.length;
    void play(tracks[target], true);
  }, [current?.id, play, tracks]);

  useEffect(() => {
    if (status.didJustFinish && !finished.current) move(1);
    finished.current = status.didJustFinish;
  }, [move, status.didJustFinish]);

  function pause() {
    playRevision.current += 1;
    if (player.playing) player.pause();
  }

  function toggle() {
    if (player.playing) pause();
    else if (current) void play(current, false);
    else if (tracks[0]) void play(tracks[0], true);
  }

  return {
    tracks, current, playing: status.playing, duration: status.duration || current?.duration || 0,
    position: status.currentTime, permission, loading, error, volume, load, toggle, pause,
    playTrack: (track: Track) => void play(track, track.id !== current?.id),
    next: () => move(1), previous: () => move(-1),
    seek: (time: number) => void player.seekTo(time).catch(failure => setError(errorText(failure))),
    changeVolume: (value: number) => { player.volume = value; setVolume(value); },
  };
}

export function PlayerProvider({ children }: { children: ReactNode }) {
  const player = useMusicPlayer();
  return <PlayerContext.Provider value={player}>{children}</PlayerContext.Provider>;
}

export function usePlayer() {
  const player = useContext(PlayerContext);
  if (!player) throw new Error('The music player is unavailable.');
  return player;
}
