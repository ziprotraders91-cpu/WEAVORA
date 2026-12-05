import { Session } from './session.js';
import { Users } from './users.js';
import { Toast } from './toast.js';

/**
 * Auth Module - Authentication & Session Flow
 */
export const Auth = {
    isLoggedIn() {
        return Session.isLoggedIn();
    },

    login(username, password, remember = false) {
        const validation = Users.validateCredentials(username, password);
        if (!validation.valid) {
            Toast.error(validation.error);
            return { success: false, error: validation.error };
        }

        const created = Session.create(validation.username, remember);
        if (!created) {
            Toast.error('Unable to start session. Please check browser storage.');
            return { success: false, error: 'Storage error' };
        }

        Users.setCurrent({
            username: validation.username,
            loginTime: new Date().toISOString()
        });

        Toast.success(`Welcome back, ${validation.username}`);
        return { success: true, username: validation.username };
    },

    logout() {
        Session.destroy();
        Users.clearCurrent();
        this.showLoginView();
        Toast.info('Logged out successfully');
    },

    showLoginView() {
        const loginPage = document.getElementById('loginPage');
        const dashboardPage = document.getElementById('dashboardPage');

        if (loginPage) loginPage.classList.remove('hidden');
        if (dashboardPage) dashboardPage.classList.add('hidden');
    },

    showWorkspaceView() {
        const loginPage = document.getElementById('loginPage');
        const dashboardPage = document.getElementById('dashboardPage');
        const userDisplay = document.getElementById('userDisplayName');

        if (loginPage) loginPage.classList.add('hidden');
        if (dashboardPage) dashboardPage.classList.remove('hidden');
        if (userDisplay) userDisplay.textContent = Session.getUsername();
    },

    checkSession(onAuthenticated) {
        if (this.isLoggedIn()) {
            this.showWorkspaceView();
            if (typeof onAuthenticated === 'function') {
                onAuthenticated();
            }
            return true;
        }

        this.showLoginView();
        return false;
    },

    getRememberedUsername() {
        return Session.getRememberedUsername();
    }
};
