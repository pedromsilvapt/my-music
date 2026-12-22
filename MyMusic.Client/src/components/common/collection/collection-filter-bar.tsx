import {ActionIcon, Button, Combobox, Group, Popover, Stack, Text, TextInput, Tooltip, useCombobox} from "@mantine/core";
import {useElementSize} from "@mantine/hooks";
import {IconCode, IconFilter, IconSearch, IconX} from "@tabler/icons-react";
import {forwardRef, useEffect, useId, useImperativeHandle, useLayoutEffect, useRef, useState} from "react";
import {useTranslation} from "react-i18next";
import {FilterCodeEditor} from "../../filters/filter-code-editor.tsx";
import type {FilterMetadataResponse} from "../../filters/use-filter-metadata.ts";

export interface CollectionFilterBarRef {
    focusAndSelect: () => void;
}

/** The word being completed: the part of it before the caret, and the range of text it takes */
export interface SearchCompletionTarget {
    prefix: string;
    start: number;
    end: number;
}

/** Names that can be auto-completed in the search input, with Ctrl+Space */
export interface SearchCompletion {
    options: { name: string, description?: string | null }[];
    /** Finds the word to complete at the caret, or `null` when nothing can be completed there */
    getTarget: (text: string, caret: number) => SearchCompletionTarget | null;
    /** Writes the chosen name, returning the new text and caret position */
    apply: (text: string, target: SearchCompletionTarget, name: string) => { value: string, caret: number };
}

export interface CollectionFilterBarProps {
    searchValue: string;
    onSearchChange: (value: string) => void;
    filterValue: string;
    onFilterChange: (value: string) => void;
    onApply?: (filterValue: string) => void;
    placeholder?: string;
    filterMode: 'client' | 'server' | 'none';
    filterMetadata?: FilterMetadataResponse;
    fetchFilterValues?: (field: string, searchTerm: string) => Promise<string[]>;
    /** Extra content shown inside the search input, before the clear button */
    searchRightSection?: React.ReactNode;
    searchCompletion?: SearchCompletion;
}

