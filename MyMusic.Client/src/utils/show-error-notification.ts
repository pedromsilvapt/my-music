import {notifications} from "@mantine/notifications";

/**
 * Shows an error toast, or updates the one already on screen for the same message, so that a failure happening
 * repeatedly does not pile up toasts.
 */
export function showErrorNotification(title: string, message: string) {
    const notification = {id: `error:${message}`, title, message, color: "red"};

    // Updating is a no-op when the toast does not exist, and showing is a no-op when it does
    notifications.update(notification);
    notifications.show(notification);
}
