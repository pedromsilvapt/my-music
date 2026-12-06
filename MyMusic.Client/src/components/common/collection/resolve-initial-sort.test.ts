import {describe, expect, it} from 'vitest';
import {type CollectionSort, resolveInitialSort} from './collection-schema';

interface TestSong {
    id: number;
    createdAt: string;
}

const defaultSort: CollectionSort<TestSong> = [{field: 'createdAt', direction: 'desc'}];

describe('resolveInitialSort', () => {
    it('uses the default sort when there is no stored state', () => {
        expect(resolveInitialSort<TestSong>(undefined, defaultSort)).toEqual(defaultSort);
    });

    it('keeps an empty stored sort instead of the default', () => {
        expect(resolveInitialSort<TestSong>([], defaultSort)).toEqual([]);
    });

    it('keeps the stored sort over the default', () => {
        const stored: CollectionSort<TestSong> = [{field: 'id', direction: 'asc'}];
        expect(resolveInitialSort<TestSong>(stored, defaultSort)).toEqual(stored);
    });

    it('falls back to no sort without stored state or default', () => {
        expect(resolveInitialSort<TestSong>(undefined, undefined)).toEqual([]);
    });
});
