import {ALBUM_PLACEHOLDER_NAME, ARTIST_PLACEHOLDER_NAME} from "../../consts.ts";
import type {SourceSong} from "../../model";

const MODIFIER_REGEX = /^([A-Za-z]+):\S+$/;

/** Where a filter name is being typed in a search query */
export interface FilterCompletion {
    /** The part of the name before the caret, empty when starting a new one */
    prefix: string;
    start: number;
    end: number;
}

/** Finds the filter name at the caret, or `null` when the caret isn't on one, such as inside a filter's value */
export function getFilterCompletion(query: string, caret: number): FilterCompletion | null {
    const prefix = /\S*$/.exec(query.slice(0, caret))![0];

    if (!/^[A-Za-z]*$/.test(prefix)) {
        return null;
    }

    // With nothing typed before the caret, the word after it is unrelated and must be kept
    const suffix = prefix ? /^[A-Za-z]*/.exec(query.slice(caret))![0] : '';

    return {prefix, start: caret - prefix.length, end: caret + suffix.length};
}

/** Writes the filter's name in place of the one being typed, returning the new query and where its value starts */
export function applyFilterCompletion(
    query: string,
    {prefix, start, end}: FilterCompletion,
    name: string,
): { value: string, caret: number } {
    const rest = query.slice(end);
    const suffix = prefix && rest.startsWith(':') ? rest.slice(1) : rest;
    const value = `${query.slice(0, start)}${name}:`;

    return {value: value + suffix, caret: value.length};
}

/** Whether the value can be written as a `key:value` modifier, which can't be empty or have whitespace */
export function isValidModifierValue(value: string): boolean {
    return /^\S+$/.test(value);
}

/**
 * Sets the `key:value` modifier in a source's search query: the first token with that key (case-insensitive) is
 * replaced in place and any others are removed, or it is appended when missing. Every other token is kept as is.
 * Mirrors the server's `QueryParser.Upsert`.
 */
export function upsertQueryModifier(query: string, key: string, value: string): string {
    if (!isValidModifierValue(value)) {
        throw new Error(`Invalid query value "${value}"`);
    }

    const modifier = `${key}:${value}`;
    const tokens: string[] = [];
    let found = false;

    for (const token of query.split(/\s+/).filter(Boolean)) {
        if (MODIFIER_REGEX.exec(token)?.[1].toLowerCase() !== key.toLowerCase()) {
            tokens.push(token);
        } else if (!found) {
            found = true;
            tokens.push(modifier);
        }
    }

    if (!found) {
        tokens.push(modifier);
    }

    return tokens.join(' ');
}

/**
 * The text to search for other versions of a song: its title, first artist and, optionally, album. The placeholders
 * of a missing artist or album are left out.
 */
export function getSongSearchQuery(
    song: Pick<SourceSong, 'title' | 'artists' | 'album'>,
    {withAlbum = false}: { withAlbum?: boolean } = {},
): string {
    const artist = song.artists.find(({name}) => !isPlaceholder(name, ARTIST_PLACEHOLDER_NAME))?.name;
    const album = withAlbum && song.album && !isPlaceholder(song.album.name, ALBUM_PLACEHOLDER_NAME)
        ? song.album.name
        : undefined;

    return [song.title, artist, album].map(part => part?.trim()).filter(Boolean).join(' ');
}

function isPlaceholder(name: string, placeholder: string): boolean {
    return name.trim().toLowerCase() === placeholder.toLowerCase();
}

/** The query string parameters of the purchases page */
export interface PurchasesSearchParams {
    search?: string;
}

/** Reads the purchases page's parameters, where the router gives text such as `1999` or `true` as another type */
export function validatePurchasesSearch(params: Record<string, unknown>): PurchasesSearchParams {
    const {search} = params;
    const isText = typeof search === 'string' || typeof search === 'number' || typeof search === 'boolean';

    return {search: isText ? String(search) || undefined : undefined};
}
