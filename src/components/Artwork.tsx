import { useEffect, useState } from 'react';
import { Music2 } from 'lucide-react';
import type { Track } from '../types';
import { useBlob } from '../hooks/useIndexedDb';
import { placeholderColor } from '../lib/audio';
export function Artwork({ track, className = '' }: {
    track?: Track;
    className?: string;
}) {
    const doc = useBlob(track?.artworkBlobId);
    const [url, setUrl] = useState('');
    const [failed, setFailed] = useState(false);
    const [cacheFailed, setCacheFailed] = useState(false);
    useEffect(() => { setFailed(false); setCacheFailed(false); if (!doc?.blob) {
        setUrl('');
        return;
    } const objectUrl = URL.createObjectURL(doc.blob); setUrl(objectUrl); return () => URL.revokeObjectURL(objectUrl); }, [doc]);
    const cachedUrl = track?.artworkBlobId && navigator.serviceWorker?.controller && !cacheFailed ? `/__localwave_artwork/${track.hash}` : null;
    const initials = (track?.title || '').split(/\s+/).slice(0, 2).map(x => x[0]?.toUpperCase()).join('');
    return <div className={`artwork ${className}`} style={{ background: placeholderColor(track?.hash ?? '12a87f') }}>{url && !failed ? <img src={cachedUrl ?? url} alt="" onError={() => { if (cachedUrl)
        setCacheFailed(true);
    else
        setFailed(true); }} draggable={false}/> : <span aria-hidden="true" className="font-semibold tracking-widest">{initials || <Music2 size={30}/>}</span>}</div>;
}
