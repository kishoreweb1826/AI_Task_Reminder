import { fetch } from 'expo/fetch';
import { File } from 'expo-file-system';

import { requireSupabase } from './supabase';
import type { Task } from './tasks';

export type Message = { role: 'user' | 'assistant'; content: string };
type ChatResult = { reply: string; changed_tasks: Task[] };
export type YouTubeVideo = { id: string; title: string; channel: string; thumbnail_url: string | null };

const baseUrl = process.env.EXPO_PUBLIC_API_URL?.trim().replace(/\/+$/, '');

async function request<T>(path: string, body: BodyInit, json = false): Promise<T> {
  if (!baseUrl) throw new Error('Add the HUNTER API URL to hunter/.env.');
  const { data, error } = await requireSupabase().auth.getSession();
  if (error || !data.session) throw new Error('Your session expired. Sign in again.');
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 120000);
  try {
    const response = await fetch(`${baseUrl}${path}`, {
      method: 'POST', body, signal: controller.signal,
      headers: {
        Authorization: `Bearer ${data.session.access_token}`,
        ...(json ? { 'Content-Type': 'application/json' } : {}),
      },
    });
    if (!response.ok) {
      const payload: { detail?: unknown } | null = await response.json().catch(() => null);
      throw new Error(typeof payload?.detail === 'string' ? payload.detail
        : `The server returned ${response.status}. Please try again.`);
    }
    return await response.json() as T;
  } catch (error) {
    if (controller.signal.aborted) throw new Error('The HUNTER API timed out. Please try again.');
    throw error;
  } finally {
    clearTimeout(timeout);
  }
}

export async function transcribe(uri: string) {
  const audio = new File(uri);
  const form = new FormData();
  form.append('file', audio, 'voice.m4a');
  try {
    return (await request<{ text: string }>('/transcribe', form)).text.trim();
  } finally {
    try { audio.delete(); } catch { /* The cache can also be cleared by Android. */ }
  }
}

export function chat(messages: Message[]) {
  const timezone = Intl.DateTimeFormat().resolvedOptions().timeZone;
  return request<ChatResult>('/chat', JSON.stringify({ messages: messages.slice(-19), timezone }), true);
}

export function searchYouTubeMusic(query: string) {
  return request<YouTubeVideo[]>('/music/search', JSON.stringify({ query }), true);
}
