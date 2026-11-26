import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Plus, ListMusic } from 'lucide-react';
import { toast } from 'sonner';
import { usePlaylists, useTracks } from '../hooks/useIndexedDb';
import { createPlaylist } from '../db/indexedDb';
import { PlaylistCard } from '../components/PlaylistCard';
import { friendlyError } from '../lib/audio';
export function Playlists() { const playlists = usePlaylists(); const tracks = useTracks() ?? []; const [name, setName] = useState(''); const [busy, setBusy] = useState(false); const navigate = useNavigate(); return <div className="page"><header className="page-heading"><span className="eyebrow">CURATE YOUR SOUND</span><h1>Playlists</h1><p>Organize your favorites for every mood.</p></header><form className="panel p-4 flex flex-wrap gap-3 items-end" onSubmit={e => { e.preventDefault(); if (!name.trim() || busy)
    return; setBusy(true); void createPlaylist(name).then(id => { toast.success('Playlist created'); navigate(`/playlists/${id}`); }).catch(e => toast.error(friendlyError(e))).finally(() => setBusy(false)); }}><label className="flex-1 min-w-[160px] text-sm font-medium">New playlist<input className="mt-2 w-full" value={name} maxLength={100} placeholder="e.g. Late night drive" onChange={e => setName(e.target.value)} required/></label><button className="primary" disabled={!name.trim() || busy}><Plus size={20}/> Create playlist</button></form>{playlists === undefined ? <p role="status">Loading playlists…</p> : playlists.length ? <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-4">{[...playlists].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt)).map(x => <PlaylistCard key={x.id} playlist={x} tracks={tracks}/>)}</div> : <div className="empty"><ListMusic size={44}/><h3>Your first playlist awaits</h3><p>Create a playlist, then add tracks from your library.</p></div>}</div>; }
