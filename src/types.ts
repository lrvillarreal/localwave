export interface Track {
    id: string;
    title: string;
    artist: string;
    album: string;
    duration: number;
    year?: number;
    genre?: string;
    artworkBlobId?: string;
    audioBlobId: string;
    hash: string;
    filename: string;
    size: number;
    createdAt: string;
    updatedAt: string;
}
export interface BlobDoc {
    id: string;
    type: 'audio' | 'artwork';
    blob: Blob;
}
export interface Playlist {
    id: string;
    name: string;
    trackIds: string[];
    createdAt: string;
    updatedAt: string;
}
export type RepeatMode = 'off' | 'all' | 'one';
export interface Queue {
    trackIds: string[];
    currentIndex: number;
}
export interface AppSettings {
    id: 'settings';
    theme: 'dark' | 'light';
    repeat: RepeatMode;
    shuffle: boolean;
    lastQueue: Queue;
    lastTrackId: string | null;
    lastPosition: number;
    volume: number;
}
export const defaultSettings: AppSettings = { id: 'settings', theme: 'dark', repeat: 'off', shuffle: false, lastQueue: { trackIds: [], currentIndex: -1 }, lastTrackId: null, lastPosition: 0, volume: 0.85 };
