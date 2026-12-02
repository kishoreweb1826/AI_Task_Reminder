import { AssetField, MediaType, Query, getPermissionsAsync, requestPermissionsAsync } from 'expo-media-library';

export type Track = { id: string; title: string; uri: string; duration: number };

export async function loadTracks(request: boolean) {
  const permission = request ? await requestPermissionsAsync(false, ['audio'])
    : await getPermissionsAsync(false, ['audio']);
  if (!permission.granted) return null;

  const tracks = new Map<string, Track>();
  const limit = 100;
  for (let offset = 0; ; offset += limit) {
    const assets = await new Query().eq(AssetField.MEDIA_TYPE, MediaType.AUDIO)
      .orderBy({ key: AssetField.MODIFICATION_TIME, ascending: false }).limit(limit).offset(offset).exeForMetadata();
    for (const asset of assets) {
      // Android MediaStore exposes audio duration in milliseconds.
      tracks.set(asset.id, { id: asset.id, uri: asset.id,
        title: asset.filename?.replace(/\.[^/.]+$/, '') || 'Untitled audio', duration: (asset.duration ?? 0) / 1000 });
    }
    if (assets.length < limit) return [...tracks.values()];
  }
}

export function formatTime(seconds: number) {
  const time = Math.max(0, Math.floor(seconds || 0));
  return `${Math.floor(time / 60)}:${String(time % 60).padStart(2, '0')}`;
}
