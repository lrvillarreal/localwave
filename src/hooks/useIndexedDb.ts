import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '../db/indexedDb';
export function useTracks() { return useLiveQuery(() => db.tracks.toArray(), []); }
export function usePlaylists() { return useLiveQuery(() => db.playlists.toArray(), []); }
export function usePlaylist(id: string) { return useLiveQuery(() => db.playlists.get(id), [id]); }
export function useBlob(id?: string) { return useLiveQuery(async () => id ? await db.blobs.get(id) : undefined, [id]); }
export function useAvailableAudio() { return useLiveQuery(async () => new Set(await db.blobs.where('type').equals('audio').primaryKeys()), []); }
