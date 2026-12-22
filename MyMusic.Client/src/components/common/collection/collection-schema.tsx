import type {Property} from "csstype";
import type {FilterMetadataResponse} from "../../filters/use-filter-metadata.ts";

export type {FilterMetadataResponse};

export type SortDirection = 'asc' | 'desc';

export interface CollectionSortField<M> {
    field: keyof M & string;
    direction: SortDirection;
    getValue?: (elem: M) => string | number | null | undefined;
}

export type CollectionSort<M> = CollectionSortField<M>[];

export type CollectionFilterMode = 'client' | 'server' | 'none';

export interface CollectionSchema<M> {
    key: (elem: M) => React.Key;
    actions?: (elems: M[]) => CollectionSchemaAction<M>[];
    filterMetadata?: FilterMetadataResponse;
    fetchFilterValues?: (field: string, searchTerm: string) => Promise<string[]>;
    /** Sort applied when the collection has no stored sort state */
    defaultSort?: CollectionSort<M>;

    //#region Table

    estimateTableRowHeight: (index: number) => number;
    columns: CollectionSchemaColumn<M>[];

    //#endregion Table

    //#region List

    estimateListRowHeight: (index: number) => number;
    renderListArtwork: (elem: M, size: number, allItems?: M[]) => React.ReactNode;
    renderListTitle: (elem: M, lineClamp: number) => React.ReactNode;
    renderListSubTitle: (elem: M, lineClamp: number) => React.ReactNode;

    //#endregion List

    //#region Search

    searchVector: (elem: M) => string;

    //#endregion Search
}

export type CollectionSchemaAction<M> =
    { divider: boolean }
    | { group: string }
    | CollectionSchemaActionButton<M>;

export interface CollectionSchemaActionButton<M> {
    name: string,
    renderIcon: () => React.ReactNode,
    renderLabel: () => React.ReactNode,
    onClick: (elems: M[]) => void, // TODO Event args
    primary?: boolean;
}

export interface CollectionSchemaColumn<M> {
    name: string;
    displayName: string;
    render: (elem: M, index?: number, allItems?: M[]) => React.ReactNode;
    sortable?: boolean;
    hidden?: boolean;
    width?: Property.Width<string | number> | undefined;
    align?: Property.TextAlign | undefined;
    getValue?: (elem: M) => string | number | null | undefined;
    /** Actions for a row's cell in this column, shown before the row's own in the table's context menu */
    contextActions?: (elem: M) => CollectionSchemaAction<M>[];
}

/**
 * Picks the sort a collection starts with: the stored one when the collection already has state
 * (even an empty sort the user chose), otherwise the schema's default.
 */
export function resolveInitialSort<M>(storedSort: CollectionSort<M> | undefined, defaultSort: CollectionSort<M> | undefined): CollectionSort<M> {
    return storedSort ?? defaultSort ?? [];
}

export function getColumnWidthPixels(width: unknown): number | null {
    if (typeof width === 'number') {
        return width;
    }

    if (typeof width === 'string' && width.endsWith('px')) {
        return parseFloat(width.substring(0, width.length - 2));
    }

    return null;
}

export function getColumnWidthFractions(width: unknown): number | null {
    if (typeof width === 'number') {
        return null;
    }

    if (typeof width === 'string' && width.endsWith('fr')) {
        return parseFloat(width.substring(0, width.length - 2));
    }

    return null;
}