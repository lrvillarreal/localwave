import { Link } from 'react-router-dom';
import { ListMusic, ArrowUpRight } from 'lucide-react';
import type { Playlist, Track } from '../types';
import { Artwork } from './Artwork';
export function PlaylistCard({ playlist, tracks }: {
    playlist: Playlist;
    tracks: Track[];
}) { const cover = tracks.find(t => t.id === playlist.trackIds[0]); return <Link to={`/playlists/${playlist.id}`} className="playlist-card panel group"><div className="relative">{cover ? <Artwork track={cover} className="aspect-square w-full text-4xl"/> : <div className="artwork aspect-square bg-accent/10 text-accent"><ListMusic size={48}/></div>}<span className="absolute bottom-3 right-3 rounded-full bg-black/70 p-2 text-white group-hover:bg-black"><ArrowUpRight size={20}/></span></div><h2 className="font-bold truncate text-lg mt-3">{playlist.name}</h2><p className="text-sm text-muted">{playlist.trackIds.length} tracks</p></Link>; }
