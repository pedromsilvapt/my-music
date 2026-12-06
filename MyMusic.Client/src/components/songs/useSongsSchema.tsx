import {Anchor, Text} from "@mantine/core";
import {
    IconArrowForward,
    IconArrowMerge,
    IconArrowRightDashed,
    IconArrowsShuffle,
    IconDevicesCog,
    IconDownload,
    IconEdit,
    IconHeart,
    IconHeartFilled,
    IconMusic,
    IconPlayerPlayFilled,
    IconPlayerSkipForward,
    IconPlayerStop,
    IconPlaylistAdd,
    IconTrash,
    IconX
} from "@tabler/icons-react";
import {saveAs} from 'file-saver';
import {modals} from '@mantine/modals';
import {SONG_EDITOR_MODAL_SIZE} from "../../consts.ts";
import {useCallback, useMemo} from "react";
import {useTranslation} from "react-i18next";
import {getDownloadSongUrl} from "../../client/songs";
import {useDeleteSongs} from "../../client/songs";
import {useGetDevices} from "../../client/devices";
import {useManageDevicesContext} from "../../contexts/manage-devices-context";
import {useManagePlaylistsContext} from "../../contexts/manage-playlists-context";
import {useQueue, useQueueMutations} from "../../contexts/player-context";
import {useConfirmDelete} from "../../hooks/use-confirm-delete";
import {useToggleFavorites} from "../../hooks/use-favorites";
import {useImportSharedSongWithSongsInvalidation} from "../../hooks/use-import-shared-song";
import {usePlayInNewQueue} from "../../hooks/use-play-in-new-queue";
import {useQueueList} from "../../hooks/use-queues";
import type {GetPlaylistSongItem, ListSongItem} from "../../model";
import {isPlaylistSong} from "../../utils/type-guards";
import {usePlaybackActions, usePlaybackStore} from "../../stores/playback-store";
import {TEXT_COLOR} from "../../utils/colors.ts";
import Artwork from "../common/artwork";
import type {CollectionSchema} from "../common/collection/collection";
import SongAlbum from "../common/fields/song-album";
import SongArtists from "../common/fields/song-artists";
import SongArtwork from "../common/fields/song-artwork";
import SongSubTitle from "../common/fields/song-sub-title";
import SongTitle from "../common/fields/song-title";
import {useFilterMetadata} from "../filters/use-filter-metadata.ts";
import {usePlayHandler} from "../player/usePlayHandler";
import {SongDevicesCell} from "./song-devices-cell";
import {SongRatingCell} from "./song-rating-cell";
import {useSetSongRating} from "../../hooks/use-set-song-rating";
import type {QueueContext} from "../../utils/queue-name-generator";
import {getPositionColumnWidth} from "./position-column";

export interface UseSongsSchemaOptions {
    visibleQueueId?: number | null;
    currentQueueId?: number | null;
    visibleQueueCurrentSongId?: number | null;
    queueContext?: QueueContext;
    queueId?: number | null;
    /** Digits of the largest position the position column (now playing only) must fit. */
    positionDigits?: number;
    /** Starts the collection sorted by newest first (createdAt DESC), unless it has a stored sort. */
    defaultSortByCreatedAt?: boolean;
}

