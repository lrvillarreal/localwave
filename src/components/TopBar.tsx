import { useEffect, useState } from 'react';
import { Wifi, WifiOff, Sun, Moon, Download } from 'lucide-react';
import { usePlayer } from '../hooks/usePlayer';
interface InstallEvent extends Event {
    prompt(): Promise<void>;
    userChoice: Promise<{
        outcome: 'accepted' | 'dismissed';
    }>;
}
export function TopBar({ offlineReady }: {
    offlineReady: boolean;
}) { const p = usePlayer(); const [online, setOnline] = useState(navigator.onLine); const [install, setInstall] = useState<InstallEvent | null>(null); useEffect(() => { const change = () => setOnline(navigator.onLine); const before = (e: Event) => { e.preventDefault(); setInstall(e as InstallEvent); }; const installed = () => setInstall(null); window.addEventListener('online', change); window.addEventListener('offline', change); window.addEventListener('beforeinstallprompt', before); window.addEventListener('appinstalled', installed); return () => { window.removeEventListener('online', change); window.removeEventListener('offline', change); window.removeEventListener('beforeinstallprompt', before); window.removeEventListener('appinstalled', installed); }; }, []); return <header className="topbar"><div className="flex items-center gap-2 text-xs text-muted" role="status">{online ? <Wifi size={16} className="text-accent"/> : <WifiOff size={16}/>}<span>{!online ? 'Offline' : offlineReady ? 'Offline ready' : 'Online · preparing offline'}</span></div><div className="flex items-center gap-2">{install && <button className="btn" onClick={() => void install.prompt().then(() => install.userChoice).finally(() => setInstall(null))}><Download size={16}/> Install</button>}<button className="icon" aria-label={`Switch to ${p.prefs.theme === 'dark' ? 'light' : 'dark'} theme`} onClick={() => p.changePrefs({ theme: p.prefs.theme === 'dark' ? 'light' : 'dark' })}>{p.prefs.theme === 'dark' ? <Sun size={20}/> : <Moon size={20}/>}</button></div></header>; }
