import { Constants } from './constants.js';
import { Utils } from './utils.js';
import { Toast } from './toast.js';
import { Dashboard } from './dashboard.js';
import { Batch } from './batch.js';
import { Search } from './search.js';
import { ModuleRegistry } from './moduleRegistry.js';

/**
 * UI Module - Central View Router, Breadcrumbs & Plugin Module Lifecycle Manager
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

    setBreadcrumb(label = 'Gateway of Weavora') {
        const el = document.getElementById('topbarBreadcrumb');
        if (el) {
            el.textContent = label;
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

            this.hideHelpModal();

            if (tabName === 'dashboard') {
                this.setBreadcrumb('Gateway of Weavora');
                Dashboard.render();
            } else if (tabName === 'stock') {
                this.setBreadcrumb('Stock Inward');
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
        this.hideHelpModal();

        const modInfo = Constants.TALLY_MODULES.find(m => m.module === moduleName);
        this.setBreadcrumb(modInfo ? modInfo.label : (fallbackLabel || 'Workspace'));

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
            <div class="workspace-container workspace-container--fixed" id="modulePlaceholderScreen">
                <div class="card module-slot-card">
                    <div class="module-slot-badge">${Utils.escapeHtml(shortcutText)}</div>
                    <h2 class="module-slot-title">${Utils.escapeHtml(title)}</h2>
                    <p class="module-slot-desc">${Utils.escapeHtml(desc)}</p>
                    <div class="module-slot-actions">
                        <button type="button" class="btn-secondary" id="backToDashBtn">← Gateway [Esc]</button>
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
    }
};
