import { useEffect, useRef, useState } from 'react';
import { CheckCircle2, ShieldCheck, HardDrive, Download, Upload as UploadIcon } from 'lucide-react';
import { toast } from 'sonner';
import { Link } from 'react-router-dom';
import { UploadDropzone } from '../components/UploadDropzone';
import { importTrack } from '../lib/id3';
import { friendlyError } from '../lib/audio';
import { exportBackup, importBackup } from '../lib/backup';
import { seedDemo } from '../lib/demo';
export function Upload() {
    const [busy, setBusy] = useState(false);
    const locked = useRef(false);
    const [progress, setProgress] = useState({ done: 0, total: 0, step: '' });
    const [results, setResults] = useState<{
        name: string;
        status: string;
        ok: boolean;
    }[]>([]);
    const [storage, setStorage] = useState<StorageEstimate>();
    const [persistent, setPersistent] = useState(false);
    const backupInput = useRef<HTMLInputElement>(null);
    const refresh = async () => { if (navigator.storage?.estimate)
        setStorage(await navigator.storage.estimate()); if (navigator.storage?.persisted)
        setPersistent(await navigator.storage.persisted()); };
    useEffect(() => { void refresh().catch(() => undefined); }, []);
    const run = async (files: File[]) => { if (!files.length || locked.current)
        return; locked.current = true; setBusy(true); setResults([]); setProgress({ done: 0, total: files.length, step: 'Starting' }); let added = 0; try {
        for (const [i, file] of files.entries()) {
            try {
                const status = await importTrack(file, step => setProgress({ done: i, total: files.length, step: `${file.name} · ${step}` }));
                if (status !== 'duplicate')
                    added++;
                setResults(r => [...r, { name: file.name, status, ok: true }]);
            }
            catch (e) {
                setResults(r => [...r, { name: file.name, status: friendlyError(e), ok: false }]);
            }
            setProgress({ done: i + 1, total: files.length, step: 'Importing' });
        }
        toast.success(`${added} song${added === 1 ? '' : 's'} saved or restored`);
        setProgress(p => ({ ...p, step: 'Complete' }));
    }
    finally {
        locked.current = false;
        setBusy(false);
        void refresh().catch(() => undefined);
    } };
    const restore = async (file?: File) => { if (!file || locked.current)
        return; locked.current = true; setBusy(true); try {
        const r = await importBackup(file);
        toast.success(`Restored ${r.tracks} tracks and ${r.playlists} playlists. ${r.missing} MP3s need re-importing.`);
        await refresh();
    }
    catch (e) {
        toast.error(friendlyError(e));
    }
    finally {
        locked.current = false;
        setBusy(false);
    } };
    return <div className="page"><header className="page-heading"><span className="eyebrow">YOUR COLLECTION</span><h1>Import music</h1><p>Build a private library that goes wherever your device goes.</p></header><UploadDropzone busy={busy} onFiles={f => void run(f)}/>{progress.total > 0 && <div className="panel p-5" aria-live="polite"><div className="flex justify-between gap-3 text-sm"><span className="truncate">{progress.step}</span><span>{progress.done}/{progress.total}</span></div><progress className="w-full mt-3" value={progress.done} max={progress.total}/><div className="max-h-60 overflow-auto mt-3 space-y-2">{results.map((r, i) => <div key={i} className="flex gap-2 text-sm"><span className={r.ok ? 'text-accent' : 'text-red-500'}>{r.ok ? '✓' : '!'}</span><span className="truncate flex-1">{r.name}</span><span className="text-muted text-right">{r.status}</span></div>)}</div>{!busy && <Link className="btn mt-4 inline-flex" to="/songs">View library</Link>}</div>}
  <div className="grid md:grid-cols-2 gap-4"><section className="panel p-5 space-y-3"><ShieldCheck className="text-accent"/><h2 className="font-bold text-lg">Private by design</h2><p className="text-sm text-muted">Music never leaves this browser. Tags and artwork are extracted locally. Duplicate files are detected using SHA-256.</p><div className="flex items-center gap-2 text-xs text-muted"><CheckCircle2 size={16}/> Works offline after the first successful load.</div></section><section className="panel p-5 space-y-3"><HardDrive className="text-accent"/><h2 className="font-bold text-lg">Device storage</h2><p className="text-sm text-muted">{storage?.quota ? `${((storage.usage ?? 0) / 1048576).toFixed(1)} MB used by this origin · estimated ${(storage.quota / 1073741824).toFixed(1)} GB quota` : 'Storage estimate unavailable.'}</p><button className="btn" disabled={persistent || !navigator.storage?.persist} onClick={() => void navigator.storage.persist().then(ok => { setPersistent(ok); toast.info(ok ? 'Persistent storage granted' : 'Browser did not grant persistent storage'); }).catch(e => toast.error(friendlyError(e)))}>{persistent ? 'Persistent storage granted' : 'Request persistent storage'}</button></section></div>
  <section className="panel p-5 space-y-3"><h2 className="font-bold text-lg">Backup & restore</h2><p className="text-sm text-muted">Export song information and playlist order as JSON. Keep your original MP3 files separately. Re-import matching MP3s to reconnect missing audio.</p><div className="flex flex-wrap gap-2"><button className="btn" disabled={busy} onClick={() => void exportBackup().then(() => toast.success('Metadata exported')).catch(e => toast.error(friendlyError(e)))}><Download size={16}/> Export JSON</button><button className="btn" disabled={busy} onClick={() => backupInput.current?.click()}><UploadIcon size={16}/> Restore JSON</button><input ref={backupInput} type="file" accept=".json,application/json" hidden onChange={e => { void restore(e.target.files?.[0]); e.target.value = ''; }}/>{import.meta.env.DEV && import.meta.env.VITE_ENABLE_DEMO === 'true' && <button className="btn" disabled={busy} onClick={() => void seedDemo().then(() => toast.success('Demo tones added')).catch(e => toast.error(friendlyError(e)))}>Seed demo tones</button>}</div></section></div>;
}
