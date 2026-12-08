import { Utils } from '../js/utils.js';
import { JwtEngine } from './jwtEngine.js';

/**
 * Owner JobWork Pending Overview Module
 * Opens when clicking "Total Saree in JobWork" card on Dashboard
 */
export const OwnerJobworkModule = {
    searchTerm: '',
    groupFilter: '',
    _onExit: null,
    _onNavigate: null,
    _keydownHandler: null,

    render() {
        return `<div class="workspace-container workspace-container--fixed" id="ownerJwRoot"></div>`;
    },

    mount(context = {}) {
        this._onExit = typeof context.onExit === 'function' ? context.onExit : null;
        this._onNavigate = typeof context.onNavigate === 'function' ? context.onNavigate : null;
        this.searchTerm = '';
        this.groupFilter = '';

        this._bindEvents();
        this.renderView();
    },

    unmount() {
        if (this._keydownHandler) {
            document.removeEventListener('keydown', this._keydownHandler);
            this._keydownHandler = null;
        }
    },

    renderView() {
        const root = document.getElementById('ownerJwRoot');
        if (!root) return;

        const snap = JwtEngine.computeLiveState();
        const q = (this.searchTerm || '').trim().toLowerCase();

        const activeWorkers = snap.workers
            .filter(w => w.pending > 0)
            .filter(w => !this.groupFilter || w.groupId === this.groupFilter)
            .filter(w => {
                if (!q) return true;
                const itemsTxt = w.pendingItems.map(p => `${p.maker} ${p.saree}`).join(' ').toLowerCase();
                return `${w.name} ${w.groupName} ${itemsTxt}`.toLowerCase().includes(q);
            });

        const pendingItems = snap.pendingBatches
            .filter(p => !this.groupFilter || p.groupId === this.groupFilter)
            .filter(p => !q || `${p.workerName} ${p.maker} ${p.saree}`.toLowerCase().includes(q));

        const groupOpts = snap.groups
            .map(g => `<option value="${Utils.escapeHtml(g.id)}" ${this.groupFilter === g.id ? 'selected' : ''}>${Utils.escapeHtml(g.name)}</option>`)
            .join('');

        const workerRows = activeWorkers.length
            ? activeWorkers.map(w => `
                <tr>
                    <td><strong>${Utils.escapeHtml(w.name)}</strong></td>
                    <td><span class="badge badge-champagne">${Utils.escapeHtml(w.groupName)}</span></td>
                    <td>${Utils.escapeHtml(w.mobile || '—')}</td>
                    <td>${w.diya} Pcs</td>
                    <td>${w.aai + w.lott} Pcs</td>
                    <td><span class="badge badge-wine">${w.pending} Pcs</span></td>
                </tr>
            `).join('')
            : '<tr><td colspan="6" class="empty-row">Koi saree abhi jobwork mein pending nahi hai.</td></tr>';

        const detailRows = pendingItems.length
            ? pendingItems.map(p => `
                <tr>
                    <td><strong>${Utils.escapeHtml(p.workerName)}</strong></td>
                    <td><span class="badge badge-champagne">${Utils.escapeHtml(JwtEngine.getGroupLabel(p.groupId))}</span></td>
                    <td>${Utils.escapeHtml(p.maker)}</td>
                    <td><strong>${Utils.escapeHtml(p.saree)}</strong></td>
                    <td>${Utils.escapeHtml(JwtEngine.formatTrail(p.doneStages, 'unfinished'))}</td>
                    <td><strong>${p.pcs} Pcs</strong></td>
                </tr>
            `).join('')
            : '<tr><td colspan="6" class="empty-row">No pending jobwork batches.</td></tr>';

        root.innerHTML = `
            <div class="stock-header-row">
                <div>
                    <h2 class="workspace-heading">Owner View — Sarees in JobWork</h2>
                    <p class="workspace-subheading">Live breakdown of all pending sarees currently out with jobworkers</p>
                </div>
                <div style="display:flex;gap:10px;flex-wrap:wrap;">
                    <button type="button" class="btn-outline" id="ownerGoJobworkBtn">Open Job Work [3]</button>
                    <button type="button" class="btn-secondary" id="ownerJwBackBtn">← Dashboard [Esc]</button>
                </div>
            </div>

            <div class="workspace-scroll-body">
                <div class="jwt-stat-strip">
                    <div class="card jwt-mini-stat jwt-mini-stat--accent">
                        <span class="card-subtitle">Total Pending in JobWork</span>
                        <strong>${snap.totals.pending} Pcs</strong>
                    </div>
                    <div class="card jwt-mini-stat">
                        <span class="card-subtitle">Godam Unfinished</span>
                        <strong>${snap.totals.raw} Pcs</strong>
                    </div>
                    <div class="card jwt-mini-stat">
                        <span class="card-subtitle">Finished Stock</span>
                        <strong>${snap.totals.finished} Pcs</strong>
                    </div>
                    <div class="card jwt-mini-stat">
                        <span class="card-subtitle">Total Business Stock</span>
                        <strong>${snap.totals.total} Pcs</strong>
                    </div>
                </div>

                <div class="card">
                    <div class="register-toolbar">
                        <div>
                            <h3>Jobworker-wise Pending Summary</h3>
                            <span class="card-subtitle">${activeWorkers.length} worker(s) holding stock</span>
                        </div>
                        <div class="register-filters">
                            <select id="ownerJwGroupFilter" aria-label="Filter by group">
                                <option value="">All Groups</option>
                                ${groupOpts}
                            </select>
                            <input type="text" id="ownerJwSearch" value="${Utils.escapeHtml(this.searchTerm)}" placeholder="Search worker, kariger, design...">
                        </div>
                    </div>
                    <div class="table-wrap">
                        <table>
                            <thead>
                                <tr>
                                    <th>Jobworker</th>
                                    <th>Group</th>
                                    <th>Mobile</th>
                                    <th>Total Out</th>
                                    <th>Total In</th>
                                    <th>Pending Now</th>
                                </tr>
                            </thead>
                            <tbody>${workerRows}</tbody>
                        </table>
                    </div>
                </div>

                <div class="card">
                    <div class="card-title-row">
                        <h3>Batch-wise Pending Details</h3>
                        <span class="card-subtitle">${pendingItems.length} active batch(es)</span>
                    </div>
                    <div class="table-wrap">
                        <table>
                            <thead>
                                <tr>
                                    <th>Jobworker</th>
                                    <th>Process</th>
                                    <th>Kariger / Loom</th>
                                    <th>Design</th>
                                    <th>Stage When Sent</th>
                                    <th>Pending Pcs</th>
                                </tr>
                            </thead>
                            <tbody>${detailRows}</tbody>
                        </table>
                    </div>
                </div>
            </div>
        `;

        this._bindFilterInputs();
    },

    _bindFilterInputs() {
        const gSel = document.getElementById('ownerJwGroupFilter');
        const sInp = document.getElementById('ownerJwSearch');
        const backBtn = document.getElementById('ownerJwBackBtn');
        const goJwBtn = document.getElementById('ownerGoJobworkBtn');

        if (backBtn) backBtn.addEventListener('click', () => { if (this._onExit) this._onExit(); });
        if (goJwBtn) goJwBtn.addEventListener('click', () => { if (this._onNavigate) this._onNavigate('jobwork', 'Job Work'); });
        if (gSel) gSel.addEventListener('change', () => { this.groupFilter = gSel.value; this.renderView(); });
        if (sInp) {
            sInp.addEventListener('input', () => {
                this.searchTerm = sInp.value;
                const cur = sInp.value;
                this.renderView();
                const el = document.getElementById('ownerJwSearch');
                if (el) {
                    el.value = cur;
                    el.focus();
                    el.setSelectionRange(cur.length, cur.length);
                }
            });
        }
    },

    _bindEvents() {
        this._keydownHandler = (e) => {
            const isGoBack =
                e.key === 'Escape' ||
                (e.key === 'Backspace' && !Utils.isEditableInput(e.target));

            if (isGoBack) {
                e.preventDefault();
                if (this._onExit) this._onExit();
            }
        };
        document.addEventListener('keydown', this._keydownHandler);
    }
};

