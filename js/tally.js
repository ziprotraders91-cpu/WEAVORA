import { Constants } from './constants.js';
import { Utils } from './utils.js';
import { Auth } from './auth.js';
import { UI } from './ui.js';

/**
 * Tally Module - Keyboard-Driven Navigation System
 * Automatically yields control when a plugin module is active inside #workspaceView
 */
export const Tally = {
    currentIndex: -1,
    _bound: false,

    init() {
        if (this._bound) return;
        this._bound = true;

        document.addEventListener('keydown', (e) => {
            this.handleKeydown(e);
        });
    },

    getItems() {
        return Array.from(document.querySelectorAll('#tallyList .tally-item'));
    },

    handleKeydown(e) {
        if (!Auth.isLoggedIn()) return;

        // Ignore browser shortcuts like Ctrl+A, Ctrl+C, Alt+C, etc.
        if (e.ctrlKey || e.metaKey || e.altKey) return;

        // Yield keyboard control when any active plugin module is open inside #workspaceView
        const workspaceView = document.getElementById('workspaceView');
        const isWorkspaceOpen = workspaceView && !workspaceView.classList.contains('hidden');
        if (isWorkspaceOpen && UI.currentModule) {
            return;
        }

        const key = (e.key || '').toLowerCase();

        // Escape closes Help modal, exits placeholder view, or clears highlight
        if (e.key === 'Escape') {
            const modal = document.getElementById('helpModal');
            if (modal && !modal.classList.contains('hidden')) {
                e.preventDefault();
                UI.hideHelpModal();
                return;
            }

            if (Utils.isInputElement(e.target)) {
                e.target.blur();
            }

            if (isWorkspaceOpen) {
                e.preventDefault();
                this.clearHighlight();
                UI.showTab('dashboard');
                return;
            }

            this.clearHighlight();
            return;
        }

        // Do not hijack typing inside inputs, textareas, or selects
        if (Utils.isInputElement(e.target)) return;

        // Help modal shortcut [0]
        if (key === '0') {
            e.preventDefault();
            this.clearHighlight();
            UI.showHelpModal();
            return;
        }

        // Arrow navigation inside Tally menu (only when Dashboard is visible)
        const dashContent = document.getElementById('dashboardContent');
        const isDashboardVisible = dashContent && !dashContent.classList.contains('hidden');

        if (isDashboardVisible && (e.key === 'ArrowDown' || e.key === 'ArrowUp')) {
            e.preventDefault();
            if (e.key === 'ArrowDown') {
                this.moveNext();
            } else {
                this.movePrev();
            }
            return;
        }

        if (isDashboardVisible && e.key === 'Enter' && this.currentIndex >= 0) {
            const items = this.getItems();
            const activeItem = items[this.currentIndex];
            if (activeItem && document.activeElement === document.body) {
                e.preventDefault();
                this.activateItemElement(activeItem);
                return;
            }
        }

        // Direct Tally shortcut keys: 1-9, a, b
        const isShortcutKey = (key >= '1' && key <= '9') || key === 'a' || key === 'b';
        if (isShortcutKey) {
            const mod = Constants.TALLY_MODULES.find(m => m.key === key);
            if (mod) {
                e.preventDefault();
                this.highlightByKey(key);
                UI.openModule(mod.module, mod.label);
            }
        }
    },

    moveNext() {
        const items = this.getItems();
        if (items.length === 0) return;
        this.currentIndex = (this.currentIndex + 1) % items.length;
        this.applyHighlight(items[this.currentIndex]);
    },

    movePrev() {
        const items = this.getItems();
        if (items.length === 0) return;
        this.currentIndex = (this.currentIndex - 1 + items.length) % items.length;
        this.applyHighlight(items[this.currentIndex]);
    },

    highlightByKey(key) {
        const items = this.getItems();
        const index = items.findIndex(el => (el.dataset.tallyKey || '').toLowerCase() === key);
        if (index !== -1) {
            this.currentIndex = index;
            this.applyHighlight(items[index]);
        }
    },

    applyHighlight(targetEl) {
        this.clearHighlight(false);
        if (targetEl) {
            targetEl.classList.add('tally-highlight');
            targetEl.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
        }
    },

    clearHighlight(resetIndex = true) {
        const items = this.getItems();
        items.forEach(item => item.classList.remove('tally-highlight'));
        if (resetIndex) {
            this.currentIndex = -1;
        }
    },

    activateItemElement(el) {
        if (!el) return;
        const moduleName = el.dataset.module;
        const label = el.dataset.label || '';
        UI.openModule(moduleName, label);
    }
};
