/**
 * Core Utils Module
 * Shared helper functions across the application
 */
export const Utils = {
    escapeHtml(text) {
        if (text === null || text === undefined) return '';
        return String(text).replace(/[&<>'"]/g, (tag) => {
            const chars = {
                '&': '&amp;',
                '<': '&lt;',
                '>': '&gt;',
                "'": '&#39;',
                '"': '&quot;'
            };
            return chars[tag] || tag;
        });
    },

    formatDate(dateString) {
        if (!dateString) return '';
        try {
            const date = new Date(dateString);
            if (isNaN(date.getTime())) return String(dateString);
            return date.toLocaleDateString('en-IN', {
                day: '2-digit',
                month: 'short',
                year: 'numeric'
            });
        } catch (e) {
            return String(dateString);
        }
    },

    getTodayISO() {
        const now = new Date();
        const year = now.getFullYear();
        const month = String(now.getMonth() + 1).padStart(2, '0');
        const day = String(now.getDate()).padStart(2, '0');
        return `${year}-${month}-${day}`;
    },

    deepCopy(obj) {
        try {
            return JSON.parse(JSON.stringify(obj));
        } catch (e) {
            return null;
        }
    },

    debounce(func, wait = 200) {
        let timeout;
        return function executedFunction(...args) {
            const later = () => {
                clearTimeout(timeout);
                func(...args);
            };
            clearTimeout(timeout);
            timeout = setTimeout(later, wait);
        };
    },

    isInputElement(target) {
        if (!target) return false;
        const tag = target.tagName ? target.tagName.toUpperCase() : '';
        return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || Boolean(target.isContentEditable);
    },

    isEditableInput(target) {
        if (!target) return false;
        if (target.isContentEditable) return true;
        const tag = target.tagName ? target.tagName.toUpperCase() : '';
        if (tag === 'TEXTAREA') {
            return !target.readOnly && !target.disabled;
        }
        if (tag === 'INPUT') {
            if (target.readOnly || target.disabled) return false;
            const nonTextTypes = ['button', 'submit', 'reset', 'checkbox', 'radio', 'file', 'image'];
            const type = (target.type || 'text').toLowerCase();
            return !nonTextTypes.includes(type);
        }
        return false;
    }
};
