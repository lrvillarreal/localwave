import { describe, it, expect } from 'vitest';
import { currentId, enqueue, makeQueue, nextIndex, normalizeQueue, remove, reorder, toggleShuffle } from '../src/lib/queue';
import { formatTime, moveItem } from '../src/lib/audio';
describe('queue invariants', () => {
    it('keeps the active ID when adding or moving upcoming songs', () => { const q = makeQueue(['a', 'b', 'c'], 'b', false); const r = enqueue(q, ['d', 'c'], true); expect(r.trackIds).toEqual(['a', 'b', 'd', 'c']); expect(currentId(r)).toBe('b'); expect(reorder(r, 3, 2).trackIds).toEqual(['a', 'b', 'c', 'd']); });
    it('does not duplicate songs or remove the active song', () => { const q = makeQueue(['a', 'a', 'b'], 'a', false); expect(enqueue(q, ['a', 'b', 'c']).trackIds).toEqual(['a', 'b', 'c']); expect(remove(q, 'a')).toEqual(q); });
    it('adjusts index when an earlier track is removed', () => { const q = makeQueue(['a', 'b', 'c'], 'b', false); expect(remove(q, 'a')).toEqual({ trackIds: ['b', 'c'], currentIndex: 0 }); });
    it('normalizes empty and duplicate queues', () => { expect(normalizeQueue({ trackIds: [], currentIndex: 0 }).currentIndex).toBe(-1); expect(normalizeQueue({ trackIds: ['a', 'a', 'b'], currentIndex: 2 })).toEqual({ trackIds: ['a', 'b'], currentIndex: 1 }); });
    it('handles repeat only on natural endings and wraps repeat-all', () => { const q = makeQueue(['a', 'b'], 'b', false); expect(nextIndex(q, 'off', true)).toBeNull(); expect(nextIndex(q, 'all', true)).toBe(0); expect(nextIndex(q, 'one', true)).toBe(1); expect(nextIndex(q, 'one', false)).toBeNull(); });
    it('shuffles future tracks without moving current or history', () => { const q = makeQueue(['a', 'b', 'c', 'd'], 'b', false); const result = toggleShuffle(q); expect(result.trackIds.slice(0, 2)).toEqual(['a', 'b']); expect(result.trackIds.slice(2).sort()).toEqual(['c', 'd']); });
    it('formats elapsed and long times', () => { expect(formatTime(65.2)).toBe('1:05'); expect(formatTime(3601)).toBe('1:00:01'); expect(formatTime(Infinity)).toBe('0:00'); expect(moveItem(['a', 'b'], 0, 1)).toEqual(['b', 'a']); });
});
