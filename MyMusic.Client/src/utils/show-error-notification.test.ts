import {notifications, notificationsStore} from '@mantine/notifications';
import {beforeEach, describe, expect, it} from 'vitest';
import {showErrorNotification} from './show-error-notification';

const shown = () => notificationsStore.getState().notifications;

describe('showErrorNotification', () => {
    beforeEach(() => notifications.clean());

    it('updates the existing toast when the same failure repeats', () => {
        showErrorNotification('Error', 'Failed to search songs');
        showErrorNotification('Error again', 'Failed to search songs');

        expect(shown()).toHaveLength(1);
        expect(shown()[0]).toMatchObject({title: 'Error again', message: 'Failed to search songs', color: 'red'});
    });

    it('shows one toast for each different failure', () => {
        showErrorNotification('Error', 'Failed to search songs');
        showErrorNotification('Error', 'Failed to fetch purchases');

        expect(shown().map(n => n.message)).toEqual(['Failed to search songs', 'Failed to fetch purchases']);
    });

    it('shows the toast again after it was closed', () => {
        showErrorNotification('Error', 'Failed to search songs');
        notifications.hide(shown()[0].id!);
        expect(shown()).toHaveLength(0);

        showErrorNotification('Error', 'Failed to search songs');
        expect(shown()).toHaveLength(1);
    });
});
