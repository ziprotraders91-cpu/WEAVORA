import { Constants } from './constants.js';

/**
 * Session Module - User Session Management
 * Manages active login session and Remember Me preference
 */
export const Session = {
    isLoggedIn() {
        try {
            return localStorage.getItem(Constants.STORAGE_KEYS.IS_LOGGED_IN) === 'true';
        } catch (e) {
            console.error('Session check error:', e);
            return false;
        }
    },

    create(username, remember = false) {
        try {
            const cleanName = (username || 'Admin').trim();
            localStorage.setItem(Constants.STORAGE_KEYS.IS_LOGGED_IN, 'true');
            localStorage.setItem(Constants.STORAGE_KEYS.LAST_USER, cleanName);
            localStorage.setItem(Constants.STORAGE_KEYS.LOGIN_TIME, new Date().toISOString());

            if (remember) {
                localStorage.setItem(Constants.STORAGE_KEYS.REMEMBER_USER, 'true');
                localStorage.setItem(Constants.STORAGE_KEYS.LAST_USERNAME, cleanName);
            } else {
                localStorage.removeItem(Constants.STORAGE_KEYS.REMEMBER_USER);
                localStorage.removeItem(Constants.STORAGE_KEYS.LAST_USERNAME);
            }
            return true;
        } catch (e) {
            console.error('Session create error:', e);
            return false;
        }
    },

    destroy() {
        try {
            localStorage.removeItem(Constants.STORAGE_KEYS.IS_LOGGED_IN);
            localStorage.removeItem(Constants.STORAGE_KEYS.LAST_USER);
            localStorage.removeItem(Constants.STORAGE_KEYS.LOGIN_TIME);
            return true;
        } catch (e) {
            console.error('Session destroy error:', e);
            return false;
        }
    },

    getUsername() {
        try {
            return localStorage.getItem(Constants.STORAGE_KEYS.LAST_USER) || 'Admin';
        } catch (e) {
            return 'Admin';
        }
    },

    getRememberedUsername() {
        try {
            const shouldRemember = localStorage.getItem(Constants.STORAGE_KEYS.REMEMBER_USER) === 'true';
            if (!shouldRemember) return '';
            return localStorage.getItem(Constants.STORAGE_KEYS.LAST_USERNAME) || '';
        } catch (e) {
            return '';
        }
    },

    getLoginTime() {
        try {
            const time = localStorage.getItem(Constants.STORAGE_KEYS.LOGIN_TIME);
            return time ? new Date(time).toLocaleString('en-IN') : null;
        } catch (e) {
            return null;
        }
    }
};
