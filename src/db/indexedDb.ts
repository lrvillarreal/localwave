import Dexie, { type Table } from 'dexie';
import { defaultSettings, type AppSettings, type BlobDoc, type Playlist, type Track } from '../types';
export const DB_NAME = 'localwave-library';
class LibraryDB extends Dexie {
    tracks!: Table<Track, string>;
    blobs!: Table<BlobDoc, string>;
    playlists!: Table<Playlist, string>;
    app!: Table<AppSettings, string>;
    constructor() {
        super(DB_NAME);
        // v1 is the initial release; future migrations append version(n).stores(...).upgrade(...).
        this.version(1).stores({ tracks: 'id,&hash,title,artist,album,genre,createdAt', blobs: 'id,type', playlists: 'id,name,updatedAt', app: 'id' });
        this.on('populate', () => this.app.add(defaultSettings).then(() => undefined));
        this.on('versionchange', () => this.close());
    }
}
export const db = new LibraryDB();
export async function settings(): Promise<AppSettings> {
    return { ...defaultSettings, ...(await db.app.get('settings')) };
}
export async function patchSettings(patch: Partial<Omit<AppSettings, 'id'>>) {
    await db.transaction('rw', db.app, async () => { await db.app.put({ ...(await settings()), ...patch }); });
}
export async function createPlaylist(name: string) {
    const clean = name.trim();
    if (!clean)
        throw new Error('Enter a playlist name.');
    const now = new Date().toISOString();
    const id = crypto.randomUUID();
    await db.playlists.add({ id, name: clean, trackIds: [], createdAt: now, updatedAt: now });
    return id;
}
export async function editPlaylist(id: string, change: (p: Playlist) => Partial<Playlist>) {
    await db.transaction('rw', db.playlists, async () => {
        const p = await db.playlists.get(id);
        if (!p)
            throw new Error('Playlist no longer exists.');
        await db.playlists.put({ ...p, ...change(p), id, updatedAt: new Date().toISOString() });
    });
}
export async function addToPlaylist(id: string, ids: string[]) {
    await editPlaylist(id, p => ({ trackIds: [...new Set([...p.trackIds, ...ids])] }));
}
