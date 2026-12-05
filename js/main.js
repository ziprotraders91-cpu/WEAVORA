import { ErrorHandler } from './errorHandler.js';
import { Utils } from './utils.js';
import { DB } from './db.js';
import { Auth } from './auth.js';
import { Batch } from './batch.js';
import { Direct } from './direct.js';
import { Search } from './search.js';
import { Dashboard } from './dashboard.js';
import { UI } from './ui.js';
import { Tally } from './tally.js';

/**
 * Main Application Entry Point
 * Initializes error handler, central DB, binds core workspace events, and starts Tally navigation
 */
function setDefaultDates() {
    const today = Utils.getTodayISO();
    const batchDate = document.getElementById('batchDate');
    const dirDate = document.getElementById('dirDate');

    if (batchDate && !batchDate.value) batchDate.value = today;
    if (dirDate && !dirDate.value) dirDate.value = today;
}

function bindLoginEvents() {
    const loginForm = document.getElementById('loginForm');
    const usernameInput = document.getElementById('username');
    const passwordInput = document.getElementById('password');
    const rememberCheckbox = document.getElementById('remember');
    const togglePasswordBtn = document.getElementById('togglePassword');
    const forgotLink = document.getElementById('forgotLink');
    const noticeEl = document.getElementById('notice');

    // Restore remembered username if enabled
    const remembered = Auth.getRememberedUsername();
    if (remembered && usernameInput && rememberCheckbox) {
        usernameInput.value = remembered;
        rememberCheckbox.checked = true;
    }

    if (togglePasswordBtn && passwordInput) {
        togglePasswordBtn.addEventListener('click', () => {
            const isText = passwordInput.type === 'text';
            passwordInput.type = isText ? 'password' : 'text';
            togglePasswordBtn.textContent = isText ? 'Show' : 'Hide';
            togglePasswordBtn.setAttribute('aria-label', isText ? 'Show password' : 'Hide password');
        });
    }

    if (forgotLink && noticeEl) {
        forgotLink.addEventListener('click', (e) => {
            e.preventDefault();
            noticeEl.textContent = 'Please contact your Weavora administrator to reset your workspace password.';
            noticeEl.classList.add('show');
            setTimeout(() => noticeEl.classList.remove('show'), 4000);
        });
    }

    if (loginForm) {
        loginForm.addEventListener('submit', (e) => {
            e.preventDefault();
            const username = usernameInput ? usernameInput.value : '';
            const password = passwordInput ? passwordInput.value : '';
            const remember = rememberCheckbox ? rememberCheckbox.checked : false;

            const result = Auth.login(username, password, remember);
            if (!result.success) return;

            if (passwordInput) passwordInput.value = '';
            DB.init();
            setDefaultDates();
            Auth.showWorkspaceView();
            UI.showTab('dashboard');
        });
    }
}

function bindNavigationEvents() {
    // Topbar tab switching & Quick Stock In button
    const tabTriggers = document.querySelectorAll('[data-tab]');
    tabTriggers.forEach(btn => {
        btn.addEventListener('click', () => {
            const targetTab = btn.dataset.tab;
            if (targetTab) {
                Tally.clearHighlight();
                UI.showTab(targetTab);
            }
        });
    });

    // Logout
    const logoutBtn = document.getElementById('logoutBtn');
    if (logoutBtn) {
        logoutBtn.addEventListener('click', () => {
            Tally.clearHighlight();
            Auth.logout();

            const usernameInput = document.getElementById('username');
            const rememberCheckbox = document.getElementById('remember');
            const remembered = Auth.getRememberedUsername();

            if (usernameInput) usernameInput.value = remembered;
            if (rememberCheckbox) rememberCheckbox.checked = Boolean(remembered);
        });
    }

    // Dashboard Summary Cards & Tally List clicks
    const moduleTriggers = document.querySelectorAll('.summary-card[data-module], #tallyList .tally-item[data-module]');
    moduleTriggers.forEach(btn => {
        btn.addEventListener('click', () => {
            const moduleName = btn.dataset.module;
            const label = btn.dataset.label || '';
            UI.openModule(moduleName, label);
        });
    });

    // Help Modal controls
    const helpBtn = document.getElementById('helpBtn');
    const closeHelpBtn = document.getElementById('closeHelpBtn');
    const helpModal = document.getElementById('helpModal');

    if (helpBtn) helpBtn.addEventListener('click', () => UI.showHelpModal());
    if (closeHelpBtn) closeHelpBtn.addEventListener('click', () => UI.hideHelpModal());
    if (helpModal) {
        helpModal.addEventListener('click', (e) => {
            if (e.target === helpModal) {
                UI.hideHelpModal();
            }
        });
    }
}

