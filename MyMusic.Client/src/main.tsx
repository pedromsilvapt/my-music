import {MantineProvider} from '@mantine/core';
import {ModalsProvider} from '@mantine/modals';
import {Notifications} from '@mantine/notifications';
import {QueryClient, QueryClientProvider} from "@tanstack/react-query";
import {createRouter, RouterProvider} from "@tanstack/react-router";
import './index.css'
import './locales'
import {StrictMode} from 'react'
import {createRoot} from 'react-dom/client'
import {CollectionStoreProvider} from "./contexts/collection-context.tsx";
import ManageDevicesProvider from "./contexts/manage-devices-context.tsx";
import ManagePlaylistsProvider from "./contexts/manage-playlists-context.tsx";
import ManageSharingProvider from "./contexts/manage-sharing-context.tsx";
import {PlayerProvider} from "./contexts/player-context.tsx";
import {ArtworkLightboxProvider} from "./contexts/artwork-lightbox-context.tsx";
import VolumeInitializer from "./components/volume-initializer.tsx";
import QueueInitializer from "./components/queue-initializer.tsx";
import AlbumEditorModal from "./components/albums/album-editor-modal.tsx";
import AlbumMergeModal from "./components/albums/album-merge-modal.tsx";
import DeviceEditorModal from "./components/devices/device-editor-modal.tsx";
import ArtistEditorModal from "./components/artists/artist-editor-modal.tsx";
import ArtistMergeModal from "./components/artists/artist-merge-modal.tsx";
import SongEditorContextModal from "./components/songs/song-editor-context-modal.tsx";
import SongMergeModal from "./components/songs/song-merge-modal.tsx";
import SongVersionModal from "./components/songs/song-version-modal.tsx";
import RenameQueueModal from "./components/queue/rename-queue-modal.tsx";
import DeleteQueueModal from "./components/queue/delete-queue-modal.tsx";
import {ContextMenuStoreProvider} from "./stores/context-menu-store.tsx";
import {QueueManagerProvider} from "./stores/queue-manager-store.tsx";

// Import the generated route tree
import {routeTree} from './routeTree.gen'
import {parseSearch, stringifySearch} from './router-search.ts'

// Create a new router instance
const router = createRouter({routeTree, parseSearch, stringifySearch})

// Register the router instance for type safety
declare module '@tanstack/react-router' {
    interface Register {
        router: typeof router
    }
}

const queryClient = new QueryClient();

// if (process.env.NODE_ENV === 'development') {
//     require('./mock');
// }

createRoot(document.getElementById('root')!).render(
    <StrictMode>
        <QueryClientProvider client={queryClient}>
            <MantineProvider defaultColorScheme="auto">
                <Notifications position="top-right"/>
                <ArtworkLightboxProvider>
                    <ContextMenuStoreProvider>
                        <ModalsProvider
                            modals={{
                                'song-editor': SongEditorContextModal,
                                'song-version': SongVersionModal,
                                'song-merge': SongMergeModal,
                                'rename-queue': RenameQueueModal,
                                'delete-queue': DeleteQueueModal,
                                'album-editor': AlbumEditorModal,
                                'artist-editor': ArtistEditorModal,
                                'album-merge': AlbumMergeModal,
                                'artist-merge': ArtistMergeModal,
                                'device-editor': DeviceEditorModal,
                            }}>
                            <PlayerProvider>
                                <QueueManagerProvider>
                                    <VolumeInitializer/>
                                    <QueueInitializer/>
                                    <ManagePlaylistsProvider>
                                        <ManageDevicesProvider>
                                            <ManageSharingProvider>
                                                <CollectionStoreProvider>
                                                    <RouterProvider router={router}/>
                                                </CollectionStoreProvider>
                                            </ManageSharingProvider>
                                        </ManageDevicesProvider>
                                    </ManagePlaylistsProvider>
                                </QueueManagerProvider>
                            </PlayerProvider>
                        </ModalsProvider>
                    </ContextMenuStoreProvider>
                </ArtworkLightboxProvider>
            </MantineProvider>
        </QueryClientProvider>
    </StrictMode>,
)
