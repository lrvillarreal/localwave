import { useState } from 'react';
import { ListPlus, Play, Plus, Music2, ArrowDown, ArrowUp, GripVertical, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import type { Track } from '../types';
import { usePlayer } from '../hooks/usePlayer';
import { useAvailableAudio, usePlaylists } from '../hooks/useIndexedDb';
import { addToPlaylist } from '../db/indexedDb';
import { formatTime, friendlyError } from '../lib/audio';
import { Artwork } from './Artwork';
export function SongList({ tracks, onRemove, onMove, reorderEnabled = false }: {
    tracks: Track[];
    onRemove?: (id: string) => void;
    onMove?: (from: number, to: number) => void;
    reorderEnabled?: boolean;
}) {
    const p = usePlayer();
    const playlists = usePlaylists() ?? [];
    const available = useAvailableAudio();
    const [selection, setSelection] = useState<Set<string>>(new Set());
    const [target, setTarget] = useState('');
    const [drag, setDrag] = useState<number | null>(null);
    const playable = tracks.filter(t => available?.has(t.audioBlobId));
    const picked = tracks.filter(t => selection.has(t.id));
    const pickedPlayable = picked.filter(t => available?.has(t.audioBlobId)).map(t => t.id);
    const toggle = (id: string) => setSelection(old => { const next = new Set(old); if (next.has(id))
        next.delete(id);
    else
        next.add(id); return next; });
    const add = async (ids: string[]) => { if (!target || !ids.length)
        return; try {
        await addToPlaylist(target, ids);
        toast.success('Added to playlist');
        setSelection(new Set());
    }
    catch (e) {
        toast.error(friendlyError(e));
    } };
    if (!tracks.length)
        return <div className="empty"><Music2 size={40}/><h3>No tracks here yet</h3><p>Import music or change your search filters.</p></div>;
    return <div className="space-y-3"><div className="flex flex-wrap items-center gap-2 text-sm"><label className="flex items-center gap-2"><input type="checkbox" checked={picked.length === tracks.length} onChange={e => setSelection(e.target.checked ? new Set(tracks.map(t => t.id)) : new Set())}/> Select all</label><span className="text-muted">{picked.length} selected</span><button className="btn" disabled={!pickedPlayable.length} onClick={() => p.addQueue(pickedPlayable)}><ListPlus size={16}/> Queue</button><button className="btn" disabled={!pickedPlayable.length} onClick={() => p.addQueue(pickedPlayable, true)}>Play next</button><select aria-label="Target playlist" value={target} onChange={e => setTarget(e.target.value)}><option value="">Choose playlist</option>{playlists.map(x => <option key={x.id} value={x.id}>{x.name}</option>)}</select><button className="btn" disabled={!picked.length || !target} onClick={() => void add(picked.map(t => t.id))}><Plus size={16}/> Add</button></div>
  <div className="song-table"><div className="song-header"><span># / Title</span><span className="hidden md:block">Album</span><span>Time / Actions</span></div>{tracks.map((t, i) => { const has = available?.has(t.audioBlobId); return <div key={t.id} className={`song-row ${p.track?.id === t.id ? 'current' : ''}`} onDragOver={e => { if (reorderEnabled)
        e.preventDefault(); }} onDrop={e => { e.preventDefault(); if (reorderEnabled && drag !== null)
        onMove?.(drag, i); setDrag(null); }}><div className="flex items-center gap-3 min-w-0">{reorderEnabled && <span draggable onDragStart={e => { setDrag(i); e.dataTransfer.setData('text/plain', t.id); e.dataTransfer.effectAllowed = 'move'; }} onDragEnd={() => setDrag(null)} title="Drag to reorder" className="cursor-grab text-muted"><GripVertical size={18}/></span>}<input type="checkbox" aria-label={`Select ${t.title}`} checked={selection.has(t.id)} onChange={() => toggle(t.id)}/><button disabled={!has || !p.ready} className="relative group shrink-0" aria-label={`Play ${t.title}`} onClick={() => p.playTracks(playable.map(x => x.id), t.id)}><Artwork track={t} className="w-11 h-11 text-xs"/><span className="absolute inset-0 grid place-items-center rounded-lg bg-black/65 text-white opacity-0 group-hover:opacity-100 group-focus-visible:opacity-100"><Play size={18}/></span></button><div className="min-w-0"><button className="truncate block max-w-full text-left font-semibold hover:underline" disabled={!has || !p.ready} onClick={() => p.playTracks(playable.map(x => x.id), t.id)}>{t.title}</button><p className="truncate text-xs text-muted">{t.artist}{!has && available ? ' · Audio missing' : ''}</p></div></div><span className="hidden md:block truncate text-sm text-muted">{t.album}</span><div className="flex items-center justify-end gap-1"><span className="text-xs text-muted tabular-nums mr-1">{formatTime(t.duration)}</span><button className="icon" title="Add to queue" aria-label={`Queue ${t.title}`} disabled={!has} onClick={() => p.addQueue([t.id])}><ListPlus size={17}/></button>{reorderEnabled && <><button className="icon" aria-label={`Move ${t.title} up`} disabled={i === 0} onClick={() => onMove?.(i, i - 1)}><ArrowUp size={15}/></button><button className="icon" aria-label={`Move ${t.title} down`} disabled={i === tracks.length - 1} onClick={() => onMove?.(i, i + 1)}><ArrowDown size={15}/></button></>}{onRemove && <button className="icon" aria-label={`Remove ${t.title}`} onClick={() => onRemove(t.id)}><Trash2 size={15}/></button>}</div></div>; })}</div></div>;
}
