import { useRef, useState } from 'react';
import { CloudUpload } from 'lucide-react';
export function UploadDropzone({ onFiles, busy }: {
    onFiles: (files: File[]) => void;
    busy: boolean;
}) { const input = useRef<HTMLInputElement>(null); const [over, setOver] = useState(false); return <div className={`dropzone ${over ? 'dragging' : ''}`} onDragOver={e => { e.preventDefault(); if (!busy)
    setOver(true); }} onDragLeave={() => setOver(false)} onDrop={e => { e.preventDefault(); setOver(false); if (!busy)
    onFiles(Array.from(e.dataTransfer.files)); }}><CloudUpload size={44} className="text-accent"/><h2 className="text-xl font-bold">Drop your MP3s here</h2><p className="text-sm text-muted">Import a single song or your entire collection.</p><input ref={input} type="file" accept=".mp3,audio/mpeg" multiple hidden onChange={e => { onFiles(Array.from(e.target.files ?? [])); e.target.value = ''; }}/><button className="primary" disabled={busy} onClick={() => input.current?.click()}>Browse files</button><p className="text-xs text-muted">MP3 · up to 150 MB per file · stays on your device</p></div>; }
