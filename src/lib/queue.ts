import type { Queue, RepeatMode } from '../types';
import { moveItem, shuffled } from './audio';
export const emptyQueue: Queue = { trackIds: [], currentIndex: -1 };
export function currentId(q: Queue): string | null { return q.trackIds[q.currentIndex] ?? null; }
export function normalizeQueue(q: Queue): Queue {
    const id = currentId(q);
    const trackIds = [...new Set(q.trackIds)];
    return { trackIds, currentIndex: id && trackIds.includes(id) ? trackIds.indexOf(id) : trackIds.length ? 0 : -1 };
}
export function makeQueue(ids: string[], first: string, shuffle: boolean): Queue {
    const unique = [...new Set(ids)];
    if (!unique.includes(first))
        unique.unshift(first);
    if (shuffle)
        return { trackIds: [first, ...shuffled(unique.filter(id => id !== first))], currentIndex: 0 };
    return { trackIds: unique, currentIndex: unique.indexOf(first) };
}
export function enqueue(q: Queue, ids: string[], next = false): Queue {
    const current = currentId(q);
    const incoming = [...new Set(ids)].filter(id => id !== current);
    if (!current)
        return normalizeQueue({ trackIds: [...q.trackIds, ...incoming], currentIndex: 0 });
    if (!next)
        return { ...q, trackIds: [...q.trackIds, ...incoming.filter(id => !q.trackIds.includes(id))] };
    const kept = q.trackIds.filter(id => !incoming.includes(id));
    const i = kept.indexOf(current);
    kept.splice(i + 1, 0, ...incoming);
    return { trackIds: kept, currentIndex: i };
}
export function remove(q: Queue, id: string): Queue {
    const current = currentId(q);
    if (current === id)
        return q; // Current track is controlled by playback, not upcoming queue.
    const trackIds = q.trackIds.filter(x => x !== id);
    return { trackIds, currentIndex: current ? trackIds.indexOf(current) : -1 };
}
export function reorder(q: Queue, from: number, to: number): Queue {
    if (from <= q.currentIndex || to <= q.currentIndex)
        return q;
    return { ...q, trackIds: moveItem(q.trackIds, from, to) };
}
export function toggleShuffle(q: Queue): Queue { return { ...q, trackIds: [...q.trackIds.slice(0, q.currentIndex + 1), ...shuffled(q.trackIds.slice(q.currentIndex + 1))] }; }
export function nextIndex(q: Queue, repeat: RepeatMode, ended: boolean): number | null {
    if (ended && repeat === 'one' && currentId(q))
        return q.currentIndex;
    if (q.currentIndex + 1 < q.trackIds.length)
        return q.currentIndex + 1;
    return repeat === 'all' && q.trackIds.length ? 0 : null;
}
