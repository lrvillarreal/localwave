import { useEffect } from 'react';
import { NavLink, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { AudioLines, CloudUpload, Library, ListMusic, Disc3 } from 'lucide-react';
import { Toaster } from 'sonner';
import { useRegisterSW } from 'virtual:pwa-register/react';
import { PlayerProvider, usePlayer } from './hooks/usePlayer';
import { TopBar } from './components/TopBar';
import { PlayerBar } from './components/PlayerBar';
import { Upload } from './pages/Upload';
import { Songs } from './pages/Songs';
import { Playlists } from './pages/Playlists';
import { PlaylistDetail } from './pages/PlaylistDetail';
import { NowPlaying } from './pages/NowPlaying';
const links = [{ to: '/songs', label: 'All songs', icon: Library }, { to: '/playlists', label: 'Playlists', icon: ListMusic }, { to: '/upload', label: 'Upload', icon: CloudUpload }, { to: '/now-playing', label: 'Now playing', icon: Disc3 }];
function Shell() {
    const p = usePlayer();
    const location = useLocation();
    const { offlineReady: [offlineReady], needRefresh: [needRefresh, setNeedRefresh], updateServiceWorker } = useRegisterSW();
    useEffect(() => { const path = location.pathname; document.title = `${links.find(x => path.startsWith(x.to))?.label ?? 'Localwave'} · Localwave`; }, [location.pathname]);
    return <div className="app-shell"><a className="skip-link" href="#main-content">Skip to content</a><aside className="sidebar"><div className="brand"><div className="brand-mark"><AudioLines size={28}/></div><div><strong>localwave<span className="text-accent">.</span></strong><small>YOUR MUSIC. YOUR DEVICE.</small></div></div><span className="eyebrow px-3 mt-8 block">DISCOVER</span><nav aria-label="Main navigation">{links.map(({ to, label, icon: Icon }) => <NavLink key={to} to={to} className={({ isActive }) => `nav-item ${isActive ? 'selected' : ''}`}><Icon size={21}/><span>{label}</span></NavLink>)}</nav><div className="sidebar-note"><AudioLines size={20} className="text-accent"/><p>Made for your music, not your data.</p><span>Local-first · no account</span></div></aside><div className="workspace"><TopBar offlineReady={offlineReady || Boolean(navigator.serviceWorker?.controller)}/>{needRefresh && <div className="update-banner" role="status"><span>New version available. Pause playback before updating.</span><button className="btn" disabled={p.playing} onClick={() => void updateServiceWorker(true)}>Update</button><button className="btn" onClick={() => setNeedRefresh(false)}>Later</button></div>}<main id="main-content" tabIndex={-1}><Routes><Route path="/" element={<Navigate to="/songs" replace/>}/><Route path="/songs" element={<Songs />}/><Route path="/upload" element={<Upload />}/><Route path="/playlists" element={<Playlists />}/><Route path="/playlists/:id" element={<PlaylistDetail />}/><Route path="/now-playing" element={<NowPlaying />}/><Route path="*" element={<div className="page"><h1>Page not available</h1><p className="text-muted">This route does not exist. Your offline library is still available.</p><NavLink className="btn" to="/songs">Return to library</NavLink></div>}/></Routes></main></div><PlayerBar /><nav className="mobile-nav" aria-label="Mobile navigation">{links.map(({ to, label, icon: Icon }) => <NavLink key={to} to={to} className={({ isActive }) => isActive ? 'selected' : ''}><Icon size={20}/><span>{label}</span></NavLink>)}</nav><Toaster theme={p.prefs.theme} position="top-right" richColors closeButton/></div>;
}
export default function App() { return <PlayerProvider><Shell /></PlayerProvider>; }
