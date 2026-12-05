import { Constants } from './constants.js';
import { Utils } from './utils.js';
import { Toast } from './toast.js';
import { Dashboard } from './dashboard.js';
import { Batch } from './batch.js';
import { Search } from './search.js';
import { ModuleRegistry } from './moduleRegistry.js';

/**
 * UI Module - Central View Router & Plugin Module Lifecycle Manager
 */
export const UI = {
    activeTab: 'dashboard',
    currentModule: null,

    _unmountActiveModule() {
        if (this.currentModule && typeof this.currentModule.unmount === 'function') {
            try {
                this.currentModule.unmount();
            } catch (e) {
                console.error('Module unmount error:', e);
            }
        }
        this.currentModule = null;

        const workspaceView = document.getElementById('workspaceView');
        if (workspaceView) {
            workspaceView.innerHTML = '';
        }
    },

    showTab(tabName) {
        try {
            const loginPage = document.getElementById('loginPage');
            const dashboardPage = document.getElementById('dashboardPage');
            const dashboardContent = document.getElementById('dashboardContent');
            const stockContent = document.getElementById('stockContent');
            const workspaceView = document.getElementById('workspaceView');

            this._unmountActiveModule();

            if (tabName === 'login') {
                if (loginPage) loginPage.classList.remove('hidden');
                if (dashboardPage) dashboardPage.classList.add('hidden');
                return;
            }

            if (loginPage) loginPage.classList.add('hidden');
            if (dashboardPage) dashboardPage.classList.remove('hidden');

            this.activeTab = tabName;

            if (workspaceView) workspaceView.classList.add('hidden');
            if (dashboardContent) dashboardContent.classList.toggle('hidden', tabName !== 'dashboard');
            if (stockContent) stockContent.classList.toggle('hidden', tabName !== 'stock');

            this._updateTopNav(tabName);
            this.hideHelpModal();

            if (tabName === 'dashboard') {
                Dashboard.render();
            } else if (tabName === 'stock') {
                Batch.renderTable();
                Search.renderRegisterTable();
                Dashboard.updateSummaryBadges();
            }
        } catch (e) {
            console.error('UI showTab error:', e);
        }
    },

    openModule(moduleName, fallbackLabel = '') {
        if (!moduleName || moduleName === 'dashboard') {
            this.showTab('dashboard');
            return;
        }

        if (moduleName === 'stock') {
            this.showTab('stock');
            return;
        }

        if (moduleName === 'help') {
            this.showHelpModal();
            return;
        }

        const dashboardContent = document.getElementById('dashboardContent');
        const stockContent = document.getElementById('stockContent');
        const workspaceView = document.getElementById('workspaceView');

        if (!workspaceView) return;

        this._unmountActiveModule();

        if (dashboardContent) dashboardContent.classList.add('hidden');
        if (stockContent) stockContent.classList.add('hidden');
        workspaceView.classList.remove('hidden');

        this.activeTab = moduleName;
        this._updateTopNav('');
        this.hideHelpModal();

        const mod = ModuleRegistry.get(moduleName);
        if (mod) {
            workspaceView.innerHTML = mod.render();
            this.currentModule = mod;
            if (typeof mod.mount === 'function') {
                mod.mount({
                    onExit: () => this.showTab('dashboard'),
                    onNavigate: (nextMod, label) => this.openModule(nextMod, label)
                });
            }
            return;
        }

        // Fallback placeholder for upcoming modules
        this._renderPlaceholder(workspaceView, moduleName, fallbackLabel);
    },

    _renderPlaceholder(container, moduleName, fallbackLabel) {
        const modInfo = Constants.TALLY_MODULES.find(m => m.module === moduleName);
        const title = modInfo ? modInfo.label : (fallbackLabel || 'Module Workspace');
        const desc = modInfo
            ? modInfo.description
            : 'This section is configured and ready for your custom fields and workflows.';
        const shortcutText = modInfo && modInfo.key && modInfo.key !== '!'
            ? `Shortcut [${modInfo.key.toUpperCase()}]`
            : 'Quick Action Module';

        container.innerHTML = `
            <div class="workspace-container" id="modulePlaceholderScreen">
                <div class="card module-slot-card">
                    <div class="module-slot-badge">${Utils.escapeHtml(shortcutText)}</div>
                    <h2 class="module-slot-title">${Utils.escapeHtml(title)}</h2>
                    <p class="module-slot-desc">${Utils.escapeHtml(desc)}</p>
                    <div class="module-slot-actions">
                        <button type="button" class="btn-secondary" id="backToDashBtn">← Back to Dashboard [Esc]</button>
                        <button type="button" class="btn-primary" id="goToStockFromPlaceholder">Open Stock In</button>
                    </div>
                </div>
            </div>
        `;

        const backBtn = document.getElementById('backToDashBtn');
        const stockBtn = document.getElementById('goToStockFromPlaceholder');

        if (backBtn) backBtn.addEventListener('click', () => this.showTab('dashboard'));
        if (stockBtn) stockBtn.addEventListener('click', () => this.showTab('stock'));
    },

    setStockMode(mode = 'batch') {
        const batchTab = document.getElementById('batchTab');
        const directTab = document.getElementById('directTab');
        const batchBtn = document.getElementById('modeBatchBtn');
        const directBtn = document.getElementById('modeDirectBtn');

        const isBatch = mode === 'batch';

        if (batchTab) batchTab.classList.toggle('hidden', !isBatch);
        if (directTab) directTab.classList.toggle('hidden', isBatch);
        if (batchBtn) batchBtn.classList.toggle('active', isBatch);
        if (directBtn) directBtn.classList.toggle('active', !isBatch);
    },

    showHelpModal() {
        const modal = document.getElementById('helpModal');
        if (modal) modal.classList.remove('hidden');
    },

    hideHelpModal() {
        const modal = document.getElementById('helpModal');
        if (modal) modal.classList.add('hidden');
    },

    renderDashboard() {
        Dashboard.render();
    },

    updateSummaryBadges() {
        Dashboard.updateSummaryBadges();
    },

    showToast(message, type = 'error', duration) {
        return Toast.show(message, type, duration);
    },

    _updateTopNav(activeTab) {
        const dashTab = document.getElementById('navTabDashboard');
        const stockTab = document.getElementById('navTabStock');

        if (dashTab) {
            const isDash = activeTab === 'dashboard';
            dashTab.classList.toggle('active', isDash);
            dashTab.setAttribute('aria-selected', String(isDash));
        }

        if (stockTab) {
            const isStock = activeTab === 'stock';
            stockTab.classList.toggle('active', isStock);
            stockTab.setAttribute('aria-selected', String(isStock));
        }
    }
};
