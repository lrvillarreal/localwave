# Localwave

**Your music. Your device.** A local-first Spotify-inspired music library and installable PWA. No login, cloud storage, streaming service, paid API or server. Import MP3s you are authorized to use; audio, art, tags and playlists remain in your browser's IndexedDB. Localwave is not affiliated with Spotify.

## Features

- Batch MP3 drag/drop, browser ID3 parsing via the maintained `music-metadata` package, filename fallback, SHA-256 deduplication, resized cover art, per-file progress and errors.
- Search songs by title, artist, album or genre; genre filter; sorting; selection; queue/Play Next; add to playlists.
- Playlist create, rename, delete, add, remove, search and reorder. Drag handles on desktop; up/down controls for touch and keyboard.
- Persistent audio engine across routes, scrubbing, volume, skip, repeat off/all/one, shuffle, upcoming queue, Media Session integration where supported.
- App-shell precaching, bounded artwork cache backed by IndexedDB, offline audio and installability; light/dark mode; offline readiness indicator.
- JSON metadata backup and merge/restore. Original MP3 files can re-link by SHA-256.
- No external fonts or runtime CDN requests. Dev-only synthetic test tones.

## Screenshots

Add real screenshots after passing acceptance tests; these paths are placeholders, not captured screens.

| Screen | Suggested screenshot |
|---|---|
| All songs | `docs/screenshots/library.png` |
| Upload | `docs/screenshots/import.png` |
| Playlists | `docs/screenshots/playlists.png` |
| Now playing | `docs/screenshots/player.png` |
| Mobile installed PWA | `docs/screenshots/mobile.png` |

## Setup (Windows/macOS/Linux)

Requirements: Node.js 22.12+ on the 22.x line, 24.x, or 26+, and npm, a modern browser, a few legal MP3 files (one with embedded cover art). No API keys.

```sh
npm ci
npm run dev
```

Open the localhost URL printed by Vite. Use the app with your MP3s. For generated six-second WAV test tones, copy `.env.example` to `.env.local`, set `VITE_ENABLE_DEMO=true`, restart dev, and click **Seed demo tones** on Upload. The button is never enabled in a production build. These tones are original generated audio, not existing music. Real MP3s are still necessary to verify ID3 and embedded artwork.

```sh
npm run lint
npm run test
npm run build
npm run preview
```

`npm run check` runs lint, Vitest and production build. `npm run format` formats all source. Use the supplied `package-lock.json` with `npm ci` for reproducible installs; intentional dependency updates use `npm install` and update the lockfile.

Security maintenance: React Router 7.18.7+ and Vitest 5.1.2+ replace the vulnerable initial versions. A scoped npm override pins Workbox's `glob` dependency to 14.0.6 because Workbox 7.4.1 still requests the affected 11.x line. This replacement was verified by building the service worker and injecting its precache manifest. Re-evaluate the override when updating Workbox.

## Architecture

```mermaid
flowchart TD
    A[React Router pages] --> B[PlayerProvider / native audio]
    A --> C[Dexie live queries]
    D[Batch MP3 import] --> E[SHA-256 and ID3 parser]
    E --> F[IndexedDB]
    C --> F
    B --> F
    F --> G[Audio Blob object URL]
    B --> H[Media Session API]
    I[Service worker] --> J[Precached application shell]
    I --> K[Bounded thumbnail cache]
    K --> F
    A --> L[JSON metadata backup]
```

```mermaid
erDiagram
    TRACKS ||--o| BLOBS : audioBlobId
    TRACKS ||--o| BLOBS : artworkBlobId
    PLAYLISTS }o--o{ TRACKS : ordered_trackIds
    APP_SETTINGS }o--o{ TRACKS : lastQueue_trackIds
    TRACKS {
        string id PK
        string hash UK
        string audioBlobId
        string artworkBlobId
        string title
        string artist
        string album
        number duration
        number year
        string genre
        string filename
        number size
        string createdAt
        string updatedAt
    }
    BLOBS {
        string id PK
        string type
        Blob blob
    }
    PLAYLISTS {
        string id PK
        string name
        array trackIds
        string createdAt
        string updatedAt
    }
    APP_SETTINGS {
        string id PK
        string theme
        string repeat
        boolean shuffle
        object lastQueue
        string lastTrackId
        number lastPosition
        number volume
    }
```

