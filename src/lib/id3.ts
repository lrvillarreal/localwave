import { db } from '../db/indexedDb';
import type { Track } from '../types';
import { durationFromAudio, sha256 } from './audio';
const MAX_FILE_BYTES = 150 * 1024 * 1024;
async function thumbnail(blob: Blob): Promise<Blob> {
    // Normalize embedded pictures to a safe, small bitmap. If decoding fails, use a placeholder.
    const image = await createImageBitmap(blob);
    try {
        const scale = Math.min(1, 640 / Math.max(image.width, image.height));
        const canvas = document.createElement('canvas');
        canvas.width = Math.max(1, Math.round(image.width * scale));
        canvas.height = Math.max(1, Math.round(image.height * scale));
        const ctx = canvas.getContext('2d');
        if (!ctx)
            throw new Error('Artwork conversion unavailable.');
        ctx.drawImage(image, 0, 0, canvas.width, canvas.height);
        return await new Promise<Blob>((resolve, reject) => canvas.toBlob(b => b ? resolve(b) : reject(new Error('Artwork conversion failed.')), 'image/webp', 0.85));
    }
    finally {
        image.close();
    }
}
export async function importTrack(file: File, progress: (step: string) => void): Promise<'imported' | 'duplicate' | 'relinked'> {
    if (!/\.mp3$/i.test(file.name) && !/audio\/(mpeg|mp3)/i.test(file.type))
        throw new Error('Only MP3 files are supported.');
    if (!file.size || file.size > MAX_FILE_BYTES)
        throw new Error('Choose a nonempty MP3 under 150 MB.');
    progress('Checking duplicates');
    const hash = await sha256(file);
    const id = hash;
    const audioBlobId = `audio:${hash}`;
    const existing = await db.tracks.where('hash').equals(hash).first();
    if (existing && await db.blobs.get(existing.audioBlobId))
        return 'duplicate';
    progress('Reading audio and tags');
    const base = file.name.replace(/\.mp3$/i, '');
    const split = base.indexOf(' - ');
    let title = split >= 0 ? base.slice(split + 3) : base;
    let artist = split >= 0 ? base.slice(0, split) : 'Unknown artist';
    let album = 'Unknown album';
    let year: number | undefined;
    let genre: string | undefined;
    let art: Blob | undefined;
    // Browser decoding verifies that the file can provide playable audio, not just a tag header.
    const duration = await durationFromAudio(file);
    try {
        const { parseBlob } = await import('music-metadata');
        const { common } = await parseBlob(file, { duration: false });
        title = common.title?.trim() || title;
        artist = common.artist?.trim() || artist;
        album = common.album?.trim() || album;
        year = common.year;
        genre = common.genre?.join(', ');
        const picture = common.picture?.[0];
        if (picture && picture.data.length < 20 * 1024 * 1024 && /^image\/(jpeg|png|webp|gif|bmp)$/i.test(picture.format)) {
            try {
                art = await thumbnail(new Blob([new Uint8Array(picture.data)], { type: picture.format }));
            }
            catch { /* Missing artwork is nonfatal. */ }
        }
    }
    catch { /* Filename and browser-decoded duration are the fallback. */ }
    const now = new Date().toISOString();
    const artworkBlobId = art ? `artwork:${hash}` : existing?.artworkBlobId;
    const track: Track = { id, hash, audioBlobId, filename: file.name, size: file.size, title, artist, album, duration, year, genre, artworkBlobId, createdAt: now, updatedAt: now };
    progress('Saving locally');
    // All records are committed together; a quota error cannot leave an orphaned song.
    return db.transaction('rw', db.tracks, db.blobs, async () => {
        const current = await db.tracks.where('hash').equals(hash).first();
        if (current && await db.blobs.get(current.audioBlobId))
            return 'duplicate';
        await db.blobs.put({ id: audioBlobId, type: 'audio', blob: file });
        if (art && artworkBlobId)
            await db.blobs.put({ id: artworkBlobId, type: 'artwork', blob: art });
        await db.tracks.put(current ? { ...track, ...current, audioBlobId, artworkBlobId, updatedAt: now } : track);
        return current ? 'relinked' : 'imported';
    });
}
