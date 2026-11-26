import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Play, Trash2, ListPlus, Pencil, Plus } from 'lucide-react';
import { toast } from 'sonner';
import { db, editPlaylist, addToPlaylist } from '../db/indexedDb';
import { useAvailableAudio, usePlaylists, useTracks } from '../hooks/useIndexedDb';
import { usePlayer } from '../hooks/usePlayer';
import { Artwork } from '../components/Artwork';
import { SearchBar } from '../components/SearchBar';
import { SongList } from '../components/SongList';
import { friendlyError, moveItem } from '../lib/audio';
import type { Track } from '../types';
export function PlaylistDetail() {
    const { id = '' } = useParams();
    const playlists = usePlaylists();
    const list = playlists?.find(x => x.id === id);
    const tracks = useTracks() ?? [];
    const available = useAvailableAudio();
    const player = usePlayer();
    const navigate = useNavigate();
    const [query, setQuery] = useState('');
    const [editing, setEditing] = useState(false);
    const [name, setName] = useState('');
    const [adding, setAdding] = useState(false);
    const [addQuery, setAddQuery] = useState('');
    const [selected, setSelected] = useState<string[]>([]);
    if (!playlists)
        return <div className="page" role="status">Loading playlist…</div>;
    if (!list)
        return <div className="page"><h1>Playlist not found</h1><Link to="/playlists" className="btn">Back to playlists</Link></div>;
    const ordered = list.trackIds.map(x => tracks.find(t => t.id === x)).filter((t): t is Track => Boolean(t));
    const visible = ordered.filter(t => `${t.title} ${t.artist} ${t.album}`.toLowerCase().includes(query.toLowerCase()));
    const playable = ordered.filter(t => available?.has(t.audioBlobId)).map(t => t.id);
    const options = tracks.filter(t => !list.trackIds.includes(t.id) && `${t.title} ${t.artist} ${t.album}`.toLowerCase().includes(addQuery.toLowerCase()));
    const action = (promise: Promise<unknown>, message?: string) => void promise.then(() => { if (message)
        toast.success(message); }).catch(e => toast.error(friendlyError(e)));
    return <div className="page"><Link to="/playlists" className="flex gap-2 text-sm text-muted items-center"><ArrowLeft size={17}/> All playlists</Link><header className="hero flex-wrap"><Artwork track={ordered[0]} className="w-28 h-28 md:w-40 md:h-40 text-4xl"/><div className="min-w-0 flex-1"><span className="eyebrow">PLAYLIST</span><h1 className="break-words">{list.name}</h1><p>{ordered.length} tracks</p><div className="flex flex-wrap gap-2 mt-4"><button className="primary" disabled={!playable.length || !player.ready} onClick={() => player.playTracks(playable)}><Play size={17} fill="currentColor"/> Play</button><button className="btn" disabled={!playable.length} onClick={() => player.addQueue(playable)}><ListPlus size={17}/> Queue</button><button className="btn" onClick={() => { setName(list.name); setEditing(!editing); }}><Pencil size={16}/> Rename</button><button className="btn" onClick={() => { if (window.confirm(`Delete “${list.name}”? Your songs will remain in the library.`))
        action(db.playlists.delete(id).then(() => navigate('/playlists')), 'Playlist deleted'); }}><Trash2 size={16}/> Delete</button></div></div></header>{editing && <form className="flex gap-2" onSubmit={e => { e.preventDefault(); if (name.trim())
        action(editPlaylist(id, () => ({ name: name.trim() })).then(() => setEditing(false)), 'Playlist renamed'); }}><input aria-label="Playlist name" className="flex-1" value={name} maxLength={100} onChange={e => setName(e.target.value)} required/><button className="primary">Save</button><button type="button" className="btn" onClick={() => setEditing(false)}>Cancel</button></form>}<div className="flex flex-wrap gap-3"><div className="flex-1 min-w-[160px]"><SearchBar value={query} onChange={setQuery} placeholder="Search this playlist"/></div><button className="btn" aria-expanded={adding} aria-controls="playlist-add-panel" onClick={() => setAdding(!adding)}><Plus size={17}/> Add tracks</button></div>{adding && <section id="playlist-add-panel" className="panel p-4 space-y-3"><SearchBar value={addQuery} onChange={setAddQuery} placeholder="Find songs to add"/><div className="max-h-60 overflow-auto space-y-2">{options.length ? options.map(t => <label key={t.id} className="flex items-center gap-3 text-sm"><input type="checkbox" checked={selected.includes(t.id)} onChange={e => setSelected(old => e.target.checked ? [...old, t.id] : old.filter(x => x !== t.id))}/>{t.title} — {t.artist}</label>) : <p className="text-muted text-sm">No more matching tracks.</p>}</div><button className="primary" disabled={!selected.length} onClick={() => action(addToPlaylist(id, selected).then(() => { setSelected([]); setAdding(false); }), 'Tracks added')}>Add selected</button></section>}{query && <p className="text-xs text-muted">Clear search to reorder the full playlist.</p>}<SongList tracks={visible} reorderEnabled={!query} onRemove={trackId => action(editPlaylist(id, p => ({ trackIds: p.trackIds.filter(x => x !== trackId) })), 'Removed from playlist')} onMove={(from, to) => action(editPlaylist(id, p => ({ trackIds: moveItem(p.trackIds, from, to) })))}/></div>;
}
