import { Constants } from './constants.js';

/**
 * Toast Module - Notification System
 * Displays non-blocking status notifications
 */
export const Toast = {
    container: null,

    init() {
        if (!this.container) {
            this.container = document.createElement('div');
            this.container.id = 'toast-container';
            this.container.style.cssText =
                'position:fixed;top:20px;right:20px;z-index:9999;display:flex;flex-direction:column;gap:8px;';
            document.body.appendChild(this.container);
        }
    },

    show(message, type = 'info', duration = 3000) {
        try {
            this.init();

            const toast = document.createElement('div');
            toast.setAttribute('role', 'alert');
            toast.setAttribute('aria-live', 'polite');

            const colors = {
                success: Constants.COLORS.SUCCESS,
                error: Constants.COLORS.DANGER,
                warning: Constants.COLORS.WARNING,
                info: Constants.COLORS.WINE
            };

            toast.style.cssText = `
                background: ${colors[type] || colors.info};
                color: #ffffff;
                padding: 12px 18px;
                border-radius: 8px;
                font-size: 13.5px;
                font-weight: 500;
                box-shadow: 0 6px 18px rgba(0, 0, 0, 0.18);
                animation: toastIn 0.25s ease-out;
                max-width: 380px;
                cursor: pointer;
            `;
            toast.textContent = message;

            toast.addEventListener('click', () => {
                toast.remove();
            });

            this.container.appendChild(toast);

            setTimeout(() => {
                if (toast.parentNode) {
                    toast.style.animation = 'toastOut 0.25s ease-in forwards';
                    setTimeout(() => {
                        if (toast.parentNode) {
                            toast.remove();
                        }
                    }, 250);
                }
            }, duration);

            return true;
        } catch (e) {
            console.error('Toast error:', e);
            return false;
        }
    },

    success(message, duration) {
        return this.show(message, 'success', duration);
    },

    error(message, duration) {
        return this.show(message, 'error', duration);
    },

    warning(message, duration) {
        return this.show(message, 'warning', duration);
    },

    info(message, duration) {
        return this.show(message, 'info', duration);
    }
};
