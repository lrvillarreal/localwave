import { db } from '../db/indexedDb';
import { sha256 } from './audio';
// Original generated tones, not third-party music. WAV is used only for dev fixtures.
function tone(frequency: number): Blob { const rate = 22050; const seconds = 6; const count = rate * seconds; const bytes = new ArrayBuffer(44 + count * 2); const d = new DataView(bytes); const text = (offset: number, s: string) => { for (let i = 0; i < s.length; i++)
    d.setUint8(offset + i, s.charCodeAt(i)); }; text(0, 'RIFF'); d.setUint32(4, 36 + count * 2, true); text(8, 'WAVE'); text(12, 'fmt '); d.setUint32(16, 16, true); d.setUint16(20, 1, true); d.setUint16(22, 1, true); d.setUint32(24, rate, true); d.setUint32(28, rate * 2, true); d.setUint16(32, 2, true); d.setUint16(34, 16, true); text(36, 'data'); d.setUint32(40, count * 2, true); for (let i = 0; i < count; i++) {
    const t = i / rate;
    const env = Math.min(1, t * 8, (seconds - t) * 8);
    d.setInt16(44 + i * 2, Math.round(Math.sin(2 * Math.PI * frequency * t) * 3000 * env), true);
} return new Blob([bytes], { type: 'audio/wav' }); }
export async function seedDemo() { if (!import.meta.env.DEV || import.meta.env.VITE_ENABLE_DEMO !== 'true')
    throw new Error('Demo is disabled.'); for (const [i, name] of ['First Light', 'After Hours', 'Blue Horizon'].entries()) {
    const blob = tone(220 + i * 110);
    const hash = await sha256(blob);
    const now = new Date().toISOString();
    await db.transaction('rw', db.tracks, db.blobs, async () => { if (await db.tracks.get(hash))
        return; await db.blobs.put({ id: `audio:${hash}`, type: 'audio', blob }); await db.tracks.add({ id: hash, hash, audioBlobId: `audio:${hash}`, title: name, artist: 'Localwave Studio', album: 'Demo tones', genre: 'Demo', duration: 6, filename: `${name}.wav`, size: blob.size, createdAt: now, updatedAt: now }); });
} }
