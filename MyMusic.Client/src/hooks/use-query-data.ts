import {type UseQueryResult} from "@tanstack/react-query";
import {useEffect} from "react";
import {showErrorNotification} from "../utils/show-error-notification.ts";

export function useQueryData<TData>(
    query: UseQueryResult<TData, unknown>,
    errorMessage: string
): TData | null {
    const {data, error, isError, isPlaceholderData, dataUpdatedAt, errorUpdatedAt} = query;

    // The generated API clients do not throw on HTTP errors, they return them as data
    const hasApiError = !!data && typeof data === 'object' && 'status' in data && (data as {
        status: number
    }).status >= 400;
    const hasFailed = isError || hasApiError;

    // Placeholder data belongs to a previous query, whose failure was already reported
    const failure = hasFailed && !isPlaceholderData ? (error ?? data) : null;

    // The timestamps make each failed fetch be reported once, instead of on every render
    useEffect(() => {
        if (failure == null) return;

        console.error(errorMessage, failure);
        showErrorNotification("Error", errorMessage);
    }, [failure, errorMessage, dataUpdatedAt, errorUpdatedAt]);

    if (hasFailed) {
        return null;
    }

    return data ?? null;
}
