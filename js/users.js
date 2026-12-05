import { Constants } from './constants.js';

/**
 * Users Module - User Account & Credential Management
 */
export const Users = {
    currentUser: null,

    setCurrent(user) {
        this.currentUser = user;
        try {
            localStorage.setItem(Constants.STORAGE_KEYS.CURRENT_USER_DATA, JSON.stringify(user));
        } catch (e) {
            console.error('Users setCurrent error:', e);
        }
    },

    getCurrent() {
        if (this.currentUser) {
            return this.currentUser;
        }
        try {
            const data = localStorage.getItem(Constants.STORAGE_KEYS.CURRENT_USER_DATA);
            return data ? JSON.parse(data) : null;
        } catch (e) {
            console.error('Users getCurrent error:', e);
            return null;
        }
    },

    clearCurrent() {
        this.currentUser = null;
        try {
            localStorage.removeItem(Constants.STORAGE_KEYS.CURRENT_USER_DATA);
        } catch (e) {
            console.error('Users clearCurrent error:', e);
        }
    },

    validateCredentials(username, password) {
        const cleanUser = (username || '').trim();
        const rawPass = password || '';

        if (!cleanUser) {
            return { valid: false, error: 'Please enter your email or username' };
        }
        if (!rawPass.trim()) {
            return { valid: false, error: 'Please enter your password' };
        }
        return { valid: true, username: cleanUser };
    },

    isValidCredentials(username, password) {
        return this.validateCredentials(username, password).valid;
    }
};
