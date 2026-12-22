import {ActionIcon, Group, Menu, ScrollArea, Stack, Text} from "@mantine/core";
import {IconPlaylist} from "@tabler/icons-react";
import {useTranslation} from "react-i18next";
import {useGetSourceLists} from "../../client/sources.ts";
import type {ListSourceItem, SourceList} from "../../model";
import SongArtwork from "../common/fields/song-artwork.tsx";

export interface SourcesListsMenuProps {
    source: ListSourceItem | null | undefined;
    onSelect: (list: SourceList) => void;
}

/**
 * The ready-made song lists the source offers, such as liked songs or playlists. Selecting one searches for its query.
 * Hidden when the source has none.
 */
export default function SourcesListsMenu({source, onSelect}: SourcesListsMenuProps) {
    const {t} = useTranslation("sources");

    const listsQuery = useGetSourceLists(source?.id ?? 0, {
        query: {enabled: !!source, staleTime: 5 * 60 * 1000},
    });

    const lists = listsQuery.data?.status === 200 ? listsQuery.data.data : [];

    if (lists.length === 0) {
        return null;
    }

    return (
        <Menu position="bottom-end" shadow="md" width={320}>
            <Menu.Target>
                <ActionIcon variant="subtle" size="lg" title={t("toolbar.lists")}>
                    <IconPlaylist size={18}/>
                </ActionIcon>
            </Menu.Target>
            <Menu.Dropdown>
                <Menu.Label>{t("toolbar.lists")}</Menu.Label>
                <ScrollArea.Autosize mah={480}>
                    {lists.map(list => (
                        <Menu.Item key={list.query} onClick={() => onSelect(list)}>
                            <Group gap="sm" wrap="nowrap">
                                <SongArtwork url={list.cover?.smallest}/>
                                <Stack gap={0} style={{minWidth: 0}}>
                                    <Text size="sm" truncate>{list.name}</Text>
                                    {list.description && (
                                        <Text size="xs" c="dimmed" truncate>{list.description}</Text>
                                    )}
                                </Stack>
                            </Group>
                        </Menu.Item>
                    ))}
                </ScrollArea.Autosize>
            </Menu.Dropdown>
        </Menu>
    );
}
