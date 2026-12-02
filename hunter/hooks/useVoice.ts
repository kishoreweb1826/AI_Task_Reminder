import { AudioModule, RecordingPresets, setAudioModeAsync, useAudioRecorder } from 'expo-audio';
import { File } from 'expo-file-system';
import { useState } from 'react';

import { playbackMode } from './usePlayer';

export function useVoice() {
  const recorder = useAudioRecorder(RecordingPresets.HIGH_QUALITY);
  const [recording, setRecording] = useState(false);

  async function start() {
    const permission = await AudioModule.requestRecordingPermissionsAsync();
    if (!permission.granted) throw new Error('Allow microphone access in Android settings to record.');
    await setAudioModeAsync({ ...playbackMode, allowsRecording: true, shouldPlayInBackground: false });
    try {
      await recorder.prepareToRecordAsync();
      recorder.record();
      setRecording(true);
    } catch (failure) {
      await setAudioModeAsync(playbackMode).catch(() => undefined);
      throw failure;
    }
  }

  async function stop(discard = false) {
    try {
      await recorder.stop();
      const uri = recorder.uri;
      if (discard && uri) {
        try { new File(uri).delete(); } catch { /* Android can clear this temporary file. */ }
      }
      return discard ? null : uri;
    } finally {
      setRecording(false);
      await setAudioModeAsync(playbackMode).catch(() => undefined);
    }
  }

  return { recording, start, stop };
}
