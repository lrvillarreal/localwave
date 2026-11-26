import { useMemo, useState } from 'react';
import { Play, Plus } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useAvailableAudio, useTracks } from '../hooks/useIndexedDb';
import { usePlayer } from '../hooks/usePlayer';
import { SearchBar } from '../components/SearchBar';
import { SongList } from '../components/SongList';
import { formatTime } from '../lib/audio';
type Sort = 'recent' | 'title' | 'artist' | 'album' | 'duration';
export function Songs() {
    const tracks = useTracks();
    const available = useAvailableAudio();
    const p = usePlayer();
    const [query, setQuery] = useState('');
    const [genre, setGenre] = useState('');
    const [sort, setSort] = useState<Sort>('recent');
    const genres = useMemo(() => [...new Set((tracks ?? []).map(t => t.genre).filter((g): g is string => Boolean(g)))].sort(), [tracks]);
    const filtered = useMemo(() => { const q = query.toLowerCase().trim(); const result = (tracks ?? []).filter(t => (!genre || t.genre === genre) && [t.title, t.artist, t.album, t.genre ?? ''].some(s => s.toLowerCase().includes(q))); return result.sort((a, b) => sort === 'recent' ? b.createdAt.localeCompare(a.createdAt) : sort === 'duration' ? a.duration - b.duration : a[sort].localeCompare(b[sort])); }, [tracks, query, genre, sort]);
    const playable = filtered.filter(t => available?.has(t.audioBlobId)).map(t => t.id);
    return <div className="page"><header className="hero"><div><span className="eyebrow">LOCAL LIBRARY</span><h1>All songs</h1><p>{tracks?.length ?? 0} tracks · {formatTime((tracks ?? []).reduce((sum, t) => sum + t.duration, 0))} total</p><div className="flex flex-wrap gap-3 mt-6"><button className="primary" disabled={!playable.length || !p.ready} onClick={() => p.playTracks(playable)}><Play size={18} fill="currentColor"/> Play all</button><Link to="/upload" className="btn"><Plus size={18}/> Import songs</Link></div></div><div className="hero-art" aria-hidden="true"><div /><div /><div /><div /><div /><div /><div /></div></header><div className="flex flex-wrap items-center gap-3"><div className="flex-1 min-w-[180px]"><SearchBar value={query} onChange={setQuery}/></div><select aria-label="Filter genre" value={genre} onChange={e => setGenre(e.target.value)}><option value="">All genres</option>{genres.map(g => <option key={g}>{g}</option>)}</select><select aria-label="Sort songs" value={sort} onChange={e => setSort(e.target.value as Sort)}><option value="recent">Recently added</option><option value="title">Title A–Z</option><option value="artist">Artist A–Z</option><option value="album">Album A–Z</option><option value="duration">Duration</option></select></div>{tracks === undefined ? <p role="status" className="text-muted">Loading library…</p> : <SongList tracks={filtered}/>}</div>;
}
