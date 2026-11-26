import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import { toast } from 'sonner';
import { db, patchSettings, settings } from '../db/indexedDb';
import { defaultSettings, type AppSettings, type Queue, type RepeatMode, type Track } from '../types';
import { currentId, emptyQueue, enqueue, makeQueue, nextIndex, normalizeQueue, remove, reorder, toggleShuffle } from '../lib/queue';
import { friendlyError } from '../lib/audio';
function usePlayerEngine() {
    const audio = useRef<HTMLAudioElement>(null);
    const [queue, setQueue] = useState<Queue>(emptyQueue);
    const queueRef = useRef(queue);
    const [track, setTrack] = useState<Track>();
    const [playing, setPlaying] = useState(false);
    const [loading, setLoading] = useState(false);
    const [ready, setReady] = useState(false);
    const [reload, setReload] = useState(0);
    const [position, setPosition] = useState(0);
    const [duration, setDuration] = useState(0);
    const [prefs, setPrefs] = useState(defaultSettings);
    const prefsRef = useRef(prefs);
    const intent = useRef(false);
    const sourceId = useRef<string | null>(null);
    const restored = useRef<{
        id: string | null;
        position: number;
    }>({ id: null, position: 0 });
    const activeId = currentId(queue);
    const commitQueue = useCallback((next: Queue) => { queueRef.current = next; setQueue(next); }, []);
    const persist = useCallback(() => {
        const q = queueRef.current;
        const id = currentId(q);
        const pos = id && restored.current.id === id ? restored.current.position : id && sourceId.current === id ? audio.current?.currentTime ?? 0 : 0;
        return patchSettings({ lastQueue: q, lastTrackId: id, lastPosition: Number.isFinite(pos) ? pos : 0 }).catch(e => console.warn('Session save failed', e));
    }, []);
    const changePrefs = useCallback((patch: Partial<Pick<AppSettings, 'repeat' | 'shuffle' | 'volume' | 'theme'>>) => {
        const next = { ...prefsRef.current, ...patch };
        prefsRef.current = next;
        setPrefs(next);
        void patchSettings(patch).catch(e => toast.error(friendlyError(e)));
    }, []);
    useEffect(() => {
        let cancelled = false;
        void (async () => {
            const saved = await settings();
            const ids = new Set(await db.tracks.toCollection().primaryKeys());
            if (cancelled)
                return;
            const savedIds = saved.lastQueue.trackIds.filter(id => ids.has(id));
            const q = normalizeQueue({ trackIds: savedIds, currentIndex: saved.lastTrackId ? savedIds.indexOf(saved.lastTrackId) : -1 });
            restored.current = { id: saved.lastTrackId, position: saved.lastPosition };
            prefsRef.current = saved;
            setPrefs(saved);
            commitQueue(q);
            setReady(true);
        })().catch(e => { if (!cancelled)
            toast.error(`Could not open music library: ${friendlyError(e)}`); });
        return () => { cancelled = true; };
    }, [commitQueue]);
    useEffect(() => { document.documentElement.classList.toggle('dark', prefs.theme === 'dark'); if (audio.current)
        audio.current.volume = prefs.volume; }, [prefs.theme, prefs.volume]);
    const safePlay = useCallback(async () => {
        const a = audio.current;
        if (!a || !a.getAttribute('src'))
            return;
        const id = sourceId.current;
        try {
            await a.play();
        }
        catch (e) {
            if (sourceId.current !== id || !intent.current || (e instanceof DOMException && e.name === 'AbortError'))
                return;
            intent.current = false;
            toast.error('Playback could not start. Tap Play again or re-import the file.');
        }
    }, []);
    useEffect(() => {
        if (!ready)
            return;
        const a = audio.current;
        if (!a)
            return;
        let cancelled = false;
        let url: string | undefined;
        let artUrl: string | undefined;
        sourceId.current = null;
        a.pause();
        a.removeAttribute('src');
        a.load();
        setTrack(undefined);
        setPlaying(false);
        setPosition(0);
        setDuration(0);
        setLoading(Boolean(activeId));
        if ('mediaSession' in navigator)
            navigator.mediaSession.metadata = null;
        const onMetadata = () => {
            const length = Number.isFinite(a.duration) ? a.duration : 0;
            setDuration(length);
            if (restored.current.id === activeId) {
                a.currentTime = Math.min(restored.current.position, Math.max(0, length - 0.1));
                restored.current = { id: null, position: 0 };
            }
            setPosition(a.currentTime);
            setLoading(false);
            if (intent.current)
                void safePlay();
        };
        a.addEventListener('loadedmetadata', onMetadata);
        if (activeId)
            void (async () => {
                const t = await db.tracks.get(activeId);
                if (cancelled)
                    return;
                if (!t)
                    throw new Error('Song no longer exists.');
                setTrack(t);
                const b = await db.blobs.get(t.audioBlobId);
                if (cancelled)
                    return;
                if (!b?.blob.size)
                    throw new Error('Audio is missing. Re-import the original MP3 to restore this song.');
                url = URL.createObjectURL(b.blob);
                sourceId.current = activeId;
                a.src = url;
                a.load();
                if ('mediaSession' in navigator && typeof MediaMetadata !== 'undefined') {
                    const art = t.artworkBlobId ? await db.blobs.get(t.artworkBlobId) : undefined;
                    if (cancelled)
                        return;
                    if (art)
                        artUrl = URL.createObjectURL(art.blob);
                    navigator.mediaSession.metadata = new MediaMetadata({ title: t.title, artist: t.artist, album: t.album, artwork: artUrl ? [{ src: artUrl, type: art?.blob.type }] : [] });
                }
            })().catch(e => { if (!cancelled) {
                setLoading(false);
                intent.current = false;
                toast.error(friendlyError(e));
            } });
        return () => { cancelled = true; a.removeEventListener('loadedmetadata', onMetadata); a.pause(); a.removeAttribute('src'); a.load(); sourceId.current = null; if (url)
            URL.revokeObjectURL(url); if (artUrl)
            URL.revokeObjectURL(artUrl); };
    }, [activeId, ready, safePlay, reload]);
    const seek = useCallback((seconds: number) => { const a = audio.current; if (a && Number.isFinite(a.duration)) {
        a.currentTime = Math.max(0, Math.min(seconds, a.duration));
        setPosition(a.currentTime);
    } }, []);
    const play = useCallback(() => { intent.current = true; const id = currentId(queueRef.current); if (id && sourceId.current === id)
        void safePlay();
    else if (id)
        setReload(x => x + 1); }, [safePlay]);
    const pause = useCallback(() => { intent.current = false; audio.current?.pause(); void persist(); }, [persist]);
    const playTracks = useCallback((ids: string[], first = ids[0]) => { if (!first)
        return; restored.current = { id: null, position: 0 }; const q = makeQueue(ids, first, prefsRef.current.shuffle); intent.current = true; const same = currentId(queueRef.current) === first; commitQueue(q); if (same) {
        if (sourceId.current === first) {
            seek(0);
            void safePlay();
        }
        else
            setReload(x => x + 1);
    } }, [commitQueue, safePlay, seek]);
    const advance = useCallback((ended = false) => {
        const q = queueRef.current;
        const i = nextIndex(q, prefsRef.current.repeat, ended);
        if (i === null) {
            if (ended) {
                intent.current = false;
                void persist();
            }
            return;
        }
        intent.current = true;
        if (i === q.currentIndex) {
            seek(0);
            void safePlay();
        }
        else
            commitQueue({ ...q, currentIndex: i });
    }, [commitQueue, persist, safePlay, seek]);
    const previous = useCallback(() => { const q = queueRef.current; if ((audio.current?.currentTime ?? 0) > 3) {
        seek(0);
        return;
    } const i = q.currentIndex > 0 ? q.currentIndex - 1 : prefsRef.current.repeat === 'all' ? q.trackIds.length - 1 : 0; if (i === q.currentIndex) {
        seek(0);
        return;
    } if (q.trackIds[i]) {
        intent.current = true;
        commitQueue({ ...q, currentIndex: i });
    } }, [commitQueue, seek]);
    const addQueue = useCallback((ids: string[], next = false) => { if (!ids.length)
        return; commitQueue(enqueue(queueRef.current, ids, next)); toast.success(next ? 'Added to Play Next' : 'Queue updated'); }, [commitQueue]);
    const removeQueue = useCallback((id: string) => commitQueue(remove(queueRef.current, id)), [commitQueue]);
    const reorderQueue = useCallback((from: number, to: number) => commitQueue(reorder(queueRef.current, from, to)), [commitQueue]);
    const clearQueue = useCallback(() => { const id = currentId(queueRef.current); commitQueue(id ? { trackIds: [id], currentIndex: 0 } : emptyQueue); toast.success('Upcoming queue cleared'); }, [commitQueue]);
    const playQueued = useCallback((index: number) => { const q = queueRef.current; if (!q.trackIds[index])
        return; intent.current = true; if (index === q.currentIndex) {
        seek(0);
        void safePlay();
    }
    else
        commitQueue({ ...q, currentIndex: index }); }, [commitQueue, safePlay, seek]);
    const shuffle = useCallback(() => { const value = !prefsRef.current.shuffle; if (value)
        commitQueue(toggleShuffle(queueRef.current)); changePrefs({ shuffle: value }); }, [commitQueue, changePrefs]);
    const cycleRepeat = useCallback(() => { const order: RepeatMode[] = ['off', 'all', 'one']; changePrefs({ repeat: order[(order.indexOf(prefsRef.current.repeat) + 1) % 3]! }); }, [changePrefs]);
    useEffect(() => {
        const a = audio.current;
        if (!a)
            return;
        let raf = 0;
        let last = 0;
        const frame = (t: number) => { if (t - last > 70) {
            last = t;
            setPosition(a.currentTime);
        } if (!a.paused)
            raf = requestAnimationFrame(frame); };
        const onPlay = () => { setPlaying(true); cancelAnimationFrame(raf); raf = requestAnimationFrame(frame); if ('mediaSession' in navigator)
            navigator.mediaSession.playbackState = 'playing'; };
        const onPause = () => { setPlaying(false); cancelAnimationFrame(raf); setPosition(a.currentTime); if ('mediaSession' in navigator)
            navigator.mediaSession.playbackState = 'paused'; };
        const onEnded = () => advance(true);
        const onError = () => { if (sourceId.current) {
            intent.current = false;
            setLoading(false);
            toast.error('Audio could not be decoded. Try another MP3.');
        } };
        const onTime = () => { if (a.paused)
            setPosition(a.currentTime); };
        a.addEventListener('play', onPlay);
        a.addEventListener('pause', onPause);
        a.addEventListener('ended', onEnded);
        a.addEventListener('error', onError);
        a.addEventListener('timeupdate', onTime);
        return () => { cancelAnimationFrame(raf); a.removeEventListener('play', onPlay); a.removeEventListener('pause', onPause); a.removeEventListener('ended', onEnded); a.removeEventListener('error', onError); a.removeEventListener('timeupdate', onTime); };
    }, [advance]);
    useEffect(() => { if (!ready)
        return; void persist(); }, [queue, ready, persist]);
    useEffect(() => { if (!ready)
        return; const id = window.setInterval(() => void persist(), 3000); const save = () => void persist(); window.addEventListener('pagehide', save); document.addEventListener('visibilitychange', save); return () => { clearInterval(id); window.removeEventListener('pagehide', save); document.removeEventListener('visibilitychange', save); }; }, [ready, persist]);
    useEffect(() => {
        if (!('mediaSession' in navigator))
            return;
        const session = navigator.mediaSession;
        const handlers: Partial<Record<MediaSessionAction, MediaSessionActionHandler>> = { play, pause, nexttrack: () => advance(), previoustrack: previous, seekto: d => { if (d.seekTime !== undefined)
                seek(d.seekTime); }, seekforward: d => seek((audio.current?.currentTime ?? 0) + (d.seekOffset ?? 10)), seekbackward: d => seek((audio.current?.currentTime ?? 0) - (d.seekOffset ?? 10)) };
        for (const [action, handler] of Object.entries(handlers)) {
            try {
                session.setActionHandler(action as MediaSessionAction, handler);
            }
            catch { /* Unsupported hardware action. */ }
        }
        return () => { for (const action of Object.keys(handlers)) {
            try {
                session.setActionHandler(action as MediaSessionAction, null);
            }
            catch { /* Unsupported. */ }
        } };
    }, [play, pause, advance, previous, seek]);
    useEffect(() => { if (!('mediaSession' in navigator) || !duration)
        return; try {
        navigator.mediaSession.setPositionState({ duration, playbackRate: 1, position: Math.max(0, Math.min(duration, position)) });
    }
    catch { /* Browser implementation varies. */ } }, [duration, position]);
    return { audio, queue, track, ready, playing, loading, position, duration, prefs, play, pause, playTracks, seek, next: advance, previous, addQueue, removeQueue, reorderQueue, clearQueue, playQueued, shuffle, cycleRepeat, changePrefs };
}
type Player = ReturnType<typeof usePlayerEngine>;
const PlayerContext = createContext<Player | null>(null);
export function PlayerProvider({ children }: {
    children: ReactNode;
}) { const engine = usePlayerEngine(); return <PlayerContext.Provider value={engine}><audio ref={engine.audio} preload="metadata" hidden/>{children}</PlayerContext.Provider>; }
export function usePlayer() { const ctx = useContext(PlayerContext); if (!ctx)
    throw new Error('PlayerProvider is required.'); return ctx; }