export function useSongsSchema(nowPlaying: boolean = false, options?: UseSongsSchemaOptions): CollectionSchema<ListSongItem> {
    const {t} = useTranslation(["songs", "common"]);
    const {playNext, playLast, removeBySongIds, shuffleByIndices, toggleStopAfterPlayback, toggleSkipNextPlayback} = useQueueMutations();
    const {setIsFavorite} = usePlaybackActions(s => ({setIsFavorite: s.setIsFavorite}));
    const {queue, currentSongId: queueCurrentSongId} = useQueue();
    const {queues} = useQueueList();

    const effectiveVisibleQueueId = options?.visibleQueueId ?? null;
    const effectiveCurrentQueueId = options?.currentQueueId ?? null;
    const effectiveVisibleQueueCurrentSongId = options?.visibleQueueCurrentSongId ?? null;
    const effectiveQueueId = options?.queueId ?? null;
    const positionDigits = options?.positionDigits ?? 1;
    const defaultSortByCreatedAt = !nowPlaying && (options?.defaultSortByCreatedAt ?? false);

    const visibleQueue = useMemo(() =>
            queues.find(q => q.id === effectiveVisibleQueueId),
        [queues, effectiveVisibleQueueId]
    );
    const isViewingActiveQueue = effectiveVisibleQueueId === effectiveCurrentQueueId;
    const isPlaying = usePlaybackStore((s) =>
        s.current.type === 'LOADED' ? s.current.isPlaying : false
    );

    const toggleFavoritesOnSuccess = useCallback((data: { data: { songs: Array<{ id: number; isFavorite: boolean }> } }) => {
        for (const song of data.data.songs) {
            setIsFavorite(song.isFavorite, song.id);
        }
    }, [setIsFavorite]);

    const toggleFavorites = useToggleFavorites(toggleFavoritesOnSuccess);

    const setSongRating = useSetSongRating();

    const deleteSongs = useDeleteSongs();
    const confirmDelete = useConfirmDelete();
    const handleDelete = useCallback((songs: ListSongItem[]) => {
        confirmDelete({
            title: songs.length === 1 ? t("songs:schema.deleteTitle") : t("songs:schema.deleteTitlePlural", {count: songs.length}),
            children: (
                <Text size="sm">
                    {songs.length === 1
                        ? t("songs:schema.deleteConfirmSingle", {name: songs[0]!.title})
                        : t("songs:schema.deleteConfirmPlural", {count: songs.length})}
                </Text>
            ),
            onConfirm: () => deleteSongs.mutateAsync({data: {songIds: songs.map(s => s.id)}}),
            errorMessage: songs.length === 1
                ? t("songs:schema.deleteFailedSingle", {name: songs[0]!.title})
                : t("songs:schema.deleteFailedPlural", {count: songs.length}),
        });
    }, [confirmDelete, deleteSongs, t]);

    const queueContext = useMemo(() => 
        options?.queueContext ?? {type: 'songs' as const}, 
        [options?.queueContext]
    );
    const playInNewQueue = usePlayInNewQueue();
    const playHandler = usePlayHandler(nowPlaying, {visibleQueueId: effectiveVisibleQueueId, currentQueueId: effectiveCurrentQueueId});
    const {open: openManagePlaylists} = useManagePlaylistsContext();
    const {open: openManageDevices} = useManageDevicesContext();
    const importSharedSong = useImportSharedSongWithSongsInvalidation();
    const {data: filterMetadata} = useFilterMetadata('songs');

    const {data: devicesData} = useGetDevices();
    const allDevices = useMemo(() => devicesData?.data.devices ?? [], [devicesData]);

    const fetchFilterValues = useCallback(async (field: string, searchTerm: string) => {
        const params = new URLSearchParams({field, limit: "15"});
        if (searchTerm) params.set("search", searchTerm);
        const response = await fetch(`/api/songs/filter-values?${params}`);
        if (!response.ok) return [];
        const data = await response.json();
        return data.values as string[];
    }, []);

    return useMemo(() => ({
        key: row => row.id,
        searchVector: song => `${song.title} - ${song.artists.map(a => a.name).join(', ')} - ${song.album.name}`,
        filterMetadata,
        fetchFilterValues,
        defaultSort: defaultSortByCreatedAt
            ? [{field: 'createdAt', direction: 'desc', getValue: (song: ListSongItem) => song.createdAt}]
            : undefined,

        estimateTableRowHeight: () => 47 * 2,
        columns: [
            ...(nowPlaying ? [{
                name: 'position',
                displayName: '',
                render: (row: ListSongItem & { order?: number }) => (
                    <Text c="dimmed" style={{fontVariantNumeric: 'tabular-nums', whiteSpace: 'nowrap'}}>
                        #{row.order ?? 1}
                    </Text>
                ),
                align: 'center',
                width: getPositionColumnWidth(positionDigits),
            }] : []),
            {
                name: 'artwork',
                displayName: '',
                render: (row, _index, allItems) => (
                    <SongArtwork
                        id={row.cover}
                        onClick={ev => playHandler([row], ev, queueContext, allItems)}
                    />
                ),
                width: 52,
            },
            {
                name: 'title',
                displayName: t("songs:schema.columns.title"),
                render: row => {
                    const visibleQueueCurrentSongId = effectiveVisibleQueueCurrentSongId ?? visibleQueue?.currentSongId;
                    const isCurrentSongOfVisibleQueue = visibleQueueCurrentSongId === row.id;
                    const currentSongIndicator = nowPlaying && isCurrentSongOfVisibleQueue
                        ? (isViewingActiveQueue
                            ? (isPlaying ? 'playing' : 'paused')
                            : 'paused')
                        : null;
                    const stopAfterPlayback = isPlaylistSong(row) ? row.stopAfterPlayback : false;
                    const skipNextPlayback = isPlaylistSong(row) ? row.skipNextPlayback : false;

                    return <SongTitle
                        title={row.title}
                        songId={row.id}
                        isExplicit={row.isExplicit}
                        currentSongIndicator={currentSongIndicator}
                        stopAfterPlayback={stopAfterPlayback}
                        skipNextPlayback={skipNextPlayback}
                    />;
                },
                width: '2fr',
                sortable: true,
            },
            {
                name: 'artists',
                displayName: t("songs:schema.columns.artists"),
                render: row => <SongArtists artists={row.artists}/>,
                getValue: song => song.artists?.[0].name,
                width: '1fr',
                sortable: true,
            },
            {
                name: 'album',
                displayName: t("songs:schema.columns.album"),
                render: row => <SongAlbum name={row.album.name} albumId={row.album.id}/>,
                getValue: song => song.album.name,
                width: '1fr',
                sortable: true,
            },
            {
                name: 'genres',
                displayName: t("songs:schema.columns.genres"),
                render: row => row.genres.map(((genre, i) => <>
                    {i > 0 && ', '}
                    <Anchor key={genre.id} c={TEXT_COLOR}>{genre.name}</Anchor>
                </>)),
                width: '1fr',
            },
            {
                name: 'year',
                displayName: t("songs:schema.columns.year"),
                render: row => row.year,
                align: 'center',
                width: 55,
                sortable: true,
            },
            {
                name: 'duration',
                displayName: t("songs:schema.columns.duration"),
                render: row => row.duration,
                align: 'right',
                width: 80,
                sortable: true,
            },
            {
                name: 'rating',
                displayName: t("songs:schema.columns.rating"),
                render: row => <SongRatingCell songId={row.id} rating={row.rating} onChange={setSongRating.mutate}/>,
                getValue: song => song.rating ?? null,
                align: 'center',
                width: 75,
                sortable: true,
            },
            {
                name: 'devices',
                displayName: t("songs:schema.columns.devices"),
                render: row => <SongDevicesCell song={row} allDevices={allDevices} />,
                align: 'center',
                width: 90,
            },
            {
                name: 'createdAt',
                displayName: t("songs:schema.columns.createdAt"),
                render: row => row.createdAt,
                sortable: true,
                hidden: true,
                getValue: song => song.createdAt,
            },
            {
                name: 'addedAt',
                displayName: t("songs:schema.columns.addedAt"),
                render: row => row.addedAt ?? '',
                sortable: true,
                hidden: true,
                getValue: song => song.addedAt ?? '',
            }
        ],

        actions: (elems) => {
            const allAreFavorites = elems.every(s => s.isFavorite);
            const sharedSongs = elems.filter(s => s.isShared);

            return [
                ...(sharedSongs.length > 0 ? [{
                    name: "import-shared",
                    renderIcon: () => <IconDownload/>,
                    renderLabel: () => sharedSongs.length === 1 ? t("songs:schema.importSingle") : t("songs:schema.importPlural", {count: sharedSongs.length}),
                    onClick: (songs: ListSongItem[]) => {
                        const shared = songs.filter(s => s.isShared);
                        for (const song of shared) {
                            importSharedSong.mutate({songId: song.id});
                        }
                    },
                }] : []),
                {group: t("songs:schema.manageGroup")},
                {
                    name: "favorite",
                    renderIcon: () => allAreFavorites ? <IconHeartFilled/> : <IconHeart/>,
                    renderLabel: () => allAreFavorites ? t("songs:schema.unfavorite") : t("songs:schema.favorite"),
                    onClick: (songs: ListSongItem[]) => {
                        toggleFavorites.mutate({data: {ids: songs.map(s => s.id)}});
                    },
                },
                {
                    name: "manage-playlists",
                    renderIcon: () => <IconPlaylistAdd/>,
                    renderLabel: () => t("songs:schema.managePlaylists"),
                    onClick: (songs: ListSongItem[]) => {
                        openManagePlaylists(songs.map(s => s.id));
                    },
                },
                {
                    name: "manage-devices",
                    renderIcon: () => <IconDevicesCog/>,
                    renderLabel: () => t("songs:schema.manageDevices"),
                    onClick: (songs: ListSongItem[]) => {
                        openManageDevices(songs.map(s => s.id));
                    },
                },
                {
                    name: 'download',
                    renderIcon: () => <IconDownload/>,
                    renderLabel: () => t("songs:schema.download"),
                    onClick: (songs: ListSongItem[]) => {
                        for (const song of songs) {
                            saveAs(getDownloadSongUrl(song.id));
                        }
                    }
                },
                {
                    name: "edit",
                    renderIcon: () => <IconEdit/>,
                    renderLabel: () => elems.length === 1 ? t("songs:schema.editSingle") : t("songs:schema.editPlural", {count: elems.length}),
                    onClick: (songs: ListSongItem[]) => {
                        modals.openContextModal({
                            modal: 'song-editor',
                            title: t("songs:schema.editTitle"),
                            size: SONG_EDITOR_MODAL_SIZE,
                            innerProps: { songIds: songs.map(s => s.id) },
                        });
                    },
                },
                ...(elems.length >= 2 && sharedSongs.length === 0 ? [{
                    name: "merge",
                    renderIcon: () => <IconArrowMerge/>,
                    renderLabel: () => t("songs:schema.merge", {count: elems.length}),
                    onClick: (songs: ListSongItem[]) => {
                        modals.openContextModal({
                            modal: 'song-merge',
                            title: t("songs:merge.title"),
                            size: 'lg',
                            innerProps: { songIds: songs.map(s => s.id) },
                        });
                    },
                }] : []),
                {
                    name: "delete",
                    renderIcon: () => <IconTrash/>,
                    renderLabel: () => elems.length === 1 ? t("songs:schema.deleteTitle") : t("songs:schema.deleteTitlePlural", {count: elems.length}),
                    onClick: handleDelete,
                },
                {group: t("songs:schema.queueGroup")},
                {
                    name: "play",
                    renderIcon: () => <IconPlayerPlayFilled/>,
                    renderLabel: () => t("songs:schema.play"),
                    onClick: (songs: ListSongItem[]) => playInNewQueue(songs, queueContext),
                },
                {
                    name: "play-next",
                    renderIcon: () => <IconArrowRightDashed/>,
                    renderLabel: () => t("songs:schema.playNext"),
                    onClick: (songs: ListSongItem[]) => playNext(songs),
                },
                {
                    name: "play-last",
                    renderIcon: () => <IconArrowForward/>,
                    renderLabel: () => t("songs:schema.playLast"),
                    onClick: (songs: ListSongItem[]) => playLast(songs),
                },
                ...(nowPlaying ? [
                    {
                        name: "stop-after-playback",
                        renderIcon: () => {
                            const allHaveFlag = elems.every(s => isPlaylistSong(s) && s.stopAfterPlayback);
                            return allHaveFlag
                                ? <IconPlayerStop color="var(--mantine-color-red-5)"/>
                                : <IconPlayerStop style={{opacity: 0.4}}/>;
                        },
                        renderLabel: () => t("songs:schema.stopAfterThisSong"),
                        onClick: (songs: ListSongItem[]) => {
                            if (!effectiveQueueId) return;
                            const allHaveFlag = songs.every(s => isPlaylistSong(s) && s.stopAfterPlayback);
                            const newValue = !allHaveFlag;
                            const songIds = songs.map(s => s.id);
                            toggleStopAfterPlayback(songIds, newValue, effectiveQueueId);
                        },
                    },
                    {
                        name: "skip-next-playback",
                        renderIcon: () => {
                            const allHaveFlag = elems.every(s => isPlaylistSong(s) && s.skipNextPlayback);
                            return allHaveFlag
                                ? <IconPlayerSkipForward color="var(--mantine-color-yellow-5)"/>
                                : <IconPlayerSkipForward style={{opacity: 0.4}}/>;
                        },
                        renderLabel: () => t("songs:schema.skipThisSong"),
                        onClick: (songs: ListSongItem[]) => {
                            if (!effectiveQueueId) return;
                            const allHaveFlag = songs.every(s => isPlaylistSong(s) && s.skipNextPlayback);
                            const newValue = !allHaveFlag;
                            const songIds = songs.map(s => s.id);
                            toggleSkipNextPlayback(songIds, newValue, effectiveQueueId);
                        },
                    },
                    {
                        name: "shuffle",
                        renderIcon: () => <IconArrowsShuffle/>,
                        renderLabel: () => t("songs:schema.shuffle"),
                        onClick: (songs: ListSongItem[]) => {
                            const songIds = new Set(songs.map(s => s.id));
                            const indices = queue
                                .map((s, i) => songIds.has(s.id) ? i : -1)
                                .filter((i): i is number => i >= 0);
                            shuffleByIndices(indices);
                        },
                    },
                    {
                        name: "remove-from-queue",
                        renderIcon: () => <IconX/>,
                        renderLabel: () => t("songs:schema.removeFromQueue"),
                        onClick: (songs: ListSongItem[]) => {
                            const songIds = songs.map(s => s.id);
                            removeBySongIds(songIds, queueCurrentSongId);
                        },
                    }
                ] : [])
            ];
        },

        estimateListRowHeight: () => 84,
        renderListArtwork: (row, size, allItems) => <Artwork
            id={row.cover}
            size={size}
            placeholderIcon={<IconMusic/>}
            onClick={ev => playHandler([row], ev, queueContext, allItems)}
        />,
        renderListTitle: (row, lineClamp) => {
            const stopAfterPlayback = 'stopAfterPlayback' in row ? (row as GetPlaylistSongItem).stopAfterPlayback : false;
            const skipNextPlayback = 'skipNextPlayback' in row ? (row as GetPlaylistSongItem).skipNextPlayback : false;
            return <SongTitle title={row.title} songId={row.id} isExplicit={row.isExplicit}
                              lineClamp={lineClamp} stopAfterPlayback={stopAfterPlayback} skipNextPlayback={skipNextPlayback}/>;
        },
        renderListSubTitle: (row) => <SongSubTitle c="gray" {...row} />,
    }) as CollectionSchema<ListSongItem>, [playInNewQueue, playNext, playLast, removeBySongIds, shuffleByIndices, toggleStopAfterPlayback, toggleSkipNextPlayback, queue, nowPlaying, visibleQueue?.currentSongId, isViewingActiveQueue, isPlaying, playHandler, openManagePlaylists, openManageDevices, importSharedSong, toggleFavorites, handleDelete, queueCurrentSongId, filterMetadata, fetchFilterValues, allDevices, setSongRating, queueContext, effectiveVisibleQueueCurrentSongId, effectiveQueueId, positionDigits, defaultSortByCreatedAt, t]);
}