/**
 * Owner Finished & Godam Stock Overview Module
 * Opens when clicking "Total Finished Stock" card on Dashboard
 */
export const OwnerStockModule = {
    bucketFilter: 'finished', // 'finished' | 'unfinished' | 'lott' | 'all'
    searchTerm: '',
    _onExit: null,
    _onNavigate: null,
    _keydownHandler: null,

    render() {
        return `<div class="workspace-container workspace-container--fixed" id="ownerStockRoot"></div>`;
    },

    mount(context = {}) {
        this._onExit = typeof context.onExit === 'function' ? context.onExit : null;
        this._onNavigate = typeof context.onNavigate === 'function' ? context.onNavigate : null;
        this.bucketFilter = 'finished';
        this.searchTerm = '';

        this._bindEvents();
        this.renderView();
    },

    unmount() {
        if (this._keydownHandler) {
            document.removeEventListener('keydown', this._keydownHandler);
            this._keydownHandler = null;
        }
    },

    renderView() {
        const root = document.getElementById('ownerStockRoot');
        if (!root) return;

        const snap = JwtEngine.computeLiveState();
        const q = (this.searchTerm || '').trim().toLowerCase();

        const batches = snap.godamBatches
            .filter(b => this.bucketFilter === 'all' || b.bucket === this.bucketFilter)
            .filter(b => !q || `${b.maker} ${b.saree} ${JwtEngine.formatTrail(b.doneStages, b.bucket)}`.toLowerCase().includes(q));

        const totalShown = batches.reduce((s, b) => s + b.pcs, 0);

        const rowsHtml = batches.length
            ? batches.map(b => `
                <tr>
                    <td>${Utils.escapeHtml(b.maker)}</td>
                    <td><strong>${Utils.escapeHtml(b.saree)}</strong></td>
                    <td>
                        <span class="badge ${b.bucket === 'finished' ? 'badge-wine' : 'badge-champagne'}">
                            ${Utils.escapeHtml(JwtEngine.formatTrail(b.doneStages, b.bucket))}
                        </span>
                    </td>
                    <td>${Utils.escapeHtml(Utils.formatDate(b.lastDate))}</td>
                    <td><strong>${b.pcs} Pcs</strong></td>
                </tr>
            `).join('')
            : '<tr><td colspan="5" class="empty-row">Is category mein koi stock nahi hai.</td></tr>';

        root.innerHTML = `
            <div class="stock-header-row">
                <div>
                    <h2 class="workspace-heading">Owner View — Godam &amp; Finished Stock</h2>
                    <p class="workspace-subheading">100% Reconciled Stage-wise Stock (Stock In + JobWork Returns)</p>
                </div>
                <div style="display:flex;gap:10px;flex-wrap:wrap;">
                    <button type="button" class="btn-outline" id="ownerGoStockInBtn">+ Stock In</button>
                    <button type="button" class="btn-secondary" id="ownerStockBackBtn">← Dashboard [Esc]</button>
                </div>
            </div>

            <div class="mode-switcher" id="ownerBucketTabs">
                <button type="button" class="mode-pill ${this.bucketFilter === 'finished' ? 'active' : ''}" data-bucket="finished">Finished (${snap.totals.finished})</button>
                <button type="button" class="mode-pill ${this.bucketFilter === 'unfinished' ? 'active' : ''}" data-bucket="unfinished">Unfinished Godam (${snap.totals.raw})</button>
                <button type="button" class="mode-pill ${this.bucketFilter === 'lott' ? 'active' : ''}" data-bucket="lott">Lott / Damage (${snap.totals.lott})</button>
                <button type="button" class="mode-pill ${this.bucketFilter === 'all' ? 'active' : ''}" data-bucket="all">All Godam (${snap.totals.raw + snap.totals.finished + snap.totals.lott})</button>
            </div>

            <div class="workspace-scroll-body">
                <div class="jwt-stat-strip">
                    <div class="card jwt-mini-stat ${this.bucketFilter === 'finished' ? 'jwt-mini-stat--accent' : ''}">
                        <span class="card-subtitle">Finished Stock</span>
                        <strong>${snap.totals.finished} Pcs</strong>
                    </div>
                    <div class="card jwt-mini-stat ${this.bucketFilter === 'unfinished' ? 'jwt-mini-stat--accent' : ''}">
                        <span class="card-subtitle">Godam Unfinished</span>
                        <strong>${snap.totals.raw} Pcs</strong>
                    </div>
                    <div class="card jwt-mini-stat">
                        <span class="card-subtitle">In JobWork (Pending)</span>
                        <strong>${snap.totals.pending} Pcs</strong>
                    </div>
                    <div class="card jwt-mini-stat ${this.bucketFilter === 'lott' ? 'jwt-mini-stat--accent' : ''}">
                        <span class="card-subtitle">Lott / Damage</span>
                        <strong>${snap.totals.lott} Pcs</strong>
                    </div>
                </div>

                <div class="card">
                    <div class="register-toolbar">
                        <div>
                            <h3>Stock Details</h3>
                            <span class="card-subtitle">${batches.length} batch(es) · Total: <strong>${totalShown} Pcs</strong></span>
                        </div>
                        <div class="register-filters">
                            <input type="text" id="ownerStockSearch" value="${Utils.escapeHtml(this.searchTerm)}" placeholder="Search kariger, design, stage...">
                        </div>
                    </div>
                    <div class="table-wrap">
                        <table>
                            <thead>
                                <tr>
                                    <th>Kariger / Party</th>
                                    <th>Design / Saree</th>
                                    <th>Stage Trail</th>
                                    <th>Last Updated</th>
                                    <th>Available Pcs</th>
                                </tr>
                            </thead>
                            <tbody>${rowsHtml}</tbody>
                        </table>
                    </div>
                </div>
            </div>
        `;

        this._bindFilterInputs();
    },

    _bindFilterInputs() {
        const backBtn = document.getElementById('ownerStockBackBtn');
        const stockInBtn = document.getElementById('ownerGoStockInBtn');
        const tabs = document.getElementById('ownerBucketTabs');
        const sInp = document.getElementById('ownerStockSearch');

        if (backBtn) backBtn.addEventListener('click', () => { if (this._onExit) this._onExit(); });
        if (stockInBtn) stockInBtn.addEventListener('click', () => { if (this._onNavigate) this._onNavigate('stock', 'Stock In'); });

        if (tabs) {
            tabs.addEventListener('click', (e) => {
                const btn = e.target.closest('[data-bucket]');
                if (!btn) return;
                this.bucketFilter = btn.dataset.bucket;
                this.renderView();
            });
        }

        if (sInp) {
            sInp.addEventListener('input', () => {
                this.searchTerm = sInp.value;
                const cur = sInp.value;
                this.renderView();
                const el = document.getElementById('ownerStockSearch');
                if (el) {
                    el.value = cur;
                    el.focus();
                    el.setSelectionRange(cur.length, cur.length);
                }
            });
        }
    },

    _bindEvents() {
        this._keydownHandler = (e) => {
            const isGoBack =
                e.key === 'Escape' ||
                (e.key === 'Backspace' && !Utils.isEditableInput(e.target));

            if (isGoBack) {
                e.preventDefault();
                if (this._onExit) this._onExit();
            }
        };
        document.addEventListener('keydown', this._keydownHandler);
    }
};
