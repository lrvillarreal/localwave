import { db } from '../db/indexedDb';
import type { Playlist, Track } from '../types';
interface Backup {
    format: 'localwave';
    version: 1;
    exportedAt: string;
    tracks: Track[];
    playlists: Playlist[];
}
export async function exportBackup() {
    const [tracks, playlists] = await db.transaction('r', db.tracks, db.playlists, () => Promise.all([db.tracks.toArray(), db.playlists.toArray()]));
    const data: Backup = { format: 'localwave', version: 1, exportedAt: new Date().toISOString(), tracks, playlists };
    const url = URL.createObjectURL(new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' }));
    const a = document.createElement('a');
    a.href = url;
    a.download = `localwave-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
}
function record(v: unknown): v is Record<string, unknown> { return typeof v === 'object' && v !== null && !Array.isArray(v); }
function str(v: unknown): v is string { return typeof v === 'string' && v.length <= 5000; }
function number(v: unknown): v is number { return typeof v === 'number' && Number.isFinite(v) && v >= 0; }
function track(v: unknown): v is Track { return record(v) && str(v.id) && str(v.hash) && /^[a-f0-9]{64}$/.test(v.hash) && v.id === v.hash && v.audioBlobId === `audio:${v.hash}` && str(v.title) && str(v.artist) && str(v.album) && str(v.filename) && number(v.duration) && number(v.size) && str(v.createdAt) && str(v.updatedAt) && (v.year === undefined || number(v.year)) && (v.genre === undefined || str(v.genre)) && (v.artworkBlobId === undefined || v.artworkBlobId === `artwork:${v.hash}`); }
function playlist(v: unknown): v is Playlist { return record(v) && str(v.id) && str(v.name) && v.name.trim().length > 0 && Array.isArray(v.trackIds) && v.trackIds.every(str) && str(v.createdAt) && str(v.updatedAt); }
export async function importBackup(file: File) {
    if (file.size > 25 * 1024 * 1024)
        throw new Error('Metadata backup is too large.');
    const raw: unknown = JSON.parse(await file.text());
    if (!record(raw) || raw.format !== 'localwave' || raw.version !== 1 || !Array.isArray(raw.tracks) || !raw.tracks.every(track) || !Array.isArray(raw.playlists) || !raw.playlists.every(playlist))
        throw new Error('Invalid Localwave metadata backup.');
    const tracks = raw.tracks as Track[];
    const playlists = raw.playlists as Playlist[];
    return db.transaction('rw', db.tracks, db.playlists, db.blobs, async () => {
        let missing = 0;
        const known = new Set(await db.tracks.toCollection().primaryKeys());
        for (const t of tracks) {
            const old = await db.tracks.get(t.id);
            if (!old)
                await db.tracks.add(t);
            known.add(t.id);
            if (!await db.blobs.get(t.audioBlobId))
                missing++;
        }
        for (const p of playlists) {
            const old = await db.playlists.get(p.id);
            const ids = p.trackIds.filter(id => known.has(id));
            if (old)
                await db.playlists.put({ ...old, trackIds: [...new Set([...old.trackIds, ...ids])], updatedAt: new Date().toISOString() });
            else
                await db.playlists.add({ ...p, trackIds: [...new Set(ids)] });
        }
        return { tracks: tracks.length, playlists: playlists.length, missing };
    });
}