DB: `localwave-library`, Dexie schema v1. Track ID = SHA-256 of the entire file; blob keys `audio:<hash>` and `artwork:<hash>`. Playlist IDs are UUIDs. Audio and metadata are saved in a single transaction. Future migrations must append `version(n).stores(...).upgrade(...)`, never change v1 in place. The service worker does not create or migrate the DB. For an eventual destructive schema migration, close all old tabs and back up first.

Queue stores unique track IDs and a current index, so selecting the same song twice does not enqueue two copies. **Play Next** moves selected songs immediately after current. Clear keeps the current track and discards history/upcoming. Shuffle randomizes upcoming tracks (the order stays shuffled when disabled); repeat-one applies on natural track end, not manual Next. Session is saved every 3 seconds and on pause, queue changes, pagehide and visibility change; restoration stays paused to respect autoplay restrictions. Two simultaneous tabs are not synchronized for transport state: last writer wins for settings.

Artwork: embedded art is converted to at most 640px and stored locally. A controlling service worker serves `/__localwave_artwork/<hash>` from a cache-first, maximum 80-image derived cache; IndexedDB supplies misses. Object URL fallback works before service-worker control and if the cache route fails. Audio is never cached by the service worker: the player reads the audio Blob directly from IndexedDB and revokes the URL on source change/unmount.

## Deploy to Vercel

1. Push this folder to your own GitHub repository (do not commit real music files).
2. On Vercel, select Add New → Project and import the repository. Framework preset: Vite. Root directory: folder containing `package.json`.
3. Install: npm ci. Build: `npm run build`. Output: `dist`. Node: 22.x (22.12 or newer).
4. Deploy. The included `vercel.json` provides an SPA rewrite to `index.html`; Vercel serves existing build files before the fallback rewrite. No API routes or environment variables required.
5. Open the HTTPS deployment, then wait for **Offline ready**. If you later deploy a new version, the update banner appears; pause playback and choose Update.

## PWA install and offline test

Service workers require HTTPS or localhost. `npm run dev` intentionally does not register a service worker. Use `npm run build && npm run preview` for production-mode tests. For offline testing, use a fresh browser profile or clear previous service workers and Cache Storage for the test origin (do not clear a real music library).

- Open the preview online and wait for **Offline ready**. DevTools → Application → Service Workers should show activated; Cache Storage should contain the Workbox precache. Verify manifest icons and standalone display.
- Chromium: click Install in the toolbar if offered, or browser menu → Install Localwave. iOS Safari: Share → Add to Home Screen. Installation UI depends on browser.
- Import several MP3s. Play and seek one. In DevTools Network select Offline and reload `/songs`, then directly navigate to `/playlists` and `/now-playing`. Play tracks, view embedded artwork, create and reorder a playlist, and reload again. Close/reopen the PWA while disconnected; the library and queue should persist. Restored playback is paused; press Play.
- A first-ever visit while offline cannot load any service worker or app. After initial installation the shell is precached, unknown routes show an app message, and `/offline.html` serves as a navigation error fallback when available.

## Backup and restore

1. Upload → Backup & restore → Export JSON. Keep original MP3s separately (preferably an independent backup). JSON includes library metadata, content hashes, and playlist order, not audio, artwork, settings or playback history.
2. In the same origin/browser, choose Restore JSON. Existing audio blobs are reused and existing metadata is kept. Matching playlists merge track IDs without duplicating entries.
3. In a new browser/device/origin, restore JSON, then import the exact original MP3s. Missing audio is labeled and disabled for playback; matching content hashes reconnect the saved record and re-extract artwork. Changed ID3 tags change the file hash and create a new track. Restore does not upload anything to a server.

## Acceptance checklist (manual browser tests)

