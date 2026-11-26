export function formatTime(seconds: number): string {
    if (!Number.isFinite(seconds) || seconds < 0)
        return '0:00';
    const s = Math.floor(seconds);
    const h = Math.floor(s / 3600);
    const m = Math.floor(s / 60) % 60;
    return h ? `${h}:${String(m).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}` : `${m}:${String(s % 60).padStart(2, '0')}`;
}
export async function sha256(blob: Blob): Promise<string> {
    const result = await crypto.subtle.digest('SHA-256', await blob.arrayBuffer());
    return Array.from(new Uint8Array(result), x => x.toString(16).padStart(2, '0')).join('');
}
export function placeholderColor(hash: string): string {
    const hue = parseInt(hash.slice(0, 6), 16) % 360 || 160;
    return `linear-gradient(145deg,hsl(${hue} 49% 35%),hsl(${(hue + 64) % 360} 58% 17%))`;
}
export function durationFromAudio(blob: Blob): Promise<number> {
    return new Promise((resolve, reject) => {
        const a = new Audio();
        const url = URL.createObjectURL(blob);
        let timer: ReturnType<typeof setTimeout>;
        const done = (error?: Error) => { clearTimeout(timer); const duration = a.duration; a.onloadedmetadata = null; a.onerror = null; a.removeAttribute('src'); a.load(); URL.revokeObjectURL(url); if (error || !Number.isFinite(duration) || duration <= 0)
            reject(error ?? new Error('Invalid audio duration.'));
        else
            resolve(duration); };
        a.onloadedmetadata = () => done();
        a.onerror = () => done(new Error('This audio file cannot be decoded.'));
        timer = setTimeout(() => done(new Error('Audio inspection timed out.')), 15000);
        a.preload = 'metadata';
        a.src = url;
    });
}
export function moveItem<T>(items: T[], from: number, to: number): T[] {
    const result = [...items];
    if (from < 0 || to < 0 || from >= result.length || to >= result.length)
        return result;
    const item = result.splice(from, 1)[0];
    if (item !== undefined)
        result.splice(to, 0, item);
    return result;
}
export function shuffled<T>(items: T[]): T[] {
    const result = [...items];
    for (let i = result.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [result[i], result[j]] = [result[j]!, result[i]!];
    }
    return result;
}
export function friendlyError(error: unknown): string {
    if (error instanceof Error && (error.name === 'QuotaExceededError' || error.message.toLowerCase().includes('quota')))
        return 'Device storage is full. Free space or remove other site data before importing more music.';
    return error instanceof Error ? error.message : 'Something went wrong. Please try again.';
}