export const CollectionFilterBar = forwardRef<CollectionFilterBarRef, CollectionFilterBarProps>(
    function CollectionFilterBar({
                                      searchValue,
                                      onSearchChange,
                                      filterValue,
                                      onFilterChange,
                                      onApply,
                                      placeholder,
                                      filterMode,
                                      filterMetadata,
                                      fetchFilterValues,
                                      searchRightSection,
                                      searchCompletion,
                                  }, ref) {
        const {t} = useTranslation(["collection", "common"]);
        const searchInputRef = useRef<HTMLInputElement>(null);
        // The input reserves the measured width, so typed text never runs under the custom content
        const {ref: rightSectionRef, width: rightSectionWidth} = useElementSize<HTMLDivElement>();

        useImperativeHandle(ref, () => ({
            focusAndSelect: () => {
                const input = searchInputRef.current;
                if (input) {
                    input.focus();
                    input.select();
                }
            }
        }), []);

        const [showAdvanced, setShowAdvanced] = useState(false);
        // Ties the toggle to its popover, which is rendered in a portal, away from the filter bar
        const popoverId = useId();

        // Local state for immediate input (controlled by parent prop, synced on prop changes)
        const [localSearch, setLocalSearch] = useState(searchValue);

        // Sync local state when prop changes (e.g., from URL params or parent updates)
        useEffect(() => {
            setLocalSearch(searchValue);
        }, [searchValue]);

        // Debounce timer ref for search input
        const searchDebounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

        // Cleanup debounce timer on unmount
        useEffect(() => {
            return () => {
                if (searchDebounceRef.current) {
                    clearTimeout(searchDebounceRef.current);
                }
            };
        }, []);

        // Handle search input change with optional debounce for server mode
        const handleSearchChange = (value: string) => {
            setLocalSearch(value);

            // Clear existing timer
            if (searchDebounceRef.current) {
                clearTimeout(searchDebounceRef.current);
                searchDebounceRef.current = null;
            }

            if (filterMode === 'server') {
                // Debounce for server mode
                searchDebounceRef.current = setTimeout(() => {
                    onSearchChange(value);
                    searchDebounceRef.current = null;
                }, 300);
            } else {
                // Immediate for client mode
                onSearchChange(value);
            }
        };

        const [completionTarget, setCompletionTarget] = useState<SearchCompletionTarget | null>(null);
        const pendingCaretRef = useRef<number | null>(null);

        const completionOptions = completionTarget
            ? (searchCompletion?.options ?? []).filter(o => o.name.toLowerCase().startsWith(completionTarget.prefix.toLowerCase()))
            : [];
        const completionOpened = completionOptions.length > 0;

        const combobox = useCombobox({
            opened: completionOpened,
            onOpenedChange: opened => {
                if (!opened) setCompletionTarget(null);
            },
        });
        const {selectFirstOption} = combobox;

        // Preselect the best match whenever the list opens or is narrowed down
        const completionKey = completionOptions.map(o => o.name).join(' ');
        useEffect(() => {
            if (completionKey) selectFirstOption();
        }, [completionKey, selectFirstOption]);

        // The caret can only be placed once the input has the completed text
        useLayoutEffect(() => {
            if (pendingCaretRef.current !== null) {
                searchInputRef.current?.setSelectionRange(pendingCaretRef.current, pendingCaretRef.current);
                pendingCaretRef.current = null;
            }
        }, [localSearch]);

        const getCompletionTarget = (input: HTMLInputElement) => {
            const caret = input.selectionStart;
            const collapsed = caret !== null && caret === input.selectionEnd;
            return collapsed ? searchCompletion?.getTarget(input.value, caret) ?? null : null;
        };

        const handleCompletionSubmit = (name: string) => {
            if (!searchCompletion || !completionTarget) return;

            const {value, caret} = searchCompletion.apply(localSearch, completionTarget, name);

            // Not searched for yet, as the name means nothing until its value is typed
            if (searchDebounceRef.current) {
                clearTimeout(searchDebounceRef.current);
                searchDebounceRef.current = null;
            }
            pendingCaretRef.current = caret;
            setLocalSearch(value);
            setCompletionTarget(null);
            searchInputRef.current?.focus();
        };

        const handleSearchKeyDown = (event: React.KeyboardEvent<HTMLInputElement>) => {
            if (!searchCompletion || event.nativeEvent.isComposing) return;

            if (event.ctrlKey && event.code === 'Space') {
                event.preventDefault();
                setCompletionTarget(getCompletionTarget(event.currentTarget));
            } else if (completionOpened && event.key === 'Tab' && !event.shiftKey) {
                event.preventDefault();
                combobox.clickSelectedOption();
            } else if (completionOpened && ['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) {
                // The caret is leaving the word being completed
                setCompletionTarget(null);
            }
        };

        // Local state for filter DSL (apply on demand, not debounced)
        const [localFilter, setLocalFilter] = useState(filterValue);

        // Sync filter local state when prop changes
        useEffect(() => {
            setLocalFilter(filterValue);
        }, [filterValue]);

        const hasFilter = filterValue.trim().length > 0;

        const clearSearchButton = localSearch ? (
            <ActionIcon
                size="sm"
                variant="subtle"
                onClick={() => handleSearchChange("")}
            >
                <IconX size={12}/>
            </ActionIcon>
        ) : null;

        const handleClearFilter = () => {
            setLocalFilter("");
            onFilterChange("");
        };

        const handleApply = () => {
            if (localFilter !== filterValue) {
                onFilterChange(localFilter);
            }
            onApply?.(localFilter);
        };

        return (
            <Group gap="sm" align="center" justify="space-between" style={{flex: 1}}>
                <Combobox
                    store={combobox}
                    onOptionSubmit={handleCompletionSubmit}
                    position="bottom-start"
                    width="target"
                    keepMounted={false}
                    transitionProps={{duration: 0}}
                >
                    {/* Mantine's navigation would open the list with the arrow keys */}
                    <Combobox.Target
                        withKeyboardNavigation={completionOpened}
                        withAriaAttributes={!!searchCompletion}
                    >
                        <TextInput
                            ref={searchInputRef}
                            data-testid="collection-search"
                            placeholder={placeholder ?? t("collection:filterBar.searchPlaceholder")}
                            leftSection={<IconSearch size={16}/>}
                            value={localSearch}
                            onChange={(e) => {
                                handleSearchChange(e.target.value);
                                if (completionTarget) {
                                    // Moving on to another word, such as by typing a space, closes the list
                                    const target = getCompletionTarget(e.target);
                                    setCompletionTarget(target?.start === completionTarget.start ? target : null);
                                }
                            }}
                            onKeyDown={handleSearchKeyDown}
                            onBlur={() => setCompletionTarget(null)}
                            style={{flex: 1}}
                            rightSection={
                                searchRightSection ? (
                                    <Group ref={rightSectionRef} gap={4} wrap="nowrap" px={6}>
                                        {searchRightSection}
                                        {clearSearchButton}
                                    </Group>
                                ) : clearSearchButton
                            }
                            rightSectionWidth={searchRightSection && rightSectionWidth > 0 ? rightSectionWidth + 12 : undefined}
                            rightSectionPointerEvents={searchRightSection ? "all" : undefined}
                        />
                    </Combobox.Target>

                    <Combobox.Dropdown data-testid="collection-search-completion">
                        <Combobox.Options mah={320} style={{overflowY: 'auto'}}>
                            {completionOptions.map(option => (
                                <Combobox.Option key={option.name} value={option.name}>
                                    <Text size="sm" ff="monospace">{option.name}:</Text>
                                    {option.description && (
                                        <Text size="xs" opacity={0.75}>{option.description}</Text>
                                    )}
                                </Combobox.Option>
                            ))}
                        </Combobox.Options>
                    </Combobox.Dropdown>
                </Combobox>

                {filterMode !== 'none' && (
                    <Group gap="xs">
                        <Popover
                            opened={showAdvanced}
                            onChange={setShowAdvanced}
                            position="bottom-end"
                            width={400}
                            shadow="md"
                        >
                            <Popover.Target>
                                <Tooltip label={showAdvanced ? t("collection:filterBar.hideAdvanced") : t("collection:filterBar.showAdvanced")}>
                                    <Button
                                        data-testid="collection-filter-toggle"
                                        data-popover-id={popoverId}
                                        data-filter={filterValue}
                                        aria-expanded={showAdvanced}
                                        variant={hasFilter ? "light" : "subtle"}
                                        leftSection={hasFilter ? <IconFilter size={16}/> : <IconCode size={16}/>}
                                        onClick={() => setShowAdvanced(!showAdvanced)}
                                        color={hasFilter ? "blue" : "gray"}
                                        size="sm"
                                    >
                                        {t("collection:filterBar.filters")}
                                    </Button>
                                </Tooltip>
                            </Popover.Target>

                            <Popover.Dropdown data-testid="collection-filter-popover" data-popover-id={popoverId}>
                                <Stack gap="xs">
                                    <Group justify="space-between" align="center">
                                        <Text size="sm" fw={500} c="dimmed">
                                            {t("collection:filterBar.filterDsl")}
                                        </Text>
                                        <Text size="xs" c="dimmed">
                                            {t("collection:filterBar.pressCtrlEnter")}
                                        </Text>
                                    </Group>

                                    <FilterCodeEditor
                                        value={localFilter}
                                        onChange={setLocalFilter}
                                        onApply={handleApply}
                                        height={100}
                                        metadata={filterMetadata}
                                        fetchFilterValues={fetchFilterValues}
                                        scopes={filterMode === 'server'}
                                    />

                                    <Text size="xs" c="dimmed">
                                        {t("collection:filterBar.examples")}: <code>year &gt;= 2020</code>, <code>name contains "love"</code>
                                    </Text>

                                    <Group justify="space-between" align="center">
                                        <Button
                                            size="xs"
                                            variant="subtle"
                                            onClick={handleClearFilter}
                                            disabled={!hasFilter}
                                        >
                                            {t("collection:filterBar.clear")}
                                        </Button>
                                        <Button
                                            data-testid="collection-filter-apply"
                                            size="xs"
                                            onClick={handleApply}
                                            disabled={localFilter === filterValue}
                                        >
                                            {t("common:actions.apply")}
                                        </Button>
                                    </Group>
                                </Stack>
                            </Popover.Dropdown>
                        </Popover>
                    </Group>
                )}
            </Group>
        );
    });