| ID | Steps | Expected |
|---|---|---|
| A01 | Import three MP3s, including one with embedded art and one without. | Per-file progress; three rows; tags/cover/placeholder correct; actual audio decodes. |
| A02 | Import same file under another name; import invalid/empty MP3. | Duplicate detected by hash; invalid input shows error; existing library unaffected. |
| A03 | Search artist, filter genre, sort title/duration; select multiple. | Correct filtered/sorted list and selection. |
| A04 | Add multiple to queue; open Now Playing; press Play, seek, pause, resume. | Audio plays locally; elapsed time updates; queue reflects next tracks. |
| A05 | Hide/show queue; reorder, remove, Play Next, clear. | Visible and ARIA expanded state; correct order/current track preserved. |
| A06 | Test previous, next, repeat-one/all/off and shuffle. | Expected track transitions; shuffle preserves current. |
| A07 | Create playlist, add tracks from detail and Songs; drag or move with arrows; rename, search, remove. | Order persists; only membership changes; deleting playlist leaves tracks intact. |
| A08 | Export JSON, restore same JSON twice. | No duplicate IDs; playlists remain; audio remains linked. |
| A09 | Restore JSON in fresh origin; import exact MP3s. | Missing audio initially; re-import relinks, restores artwork and playback. |
| A10 | Production preview online → offline-ready → disable network → reload each route → play/seek. | Shell, library, artwork and playback work offline; route refresh works. |
| A11 | Pause at 10s, close and reopen. | Last queue, track, theme and position restored (within periodic-save interval). |
| A12 | Keyboard-only navigation; reduced motion; phone-width viewport; install. | Focus visible, labeled controls, reorder arrows, responsive navigation; manifest validated. |
| A13 | Deploy to HTTPS; refresh `/playlists/<id>`; inspect `/sw.js` response. | Deep link returns app; worker serves JS, not HTML; offline reload after first visit. |
| A14 | Lock screen or use media keys in a supported browser. | Supported play/pause/seek/skip metadata/actions work; unsupported actions do not crash. |

The automated tests in `tests/queue.test.ts` cover pure queue and time-formatting functions. They are not end-to-end offline tests.

## Known limitations and troubleshooting

- IndexedDB is scoped by browser profile and origin. A localhost library does not automatically appear on Vercel. Private browsing, clearing browser data, storage pressure or browser policies can remove stored data. Persistent storage is a request, never a guarantee.
- Imports are limited to 150 MB per MP3 to bound the memory cost of Web Crypto hashing; large batches run sequentially. The UI is designed for ordinary personal libraries; thousands of tracks may need virtualization and more extensive profiling.
- Metadata parser is loaded on first import. Some malformed/nonstandard ID3 tags fall back to filenames. Some browsers may reject an unsupported audio encoding even if it ends in `.mp3`. The app does not transcode music.
- iOS/Safari background audio, volume adjustment, autoplay permissions, Media Session artwork/actions and storage persistence vary. Hardware/media controls are best effort, not guaranteed. If audio fails to start on a new track, tap Play again. If artwork decoding fails, a gradient placeholder is used.
- Drag-and-drop uses native HTML DnD (desktop). Use visible arrow buttons on mobile and with keyboard. Shuffle does not restore the previous order when disabled. This is a deliberate simple queue model.
- No sync, subscription, streaming, online search, DRM bypass, or full audio ZIP backup. No license rights are transferred by importing audio.
- If import fails due to quota, back up original files and free origin/device storage. Clearing this site's data deletes the library; do not use it as a casual troubleshooting step.
- If an updated service worker is waiting, pause and click Update. If a preview has an old cached shell, test with a clean browser profile rather than deleting real data.
- The selected desktop navigation item in the light theme has a known contrast issue (4.28:1 versus the required 4.5:1); this remains pending correction.
- If `npm install` cannot reach the registry, check network/proxy configuration. A dependency version change may require adjusting code; use the supplied `npm run check` and acceptance steps before deployment.

## Verification status of this delivery

The initial source was generated without npm registry connectivity. The subsequent Windows verification completed dependency installation, ESLint, all seven Vitest tests, full TypeScript checking and the Vite/PWA production build. The dependency security audit reported zero known vulnerabilities on November 26, 2026. An isolated Edge browser audit also verified import, playback, playlists, backups and offline reopening. Accessibility checks identified the light-theme navigation contrast issue noted above. Actual OS-level PWA installation, real mobile devices and hardware media controls remain untested; see `VERIFICATION.md` for the actual checks and limits.
