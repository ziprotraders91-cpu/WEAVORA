import { Constants } from './constants.js';
import { Utils } from './utils.js';
import { Auth } from './auth.js';
import { UI } from './ui.js';

/**
 * Tally Module - Keyboard-Driven Navigation System
 * Handles S, 1-9, A-B, 0 (Help), ArrowUp/ArrowDown, Enter, Escape, and Backspace Go-Back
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

    _goBackFromGlobal() {
        const modal = document.getElementById('helpModal');
        if (modal && !modal.classList.contains('hidden')) {
            UI.hideHelpModal();
            return true;
        }

        const workspaceView = document.getElementById('workspaceView');
        const isWorkspaceOpen = workspaceView && !workspaceView.classList.contains('hidden');
        if (isWorkspaceOpen) {
            this.clearHighlight();
            UI.showTab('dashboard');
            return true;
        }

        const stockContent = document.getElementById('stockContent');
        const isStockOpen = stockContent && !stockContent.classList.contains('hidden');
        if (isStockOpen) {
            this.clearHighlight();
            UI.showTab('dashboard');
            return true;
        }

        return false;
    },

    handleKeydown(e) {
        if (!Auth.isLoggedIn()) return;

        // Ignore browser shortcuts like Ctrl+A, Ctrl+C, Alt+C, etc.
        if (e.ctrlKey || e.metaKey || e.altKey) return;

        // Yield keyboard control when an active plugin module is open inside #workspaceView
        const workspaceView = document.getElementById('workspaceView');
        const isWorkspaceOpen = workspaceView && !workspaceView.classList.contains('hidden');
        if (isWorkspaceOpen && UI.currentModule) {
            if (e.key === 'Escape') {
                const helpModal = document.getElementById('helpModal');
                if (helpModal && !helpModal.classList.contains('hidden')) {
                    e.preventDefault();
                    e.stopImmediatePropagation();
                    UI.hideHelpModal();
                }
            }
            return;
        }

        const key = (e.key || '').toLowerCase();

        // Escape: Close modal, blur input, or Go Back to Gateway
        if (e.key === 'Escape') {
            e.preventDefault();
            if (Utils.isInputElement(e.target)) {
                e.target.blur();
            }
            if (!this._goBackFromGlobal()) {
                this.clearHighlight();
            }
            return;
        }

        // Backspace: Prevent browser history back; Go Back when not typing in an editable input
        if (e.key === 'Backspace') {
            if (Utils.isEditableInput(e.target)) {
                return;
            }
            e.preventDefault();
            if (!this._goBackFromGlobal()) {
                this.clearHighlight();
            }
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

        // Arrow navigation inside Gateway menu (only when Gateway is visible)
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
            if (activeItem && !activeItem.contains(document.activeElement)) {
                e.preventDefault();
                this.activateItemElement(activeItem);
                return;
            }
        }

        // Direct Gateway shortcut keys: S, 1-9, A, B
        const isShortcutKey =
            key === 's' ||
            (key >= '1' && key <= '9') ||
            key === 'a' ||
            key === 'b';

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
            targetEl.focus({ preventScroll: true });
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
