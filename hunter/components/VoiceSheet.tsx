import * as Speech from 'expo-speech';
import { useEffect, useRef, useState } from 'react';
import { Linking, Modal, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { colors, radius, ui } from '@/constants/hunterTheme';
import { usePlayer } from '@/hooks/usePlayer';
import { useTasks } from '@/hooks/useTasks';
import { useVoice } from '@/hooks/useVoice';
import { chat, transcribe, type Message } from '@/lib/api';
import { errorText } from '@/lib/tasks';
import { Icon, IconButton, Notice } from './Controls';
import { UndoBar } from './UndoBar';

const suggestions = ['What’s the weather in Chennai?', 'Convert 100 USD to INR', 'What tasks are open?'];
const urlPattern = /(https?:\/\/[^\s<>)\]]+)/g;

export function VoiceSheet({ visible, onClose }: { visible: boolean; onClose: () => void }) {
  const player = usePlayer();
  const voice = useVoice();
  const { applyChanges } = useTasks();
  const [messages, setMessages] = useState<Message[]>([]);
  const [draft, setDraft] = useState('');
  const [pending, setPending] = useState('');
  const [stage, setStage] = useState('');
  const [error, setError] = useState('');
  const [readAloud, setReadAloud] = useState(true);
  const locked = useRef(false);
  const scroll = useRef<ScrollView>(null);
  const stopRef = useRef<() => void>(() => {});

  function speak(content: string) {
    player.pause();
    void Speech.stop().then(() => {
      const spoken = content.replace(urlPattern, '').replace(/[*`#]/g, '').trim();
      if (spoken) Speech.speak(spoken, { onError: () => setError('Android could not read the reply aloud.') });
    }).catch(failure => setError(errorText(failure)));
  }

  async function send(content: string, fromVoice = false) {
    const text = content.trim();
    if (!text) throw new Error('No speech was detected. Try speaking again.');
    const user: Message = { role: 'user', content: text };
    setPending(text);
    setStage('Thinking…');
    try {
      const result = await chat([...messages, user]);
      applyChanges(result.changed_tasks);
      const reply: Message = { role: 'assistant', content: result.reply };
      setMessages(current => [...current, user, reply].slice(-40));
      if (!fromVoice) setDraft(current => current.trim() === text ? '' : current);
      if (readAloud) speak(result.reply);
    } catch (failure) {
      if (fromVoice) setDraft(text);
      throw failure;
    } finally {
      setPending('');
    }
  }

  async function run(work: () => Promise<void>, label: string) {
    if (locked.current) return;
    locked.current = true;
    setError('');
    setStage(label);
    try { await work(); } catch (failure) { setError(errorText(failure)); }
    finally { locked.current = false; setStage(''); }
  }

  function pressMic() {
    if (voice.recording) {
      void run(async () => {
        const uri = await voice.stop();
        if (!uri) throw new Error('No recording was saved. Try recording again.');
        await send(await transcribe(uri), true);
      }, 'Transcribing…');
    } else {
      void run(async () => {
        player.pause();
        await Speech.stop();
        await voice.start();
      }, 'Opening microphone…');
    }
  }

  stopRef.current = pressMic;
  useEffect(() => {
    if (!voice.recording) return;
    const timer = setTimeout(() => stopRef.current(), 120000);
    return () => clearTimeout(timer);
  }, [voice.recording]);

  function close() {
    if (locked.current) return;
    if (voice.recording) void run(async () => { await voice.stop(true); onClose(); }, 'Closing microphone…');
    else onClose();
  }

  function submit(value: string) {
    if (!voice.recording && value.trim()) void run(() => send(value), 'Thinking…');
  }

  return <Modal visible={visible} animationType="slide" onRequestClose={close}>
    <SafeAreaView style={ui.screen}>
      <View style={[ui.between, styles.header]}>
        <Text accessibilityRole="header" style={[ui.display, ui.grow]}>Assistant</Text>
        <IconButton icon={readAloud ? 'volume-high-outline' : 'volume-mute-outline'}
          label={readAloud ? 'Mute spoken replies' : 'Enable spoken replies'} onPress={() => {
            if (readAloud) void Speech.stop().catch(() => undefined);
            setReadAloud(!readAloud);
          }} />
        <IconButton icon="close" label="Close assistant" disabled={!!stage} onPress={close} />
      </View>
      <ScrollView ref={scroll} style={ui.grow} contentContainerStyle={styles.thread} keyboardShouldPersistTaps="handled"
        onContentSizeChange={() => scroll.current?.scrollToEnd({ animated: true })}>
        {!messages.length && !pending && <View style={styles.suggestions}>
          <View style={styles.assistantIcon}><Icon name="pulse" size={35} /></View>
          <Text style={ui.section}>How can I help?</Text>
          {suggestions.map(suggestion => <Pressable key={suggestion} onPress={() => submit(suggestion)}
            disabled={!!stage || voice.recording} accessibilityRole="button" style={[ui.button, styles.suggestion]}>
            <Text style={[ui.body, ui.grow]}>{suggestion}</Text><Icon name="arrow-up-outline" color={colors.textMuted} />
          </Pressable>)}
        </View>}
        {[...messages, ...(pending ? [{ role: 'user', content: pending } as const] : [])].map((message, index) => (
          <View key={index} style={[ui.card, message.role === 'user' ? styles.userBubble : styles.replyBubble]}>
            <Text style={ui.caption}>{message.role === 'user' ? 'YOU' : 'HUNTER'}</Text>
            <Text selectable style={ui.body}>{message.content.split(urlPattern).map((part, position) => position % 2
              ? <Text key={position} style={styles.link} onPress={() => void Linking.openURL(part.replace(/[.,!?]+$/, ''))
                .catch(failure => setError(errorText(failure)))}>{part}</Text> : part)}</Text>
          </View>
        ))}
        {!!error && <Notice icon="alert-circle-outline">{error}</Notice>}
      </ScrollView>
      <UndoBar />
      <View style={styles.composer}>
        <View style={styles.micArea}>
          <Pressable accessibilityRole="button" accessibilityLabel={voice.recording ? 'Stop recording and send' : 'Start recording'}
            disabled={!!stage} onPress={pressMic} style={({ pressed }) => [styles.mic, stage && ui.disabled, pressed && ui.pressed]}>
            <Icon name={voice.recording ? 'stop' : 'mic'} size={28} color={colors.white} />
          </Pressable>
          <Text accessibilityLiveRegion="polite" style={ui.muted}>{stage || (voice.recording ? 'Listening · tap to send' : 'Tap to talk')}</Text>
        </View>
        <View style={ui.row}>
          <TextInput accessibilityLabel="Message HUNTER" style={[ui.input, ui.grow]} maxLength={5000}
            value={draft} onChangeText={setDraft} placeholder="Type a message" placeholderTextColor={colors.textMuted}
            returnKeyType="send" onSubmitEditing={() => submit(draft)} editable={!voice.recording && !stage} />
          <IconButton raised icon="arrow-up" label="Send message" disabled={!!stage || voice.recording || !draft.trim()}
            onPress={() => submit(draft)} />
        </View>
      </View>
    </SafeAreaView>
  </Modal>;
}

const styles = StyleSheet.create({
  header: { paddingHorizontal: 20, paddingVertical: 10, borderBottomWidth: 1, borderColor: colors.border },
  thread: { padding: 20, gap: 12, flexGrow: 1 },
  suggestions: { flex: 1, justifyContent: 'center', gap: 12 },
  assistantIcon: { width: 63, height: 63, borderRadius: 20, backgroundColor: colors.surfaceHigh,
    alignItems: 'center', justifyContent: 'center', marginBottom: 6 },
  suggestion: { justifyContent: 'space-between' },
  userBubble: { alignSelf: 'flex-end', maxWidth: '90%', backgroundColor: colors.surfaceHigh },
  replyBubble: { alignSelf: 'flex-start', maxWidth: '95%' },
  link: { textDecorationLine: 'underline', color: colors.text },
  composer: { padding: 16, paddingTop: 12, gap: 12, borderTopWidth: 1, borderColor: colors.border, backgroundColor: colors.surface },
  micArea: { alignItems: 'center', gap: 6 },
  mic: { width: 58, height: 58, borderRadius: radius.pill, backgroundColor: colors.red,
    alignItems: 'center', justifyContent: 'center' },
});