function bindStockEvents() {
    // Mode switcher (Batch vs Direct)
    const modeBatchBtn = document.getElementById('modeBatchBtn');
    const modeDirectBtn = document.getElementById('modeDirectBtn');

    if (modeBatchBtn) {
        modeBatchBtn.addEventListener('click', () => UI.setStockMode('batch'));
    }
    if (modeDirectBtn) {
        modeDirectBtn.addEventListener('click', () => UI.setStockMode('direct'));
    }

    // Batch: Add Kariger item
    const addBatchBtn = document.getElementById('addBatchBtn');
    if (addBatchBtn) {
        addBatchBtn.addEventListener('click', () => {
            const karigerEl = document.getElementById('karigerName');
            const stageEl = document.getElementById('batchStage');
            const qtyEl = document.getElementById('batchQty');

            const res = Batch.addItem(
                karigerEl ? karigerEl.value : '',
                stageEl ? stageEl.value : '',
                qtyEl ? qtyEl.value : ''
            );

            if (res.success) {
                Batch.renderTable();
                if (karigerEl) {
                    karigerEl.value = '';
                    karigerEl.focus();
                }
                if (qtyEl) qtyEl.value = '';
            }
        });
    }

    // Batch: Remove row via event delegation
    const batchBody = document.getElementById('batchBody');
    if (batchBody) {
        batchBody.addEventListener('click', (e) => {
            const removeBtn = e.target.closest('[data-remove-index]');
            if (!removeBtn) return;
            const idx = parseInt(removeBtn.dataset.removeIndex, 10);
            if (!isNaN(idx)) {
                Batch.removeItem(idx);
                Batch.renderTable();
            }
        });
    }

    // Batch: Save complete batch
    const saveBatchBtn = document.getElementById('saveBatchBtn');
    if (saveBatchBtn) {
        saveBatchBtn.addEventListener('click', () => {
            const dateEl = document.getElementById('batchDate');
            const designEl = document.getElementById('batchDesign');
            const karigerEl = document.getElementById('karigerName');
            const qtyEl = document.getElementById('batchQty');

            const res = Batch.save(
                dateEl ? dateEl.value : '',
                designEl ? designEl.value : ''
            );

            if (res.success) {
                if (designEl) designEl.value = '';
                if (karigerEl) karigerEl.value = '';
                if (qtyEl) qtyEl.value = '';
                if (dateEl) dateEl.value = Utils.getTodayISO();

                Batch.renderTable();
                Search.renderRegisterTable();
                Dashboard.render();
            }
        });
    }

    // Direct: Save entry
    const saveDirectBtn = document.getElementById('saveDirectBtn');
    if (saveDirectBtn) {
        saveDirectBtn.addEventListener('click', () => {
            const dateEl = document.getElementById('dirDate');
            const partyEl = document.getElementById('dirParty');
            const designEl = document.getElementById('dirDesign');
            const stageEl = document.getElementById('dirStage');
            const qtyEl = document.getElementById('dirQty');

            const res = Direct.save(
                dateEl ? dateEl.value : '',
                partyEl ? partyEl.value : '',
                designEl ? designEl.value : '',
                stageEl ? stageEl.value : '',
                qtyEl ? qtyEl.value : ''
            );

            if (res.success) {
                Direct.clearForm();
                Search.renderRegisterTable();
                Dashboard.render();
            }
        });
    }

    // Register Search & Stage Filter
    const searchInput = document.getElementById('search');
    const stageFilter = document.getElementById('stageFilter');

    if (searchInput) {
        searchInput.addEventListener('input', Utils.debounce(() => {
            Search.renderRegisterTable();
        }, 150));
    }

    if (stageFilter) {
        stageFilter.addEventListener('change', () => {
            Search.renderRegisterTable();
        });
    }
}

function initApp() {
    ErrorHandler.init();
    DB.init();
    setDefaultDates();
    bindLoginEvents();
    bindNavigationEvents();
    bindStockEvents();
    Tally.init();

    Auth.checkSession(() => {
        UI.showTab('dashboard');
    });
}

document.addEventListener('DOMContentLoaded', initApp);
