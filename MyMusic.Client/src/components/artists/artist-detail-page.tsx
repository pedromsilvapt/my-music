import {ActionIcon, Box, Button, Flex, Group, SegmentedControl, Stack, Text} from "@mantine/core";
import {useDisclosure} from "@mantine/hooks";
import {IconArrowBack, IconEdit, IconPlus, IconTrash, IconUser} from "@tabler/icons-react";
import {Link, useNavigate, useParams, useSearch} from "@tanstack/react-router";
import {useGetArtist} from "../../client/artists.ts";
import {useQueryData} from "../../hooks/use-query-data.ts";
import type {ListAlbumItem, ListSongItem} from "../../model";
import {ArtistSongFilter} from "../../model";
import CreateAlbumModal from "../albums/create-album-modal.tsx";
import {useAlbumsSchema} from "../albums/useAlbumsSchema.tsx";
import Artwork from "../common/artwork.tsx";
import Collection from "../common/collection/collection.tsx";
import {useSongsSchema} from "../songs/useSongsSchema.tsx";
import {useMemo} from "react";
import {useTranslation} from "react-i18next";
import {useConfirmDeleteArtists} from "./use-confirm-delete-artists.tsx";
import {useEditArtists} from "./use-edit-artists.ts";

export default function ArtistDetailPage() {
    const {t} = useTranslation(["artists", "albums", "common"]);
    const {artistId} = useParams({from: '/artists/$artistId'});
    const search = useSearch({from: '/artists/$artistId'});
    const navigate = useNavigate({from: '/artists/$artistId'});
    const searchParams = search as Record<string, unknown>;
    const songFilter = (searchParams.songFilter as string)?.toLowerCase() ?? 'all';

    const artistQuery = useGetArtist(Number(artistId), {
        songFilter: songFilter === 'own' ? ArtistSongFilter.Own : songFilter === 'other' ? ArtistSongFilter.Other : ArtistSongFilter.All
    });
    const artistResponse = useQueryData(artistQuery, t("artists:detail.fetchFailed"));
    const artist = artistResponse?.data.artist ?? null;

    const albumsSchema = useAlbumsSchema({readOnly: artist?.isShared ?? true});
    const confirmDeleteArtists = useConfirmDeleteArtists();
    const editArtists = useEditArtists();
    const [createAlbumOpened, {open: openCreateAlbum, close: closeCreateAlbum}] = useDisclosure(false);

    const queueContext = useMemo(() => ({
        type: 'artist' as const,
        artistName: artist?.name,
    }), [artist?.name]);

    const songsSchema = useSongsSchema(false, {queueContext, defaultSortByCreatedAt: true});

    if (!artist) {
        return <Box p="md" data-testid="artist-detail" data-loading="true">{t("artists:detail.loading")}</Box>;
    }

    const albums = artist.albums as unknown as ListAlbumItem[];
    const songs = artist.songs as unknown as ListSongItem[];

    return (
        <Stack gap="md" data-testid="artist-detail" data-loading={artistQuery.isFetching ? "true" : "false"}>
            <Link to="/artists">
                <Group gap="xs">
                    <IconArrowBack size={16}/>
                    <Text size="sm">{t("artists:detail.backToArtists")}</Text>
                </Group>
            </Link>

            <Flex gap="xl" align="flex-start">
                <Artwork
                    id={artist.photo}
                    size={200}
                    placeholderIcon={<IconUser size={80}/>}
                />
                <Stack gap="xs">
                    <Text size="xl" fw={700} data-testid="artist-name">{artist.name}</Text>
                    <Group gap="md">
                        <Text size="sm" c="dimmed" data-testid="artist-albums-count" data-count={artist.albumsCount}>{t("artists:detail.albumsCount", {count: artist.albumsCount})}</Text>
                        <Text size="sm" c="dimmed" data-testid="artist-songs-count" data-count={artist.songsCount}>{t("artists:detail.songsCount", {count: artist.songsCount})}</Text>
                    </Group>
                    {!artist.isShared && (
                        <Group gap="xs" mt="md">
                            <Button
                                leftSection={<IconEdit/>}
                                variant="default"
                                onClick={() => editArtists([artist])}
                                data-testid="artist-edit"
                            >
                                {t("common:actions.edit")}
                            </Button>
                            <Button
                                leftSection={<IconTrash/>}
                                variant="default"
                                color="red"
                                onClick={() => confirmDeleteArtists([artist], () => navigate({to: '/artists'}))}
                                data-testid="artist-delete"
                            >
                                {t("common:actions.delete")}
                            </Button>
                        </Group>
                    )}
                </Stack>
            </Flex>

            <Box>
                <Group justify="space-between" mb="sm">
                    <Text size="lg" fw={600}>{t("artists:detail.albums")}</Text>
                    {!artist.isShared && (
                        <ActionIcon
                            variant="default"
                            size="lg"
                            aria-label={t("albums:page.createAlbum")}
                            title={t("albums:page.createAlbum")}
                            onClick={openCreateAlbum}
                            data-testid="create-album"
                        >
                            <IconPlus/>
                        </ActionIcon>
                    )}
                </Group>
                <Collection
                    initialView="grid"
                    stateKey="artist-albums"
                    items={albums}
                    schema={albumsSchema}
                    autoHeight
                />
            </Box>

            <Box>
                <Group justify="space-between" mb="sm">
                    <Text size="lg" fw={600}>{t("artists:detail.songs")}</Text>
                    <SegmentedControl
                        size="xs"
                        value={songFilter}
                        onChange={(value) => {
                            navigate({search: {songFilter: value as 'all' | 'own' | 'other'}});
                        }}
                        data={[
                            {label: t("artists:detail.songFilter.all"), value: 'all'},
                            {label: t("artists:detail.songFilter.own"), value: 'own'},
                            {label: t("artists:detail.songFilter.other"), value: 'other'},
                        ]}
                    />
                </Group>
                <Collection
                    stateKey="artist-songs"
                    items={songs}
                    schema={songsSchema}
                    autoHeight
                />
            </Box>

            <CreateAlbumModal opened={createAlbumOpened} onClose={closeCreateAlbum} initialArtist={artist}/>
        </Stack>
    );
}
