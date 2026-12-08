import { Utils } from '../js/utils.js';
import { Toast } from '../js/toast.js';
import { JwtEngine } from './jwtEngine.js';
import { JwtPrint } from './jwtPrint.js';

/**
 * Job Work Module [3]
 * 3-Level Drill Down: Jobwork Groups -> Group Workers -> Worker (Out / In / Register)
 * Includes 2-Step Side Picker, Swarovski Outstation Fields, FIFO Status, View/Edit/Delete/Print
 */
export const JwtModule = {
    view: 'groups', // 'groups' | 'workers' | 'worker-menu' | 'voucher' | 'register'
    menuIdx: 0,
    activeGroupId: '',
    activeWorkerId: '',
    workerSearch: '',

    // Voucher state
    vchDir: 'out',
    vchPickStep: 'kariger', // 'firm' | 'kariger' | 'stage'
    vchSelectedMaker: null,
    vchSelectedBatchKey: null,
    vchRightItems: [],
    vchRightIdx: 0,
    vchBatch: [],
    vchAcceptOpen: false,
    vchMeta: { date: '', firmId: '', firmName: '', jwNo: '', transport: '', lrNo: '', designNote: '' },

    // Register state
    regDateFrom: '',
    regDateTo: '',
    regSearch: '',
    regViewId: null,
    regEditId: null,
    regDeleteId: null,
    regPrintId: null,

    _onExit: null,
    _onNavigate: null,
    _keydownHandler: null,

    render() {
        return `<div class="workspace-container workspace-container--fixed" id="jwtRoot"></div>`;
    },

    mount(context = {}) {
        this._onExit = typeof context.onExit === 'function' ? context.onExit : null;
        this._onNavigate = typeof context.onNavigate === 'function' ? context.onNavigate : null;

        this.view = 'groups';
        this.menuIdx = 0;
        this.activeGroupId = '';
        this.activeWorkerId = '';
        this.workerSearch = '';
        this._resetRegisterModes();

        this._bindRootDelegation();
        this._bindGlobalKeydown();
        this.renderView();
    },

    unmount() {
        if (this._keydownHandler) {
            document.removeEventListener('keydown', this._keydownHandler);
            this._keydownHandler = null;
        }
    },

    _resetRegisterModes() {
        this.regViewId = null;
        this.regEditId = null;
        this.regDeleteId = null;
        this.regPrintId = null;
    },

    go(viewName) {
        this.view = viewName;
        this.menuIdx = 0;
        if (viewName !== 'register') {
            this._resetRegisterModes();
        }
        this.renderView();
    },

    renderView() {
        const root = document.getElementById('jwtRoot');
        if (!root) return;

        const snap = JwtEngine.computeLiveState();

        if (this.view === 'groups') {
            root.innerHTML = this._tplGroups(snap);
        } else if (this.view === 'workers') {
            root.innerHTML = this._tplWorkers(snap);
        } else if (this.view === 'worker-menu') {
            root.innerHTML = this._tplWorkerMenu(snap);
        } else if (this.view === 'voucher') {
            root.innerHTML = this._tplVoucher(snap);
        } else if (this.view === 'register') {
            root.innerHTML = this._tplRegister(snap);
        }

        this._bindViewInputs(snap);
    },

    // =========================================================================
    // VIEW 1: JOBWORK GROUPS LIST
    // =========================================================================
    _tplGroups(snap) {
        const groups = snap.groups;
        if (this.menuIdx >= groups.length) this.menuIdx = 0;

        const rowsHtml = groups.length
            ? groups.map((g, idx) => {
                const gWorkers = snap.workers.filter(w => w.groupId === g.id);
                const pendPcs = gWorkers.reduce((s, w) => s + w.pending, 0);
                const outTag = JwtEngine.isOutstationGroup(g) ? ' · Outstation Bill' : '';
                return `
                    <button type="button"
                        class="side-list-item jwt-nav-row ${idx === this.menuIdx ? 'is-selected' : ''}"
                        data-jwt-action="open-group"
                        data-group-id="${Utils.escapeHtml(g.id)}">
                        <span class="side-item-name">
                            <strong>${Utils.escapeHtml(g.name)}</strong>
                            <span class="jwt-sub-meta">${gWorkers.length} Jobworker(s)${outTag}</span>
                        </span>
                        <span class="badge ${pendPcs > 0 ? 'badge-wine' : 'badge-champagne'}">
                            Pending: ${pendPcs} Pcs
                        </span>
                    </button>
                `;
            }).join('')
            : '<div class="side-list-empty">No jobwork groups found.</div>';

        return `
            <div class="stock-header-row">
                <div>
                    <h2 class="workspace-heading">Job Work</h2>
                    <p class="workspace-subheading">Select a Jobwork Group using ↑ ↓ and press Enter</p>
                </div>
                <button type="button" class="btn-secondary" data-jwt-action="exit-dash">← Dashboard [Esc]</button>
            </div>

            <div class="tally-side-panel jwt-panel-narrow" style="flex:1; min-height:0; margin-bottom:0;">
                <div class="tally-side-header">
                    <span>Jobwork Groups</span>
                    <span class="tally-sub">Total In JobWork: ${snap.totals.pending} Pcs</span>
                </div>
                <div class="tally-side-list" style="max-height:none; flex:1;">${rowsHtml}</div>
                <div class="tally-side-footer">↑ ↓ Navigate · Enter Open Group · Esc / Backspace Dashboard</div>
            </div>
        `;
    },

    // =========================================================================
    // VIEW 2: WORKERS INSIDE SELECTED GROUP
    // =========================================================================
    _tplWorkers(snap) {
        const group = JwtEngine.getGroupObj(this.activeGroupId);
        const q = (this.workerSearch || '').trim().toLowerCase();
        const workers = snap.workers
            .filter(w => w.groupId === this.activeGroupId)
            .filter(w => !q || w.name.toLowerCase().includes(q) || (w.mobile || '').includes(q));

        if (this.menuIdx >= workers.length) this.menuIdx = 0;

        const listHtml = workers.length
            ? workers.map((w, idx) => `
                <button type="button"
                    class="side-list-item jwt-nav-row ${idx === this.menuIdx ? 'is-selected' : ''}"
                    data-jwt-action="open-worker"
                    data-worker-id="${Utils.escapeHtml(w.id)}">
                    <span class="side-item-name">
                        <strong>${Utils.escapeHtml(w.name)}</strong>
                        ${w.mobile ? `<span class="jwt-sub-meta">Mob: ${Utils.escapeHtml(w.mobile)}</span>` : ''}
                    </span>
                    <span class="jwt-worker-stats">
                        <span class="badge badge-champagne">Out: ${w.diya}</span>
                        <span class="badge badge-champagne">In: ${w.aai + w.lott}</span>
                        <span class="badge ${w.pending > 0 ? 'badge-wine' : 'badge-champagne'}">Pending: ${w.pending}</span>
                    </span>
                </button>
            `).join('')
            : `
                <div class="side-list-empty">
                    No jobworkers found in <strong>${Utils.escapeHtml(group.name)}</strong>.<br><br>
                    <button type="button" class="btn-primary" data-jwt-action="goto-create-ledger">
                        + Create ${Utils.escapeHtml(group.name)} Ledger [1]
                    </button>
                </div>
            `;

        return `
            <div class="stock-header-row">
                <div>
                    <h2 class="workspace-heading">${Utils.escapeHtml(group.name)} — Jobworkers</h2>
                    <p class="workspace-subheading">Select a ${Utils.escapeHtml(group.name)} jobworker to open Out / In / Register</p>
                </div>
                <button type="button" class="btn-secondary" data-jwt-action="back-groups">← Back to Groups [Esc]</button>
            </div>

            <div class="card jwt-panel-narrow" style="flex:1; min-height:0; display:flex; flex-direction:column; overflow:hidden; margin-bottom:0;">
                <div class="register-toolbar" style="flex-shrink:0;">
                    <div>
                        <h3>${Utils.escapeHtml(group.name)} Workers</h3>
                        <span class="card-subtitle">${workers.length} worker(s)</span>
                    </div>
                    <div class="register-filters">
                        <input type="text" id="jwtWorkerSearch" value="${Utils.escapeHtml(this.workerSearch)}" placeholder="Filter worker name...">
                    </div>
                </div>

                <div class="tally-side-panel" style="box-shadow:none; flex:1; min-height:0;">
                    <div class="tally-side-header">
                        <span>Select Jobworker</span>
                        <span class="tally-sub">↑ ↓ Move · Enter Open</span>
                    </div>
                    <div class="tally-side-list" style="max-height:none; flex:1;">${listHtml}</div>
                    <div class="tally-side-footer">↑ ↓ Navigate · Enter Open Worker · Esc / Backspace Groups</div>
                </div>
            </div>
        `;
    },

    // =========================================================================
    // VIEW 3: WORKER ACTION MENU (OUT / IN / REGISTER / HISAB)
    // =========================================================================
    _tplWorkerMenu(snap) {
        const group = JwtEngine.getGroupObj(this.activeGroupId);
        const worker = snap.workers.find(w => w.id === this.activeWorkerId && w.groupId === this.activeGroupId);
        if (!worker) {
            this.view = 'workers';
            return this._tplWorkers(snap);
        }

        const menuOptions = [
            { key: '1', action: 'open-vch-out', label: `${group.name} Out`, tag: 'Send Saree' },
            { key: '2', action: 'open-vch-in', label: `${group.name} In`, tag: `Pending: ${worker.pending} Pcs` },
            { key: '3', action: 'open-register', label: `${group.name} Register`, tag: 'View / Edit / Delete' },
            { key: 'h', action: 'open-hisab', label: 'Bills & Hisab', tag: 'Account' }
        ];

        if (this.menuIdx >= menuOptions.length) this.menuIdx = 0;

        const itemsHtml = menuOptions.map((opt, idx) => `
            <button type="button"
                class="tally-item jwt-nav-row ${idx === this.menuIdx ? 'tally-highlight' : ''}"
                data-jwt-action="${opt.action}"
                data-menu-key="${opt.key}">
                <span class="tally-key">${opt.key.toUpperCase()}</span>
                <span class="tally-label">${Utils.escapeHtml(opt.label)}</span>
                <span class="tally-shortcut">${Utils.escapeHtml(opt.tag)}</span>
            </button>
        `).join('');

        return `
            <div class="stock-header-row">
                <div>
                    <h2 class="workspace-heading">${Utils.escapeHtml(worker.name)}</h2>
                    <p class="workspace-subheading">
                        Group: <strong>${Utils.escapeHtml(group.name)}</strong>
                        ${worker.mobile ? ` · Mob: ${Utils.escapeHtml(worker.mobile)}` : ''}
                        ${worker.gst ? ` · GST: ${Utils.escapeHtml(worker.gst)}` : ''}
                    </p>
                </div>
                <button type="button" class="btn-secondary" data-jwt-action="back-workers">← Back to Workers [Esc]</button>
            </div>

            <div class="workspace-scroll-body">
                <div class="jwt-stat-strip">
                    <div class="card jwt-mini-stat">
                        <span class="card-subtitle">Total Out</span>
                        <strong>${worker.diya} Pcs</strong>
                    </div>
                    <div class="card jwt-mini-stat">
                        <span class="card-subtitle">Total In</span>
                        <strong>${worker.aai} Pcs</strong>
                    </div>
                    <div class="card jwt-mini-stat">
                        <span class="card-subtitle">Lott / Damage</span>
                        <strong>${worker.lott} Pcs</strong>
                    </div>
                    <div class="card jwt-mini-stat jwt-mini-stat--accent">
                        <span class="card-subtitle">Currently Pending</span>
                        <strong>${worker.pending} Pcs</strong>
                    </div>
                </div>

                <div class="tally-panel jwt-panel-narrow">
                    <div class="tally-header">
                        <span>${Utils.escapeHtml(worker.name)} (${Utils.escapeHtml(group.name)})</span>
                        <span class="tally-sub">1 / 2 / 3 / H</span>
                    </div>
                    <div class="tally-list">${itemsHtml}</div>
                </div>
            </div>
        `;
    },

    // =========================================================================
    // VIEW 4: VOUCHER (OUT / IN) WITH 2-STEP SIDE PICKER
    // =========================================================================
    _getVoucherSourceBatches(snap) {
        if (this.vchDir === 'out') {
            return snap.godamBatches.filter(b => b.bucket === 'unfinished' && b.pcs > 0);
        }
        const worker = snap.workers.find(w => w.id === this.activeWorkerId && w.groupId === this.activeGroupId);
        return worker ? worker.pendingItems : [];
    },

    _tplVoucher(snap) {
        const group = JwtEngine.getGroupObj(this.activeGroupId);
        const worker = snap.workers.find(w => w.id === this.activeWorkerId && w.groupId === this.activeGroupId);
        if (!worker) return this._tplWorkers(snap);

        const isOut = this.vchDir === 'out';
        const isOutstationOut = isOut && JwtEngine.isOutstationGroup(group);
        const totalBatchPcs = this.vchBatch.reduce((s, it) => s + JwtEngine.safeInt(it.qty), 0);

        const batchRows = this.vchBatch.length
            ? this.vchBatch.map((it, idx) => {
                const destLabel = it.dest === 'finished'
                    ? 'Finished'
                    : (it.dest === 'lott' ? 'Lott' : 'Next Jobwork');
                return `
                    <tr>
                        <td>${Utils.escapeHtml(it.maker)}</td>
                        <td><strong>${Utils.escapeHtml(it.saree)}</strong></td>
                        <td><span class="badge badge-champagne">${Utils.escapeHtml(JwtEngine.formatTrail(it.doneStages, 'unfinished'))}</span></td>
                        ${!isOut ? `<td><span class="badge badge-wine">${Utils.escapeHtml(destLabel)}</span></td>` : ''}
                        <td><strong>${it.qty}</strong></td>
                        <td class="col-action">
                            <button type="button" class="btn-icon-remove" data-jwt-action="vch-remove" data-idx="${idx}" title="Remove">✕</button>
                        </td>
                    </tr>
                `;
            }).join('')
            : `<tr><td colspan="${isOut ? 5 : 6}" class="empty-row">Select Kariger &amp; Stage from right panel and add sarees.</td></tr>`;

        return `
            <div class="stock-header-row">
                <div>
                    <h2 class="workspace-heading">${Utils.escapeHtml(group.name)} ${isOut ? 'Out' : 'In'} — ${Utils.escapeHtml(worker.name)}</h2>
                    <p class="workspace-subheading">
                        ${isOut
                            ? 'Select available Kariger & Stage stock from the right panel and build batch'
                            : `Return sarees from ${Utils.escapeHtml(worker.name)} (Pending: ${worker.pending} Pcs)`}
                    </p>
                </div>
                <button type="button" class="btn-secondary" data-jwt-action="back-worker-menu">← Back [Esc]</button>
            </div>

            <div class="workspace-scroll-body">
                <div class="tally-ledger-layout">
                    <!-- Left Voucher Card -->
                    <div class="card tally-form-card">
                        <div class="card-title-row">
                            <h3>${isOut ? 'Outward Batch Entry' : 'Inward Return Entry'}</h3>
                            <span class="card-subtitle"><kbd>Enter</kbd> next · <kbd>Ctrl+Enter</kbd> Save</span>
                        </div>

                        <div class="form-row">
                            <div class="form-col">
                                <label for="jwtVchDate">Date</label>
                                <input type="date" id="jwtVchDate" value="${Utils.escapeHtml(this.vchMeta.date)}">
                            </div>
                            ${isOutstationOut ? `
                                <div class="form-col form-col--wide">
                                    <label for="jwtVchFirm">Billing Firm (Apni Firm)</label>
                                    <input type="text" id="jwtVchFirm" value="${Utils.escapeHtml(this.vchMeta.firmName)}" placeholder="Select firm from right panel...">
                                </div>
                                <div class="form-col">
                                    <label for="jwtVchJwNo">JW Challan No.</label>
                                    <input type="text" id="jwtVchJwNo" value="${Utils.escapeHtml(this.vchMeta.jwNo)}" placeholder="JW-001">
                                </div>
                            ` : ''}
                        </div>

                        ${isOutstationOut ? `
                            <div class="form-row">
                                <div class="form-col">
                                    <label for="jwtVchTrans">Transport</label>
                                    <input type="text" id="jwtVchTrans" value="${Utils.escapeHtml(this.vchMeta.transport)}" placeholder="Transport name">
                                </div>
                                <div class="form-col">
                                    <label for="jwtVchLr">L.R. No.</label>
                                    <input type="text" id="jwtVchLr" value="${Utils.escapeHtml(this.vchMeta.lrNo)}" placeholder="LR number">
                                </div>
                                <div class="form-col form-col--wide">
                                    <label for="jwtVchDesign">Design / Work Note</label>
                                    <input type="text" id="jwtVchDesign" value="${Utils.escapeHtml(this.vchMeta.designNote)}" placeholder="e.g. Diamond / Heavy Pallu">
                                </div>
                            </div>
                        ` : ''}

                        <div class="form-row form-row--align-end">
                            <div class="form-col form-col--wide">
                                <label for="jwtVchKariger">1. Kariger / Loom Name</label>
                                <input type="text" id="jwtVchKariger" value="${Utils.escapeHtml(this.vchSelectedMaker || '')}" placeholder="${this.vchBatch.length ? 'Blank + Enter to Save · or type Kariger' : 'Select Kariger from side list...'}">
                            </div>
                            <div class="form-col form-col--wide">
                                <label for="jwtVchStage">2. Design &amp; Stage</label>
                                <input type="text" id="jwtVchStage" placeholder="Pick stage from side list..." readonly>
                            </div>
                        </div>

                        <div class="form-row form-row--align-end">
                            ${!isOut ? `
                                <div class="form-col form-col--wide">
                                    <label for="jwtVchDest">Return Status / Next Step</label>
                                    <select id="jwtVchDest">
                                        <option value="unfinished">Next Jobwork (Unfinished in Godam)</option>
                                        <option value="finished">Finished (Complete Saree)</option>
                                        <option value="lott">Lott / Damage</option>
                                    </select>
                                </div>
                            ` : ''}
                            <div class="form-col form-col--small">
                                <label for="jwtVchQty">3. Pcs</label>
                                <input type="number" id="jwtVchQty" min="1" placeholder="0">
                            </div>
                            <div class="form-col form-col--auto">
                                <button type="button" class="btn-outline" id="jwtVchAddBtn" data-jwt-action="vch-add">+ Add to Batch</button>
                            </div>
                        </div>

                        <div class="table-wrap" style="max-height:240px;">
                            <table>
                                <thead>
                                    <tr>
                                        <th>Kariger</th>
                                        <th>Design</th>
                                        <th>Current Stage</th>
                                        ${!isOut ? '<th>Return As</th>' : ''}
                                        <th>Pcs</th>
                                        <th class="col-action">Action</th>
                                    </tr>
                                </thead>
                                <tbody>${batchRows}</tbody>
                            </table>
                        </div>

                        <div class="batch-footer">
                            <span class="batch-total-text">Batch Total: <strong>${totalBatchPcs}</strong> Pcs (${this.vchBatch.length} item)</span>
                            <button type="button" class="btn-primary" data-jwt-action="vch-ask-save">Save Entry [Ctrl+Enter]</button>
                        </div>

                        <!-- Accept Bar -->
                        <div id="jwtVchAcceptBox" class="tally-accept-box ${this.vchAcceptOpen ? '' : 'hidden'}">
                            <span class="tally-accept-question">Accept?</span>
                            <div class="tally-accept-btns" style="flex-wrap:wrap;">
                                <button type="button" class="accept-choice-btn is-active" id="jwtVchYesBtn" data-jwt-action="vch-commit" data-print="">Yes [Y]</button>
                                <button type="button" class="accept-choice-btn" data-jwt-action="vch-commit" data-print="challan">Print Challan [P]</button>
                                ${isOutstationOut ? `
                                    <button type="button" class="accept-choice-btn" data-jwt-action="vch-commit" data-print="slip">Slip [L]</button>
                                    <button type="button" class="accept-choice-btn" data-jwt-action="vch-commit" data-print="both">Both [B]</button>
                                ` : ''}
                                <button type="button" class="accept-choice-btn" data-jwt-action="vch-cancel-accept">No [N]</button>
                            </div>
                        </div>
                    </div>

                    <!-- Right Live Picker Panel -->
                    <aside class="tally-side-panel">
                        <div class="tally-side-header">
                            <span id="jwtVchRightTitle">1. List of Karigers</span>
                            <span class="tally-sub" id="jwtVchRightCount">0</span>
                        </div>
                        <div class="tally-side-list" id="jwtVchRightList"></div>
                        <div class="tally-side-footer">↑ ↓ Select · Enter Pick · Esc / Backspace Step Back</div>
                    </aside>
                </div>
            </div>
        `;
    },

    _renderVchRightPanel(snap) {
        const sourceBatches = this._getVoucherSourceBatches(snap);
        const titleEl = document.getElementById('jwtVchRightTitle');
        const cntEl = document.getElementById('jwtVchRightCount');
        const listEl = document.getElementById('jwtVchRightList');
        if (!listEl) return;

        if (this.vchPickStep === 'firm') {
            const firms = JwtEngine.getFirmsList();
            const fVal = String(document.getElementById('jwtVchFirm')?.value || '').trim().toLowerCase();
            const isExact = fVal && fVal === String(this.vchMeta.firmName || '').trim().toLowerCase();
            const q = isExact ? '' : fVal;

            this.vchRightItems = firms.filter(f => !q || `${f.name} ${f.gst || ''} ${f.address || ''}`.toLowerCase().includes(q));
            if (this.vchRightIdx >= this.vchRightItems.length || this.vchRightIdx < 0) {
                this.vchRightIdx = this.vchRightItems.length ? 0 : -1;
            }
            if (titleEl) titleEl.textContent = 'List of Firms (Billing)';
            if (cntEl) cntEl.textContent = `${this.vchRightItems.length} Firms`;

            listEl.innerHTML = this.vchRightItems.length
                ? this.vchRightItems.map((f, i) => `
                    <button type="button" class="side-list-item ${i === this.vchRightIdx ? 'is-selected' : ''}" data-jwt-pick="${i}">
                        <span class="side-item-name">
                            <strong>${Utils.escapeHtml(f.name)}</strong>
                            <span class="jwt-sub-meta">${Utils.escapeHtml(f.gst || f.address || 'Firm')}</span>
                        </span>
                        <span class="side-item-tag">${Utils.escapeHtml(f.mobile || 'Firm')}</span>
                    </button>
                `).join('')
                : '<div class="side-list-empty">No Firm ledger found. Create one in Create Ledger [1] under Firm.</div>';
            listEl.querySelector('.is-selected')?.scrollIntoView({ block: 'nearest' });
            return;
        }

        if (this.vchPickStep === 'kariger') {
            const kQuery = document.getElementById('jwtVchKariger')?.value || '';
            this.vchRightItems = JwtEngine.buildKarigerPickerList(sourceBatches, this.vchBatch, kQuery);
            if (this.vchRightIdx >= this.vchRightItems.length) {
                this.vchRightIdx = this.vchRightItems.length ? 0 : -1;
            }
            if (titleEl) {
                titleEl.textContent = (this.vchBatch.length && this.vchRightIdx < 0)
                    ? '1. [↓] Pick Kariger · [↵] Save'
                    : '1. List of Karigers';
            }
            if (cntEl) cntEl.textContent = `${this.vchRightItems.length} Karigers`;

            listEl.innerHTML = this.vchRightItems.length
                ? this.vchRightItems.map((it, i) => `
                    <button type="button" class="side-list-item ${i === this.vchRightIdx ? 'is-selected' : ''}" data-jwt-pick="${i}">
                        <span class="side-item-name">
                            <strong>${Utils.escapeHtml(it.maker)}</strong>
                            <span class="jwt-sub-meta">${it.stagesCount} Stage(s)</span>
                        </span>
                        <span class="side-item-tag">${it.totalPcs} Pcs</span>
                    </button>
                `).join('')
                : `<div class="side-list-empty">${this.vchDir === 'out' ? 'No available stock in Godam.' : 'No pending stock with this worker.'}</div>`;
        } else {
            this.vchRightItems = JwtEngine.buildStagePickerList(sourceBatches, this.vchSelectedMaker, this.vchBatch);
            if (this.vchRightIdx >= this.vchRightItems.length || this.vchRightIdx < 0) {
                this.vchRightIdx = 0;
            }
            if (titleEl) titleEl.textContent = `2. ${this.vchSelectedMaker} — Stages`;
            if (cntEl) cntEl.textContent = `${this.vchRightItems.length} Batches`;

            listEl.innerHTML = this.vchRightItems.length
                ? this.vchRightItems.map((b, i) => `
                    <button type="button" class="side-list-item ${i === this.vchRightIdx ? 'is-selected' : ''}" data-jwt-pick="${i}">
                        <span class="side-item-name">
                            <strong>${Utils.escapeHtml(b.saree)}</strong>
                            <span class="jwt-sub-meta">${Utils.escapeHtml(JwtEngine.formatTrail(b.doneStages, 'unfinished'))}</span>
                        </span>
                        <span class="side-item-tag">${b.availPcs} Pcs</span>
                    </button>
                `).join('')
                : '<div class="side-list-empty">No remaining batches for this Kariger.</div>';
        }

        listEl.querySelector('.is-selected')?.scrollIntoView({ block: 'nearest' });
    },

    _pickVchRight(idx) {
        const snap = JwtEngine.computeLiveState();
        const item = this.vchRightItems[idx];
        if (!item) return;

        if (this.vchPickStep === 'firm') {
            this.vchMeta.firmId = item.id || '';
            this.vchMeta.firmName = item.name || '';
            const fInp = document.getElementById('jwtVchFirm');
            if (fInp) fInp.value = item.name || '';
            this.vchPickStep = 'kariger';
            this.vchRightIdx = 0;
            this._renderVchRightPanel(snap);
            setTimeout(() => document.getElementById('jwtVchJwNo')?.focus(), 20);
            return;
        }

        if (this.vchPickStep === 'kariger') {
            this.vchSelectedMaker = item.maker;
            const kInp = document.getElementById('jwtVchKariger');
            if (kInp) kInp.value = item.maker;
            this.vchPickStep = 'stage';
            this.vchRightIdx = 0;
            this._renderVchRightPanel(snap);
            setTimeout(() => document.getElementById('jwtVchStage')?.focus(), 20);
            return;
        }

        this.vchSelectedBatchKey = item.key;
        const sInp = document.getElementById('jwtVchStage');
        const qInp = document.getElementById('jwtVchQty');
        if (sInp) sInp.value = `${item.saree} [${JwtEngine.formatTrail(item.doneStages, 'unfinished')}] — ${item.availPcs} Pc`;
        if (qInp) qInp.value = item.availPcs;

        setTimeout(() => {
            if (this.vchDir === 'in') {
                document.getElementById('jwtVchDest')?.focus();
            } else if (qInp) {
                qInp.focus();
                qInp.select();
            }
        }, 20);
    },

    _syncVchMeta() {
        const dEl = document.getElementById('jwtVchDate');
        const fEl = document.getElementById('jwtVchFirm');
        const jEl = document.getElementById('jwtVchJwNo');
        const tEl = document.getElementById('jwtVchTrans');
        const lEl = document.getElementById('jwtVchLr');
        const nEl = document.getElementById('jwtVchDesign');
        if (dEl) this.vchMeta.date = dEl.value || Utils.getTodayISO();
        if (fEl) this.vchMeta.firmName = fEl.value;
        if (jEl) this.vchMeta.jwNo = jEl.value;
        if (tEl) this.vchMeta.transport = tEl.value;
        if (lEl) this.vchMeta.lrNo = lEl.value;
        if (nEl) this.vchMeta.designNote = nEl.value;
    },

    _addVchItem() {
        this._syncVchMeta();
        const snap = JwtEngine.computeLiveState();
        const sourceBatches = this._getVoucherSourceBatches(snap);
        const batch = sourceBatches.find(b => b.key === this.vchSelectedBatchKey);

        if (!batch) {
            Toast.error('Pehle Kariger aur Stage Batch chunein!');
            return;
        }

        const avail = batch.pcs - JwtEngine.getBatchUsedQty(this.vchBatch, batch.key);
        const qty = JwtEngine.safeInt(document.getElementById('jwtVchQty')?.value, 0);
        if (qty <= 0 || qty > avail) {
            Toast.error(`Sahi Pcs daalein (Max ${avail} Pcs)!`);
            return;
        }

        const dest = this.vchDir === 'in'
            ? (document.getElementById('jwtVchDest')?.value || 'unfinished')
            : 'unfinished';

        this.vchBatch.push({
            batchKey: batch.key,
            saree: batch.saree,
            maker: batch.maker,
            doneStages: [...batch.doneStages],
            dest,
            qty
        });

        this.vchPickStep = 'kariger';
        this.vchSelectedMaker = null;
        this.vchSelectedBatchKey = null;
        this.vchRightIdx = -1;
        this.renderView();
    },

    _commitVch(printMode = '') {
        this._syncVchMeta();
        const snap = JwtEngine.computeLiveState();
        const worker = snap.workers.find(w => w.id === this.activeWorkerId && w.groupId === this.activeGroupId);

        const res = this.vchDir === 'out'
            ? JwtEngine.commitOutVoucher(worker, this.vchMeta, this.vchBatch)
            : JwtEngine.commitInVoucher(worker, this.vchMeta.date, this.vchBatch);

        if (!res.success) {
            Toast.error(res.error);
            return;
        }

        Toast.success(`${res.voucher.totalQty} Pcs saved successfully!`);
        if (printMode) {
            JwtPrint.printVoucher(res.voucher, printMode);
        }

        this._initNewVoucherState(this.vchDir);
        this.renderView();
    },

    _initNewVoucherState(dir) {
        const group = JwtEngine.getGroupObj(this.activeGroupId);
        const isOutst = dir === 'out' && JwtEngine.isOutstationGroup(group);
        const defFirm = JwtEngine.getFirmProfile();

        this.vchDir = dir;
        this.vchBatch = [];
        this.vchAcceptOpen = false;
        this.vchPickStep = 'kariger';
        this.vchSelectedMaker = null;
        this.vchSelectedBatchKey = null;
        this.vchRightIdx = 0;
        this.vchMeta = {
            date: Utils.getTodayISO(),
            firmId: isOutst ? defFirm.id : '',
            firmName: isOutst ? defFirm.name : '',
            jwNo: isOutst ? JwtEngine.getNextChallanNo() : '',
            transport: '',
            lrNo: '',
            designNote: ''
        };
    },

    // =========================================================================
    // VIEW 5: WORKER REGISTER (VIEW / EDIT / DELETE / PRINT)
    // =========================================================================
    _tplRegister(snap) {
        const group = JwtEngine.getGroupObj(this.activeGroupId);
        const worker = snap.workers.find(w => w.id === this.activeWorkerId && w.groupId === this.activeGroupId);
        if (!worker) return this._tplWorkers(snap);

        const allVouchers = JwtEngine.getWorkerVouchers(worker.id, worker.groupId);
        const q = (this.regSearch || '').trim().toLowerCase();

        const filtered = allVouchers.filter(v => {
            if (this.regDateFrom && v.date < this.regDateFrom) return false;
            if (this.regDateTo && v.date > this.regDateTo) return false;
            if (!q) return true;
            const itemsText = (v.items || []).map(it => `${it.maker} ${it.saree}`).join(' ').toLowerCase();
            return `${v.jwNo || ''} ${itemsText}`.toLowerCase().includes(q);
        });

        const viewVoucher = this.regViewId ? allVouchers.find(v => v.id === this.regViewId) : null;
        const editVoucher = this.regEditId ? allVouchers.find(v => v.id === this.regEditId) : null;
        const deleteVoucher = this.regDeleteId ? allVouchers.find(v => v.id === this.regDeleteId) : null;
        const printVoucher = this.regPrintId ? allVouchers.find(v => v.id === this.regPrintId) : null;

        const rowsHtml = filtered.length
            ? filtered.map((v, idx) => {
                const summaryText = (v.items || [])
                    .map(it => `${it.maker}: ${it.saree} (${it.qty})`)
                    .join(', ');

                let statusBadge = '<span class="badge badge-champagne">Completed</span>';
                if (v.dir === 'out') {
                    if (v.status === 'Pending') {
                        statusBadge = `<span class="badge badge-wine">Pending (${v.pendingQty} Pc)</span>`;
                    } else if (v.status === 'Partial') {
                        statusBadge = `<span class="badge badge-wine">Partial (${v.pendingQty} Pc)</span>`;
                    } else {
                        statusBadge = '<span class="badge badge-champagne">Completed</span>';
                    }
                }

                return `
                    <tr class="jwt-reg-row ${idx === this.menuIdx ? 'is-selected-row' : ''}" data-voucher-id="${Utils.escapeHtml(v.id)}">
                        <td>${Utils.escapeHtml(Utils.formatDate(v.date))}</td>
                        <td>
                            <span class="badge ${v.dir === 'out' ? 'badge-wine' : 'badge-champagne'}">
                                ${v.dir === 'out' ? 'OUT' : 'IN'}
                            </span>
                            ${v.jwNo ? `<div class="jwt-sub-meta">${Utils.escapeHtml(v.jwNo)}</div>` : ''}
                        </td>
                        <td>${Utils.escapeHtml(summaryText)}</td>
                        <td><strong>${v.totalQty} Pcs</strong></td>
                        <td>${statusBadge}</td>
                        <td>
                            <div class="jwt-row-actions">
                                <button type="button" class="btn-mini" data-jwt-action="reg-view" data-id="${Utils.escapeHtml(v.id)}">View</button>
                                <button type="button" class="btn-mini" data-jwt-action="reg-edit" data-id="${Utils.escapeHtml(v.id)}">Edit</button>
                                <button type="button" class="btn-mini" data-jwt-action="reg-print" data-id="${Utils.escapeHtml(v.id)}">Print</button>
                                <button type="button" class="btn-mini btn-mini--danger" data-jwt-action="reg-ask-del" data-id="${Utils.escapeHtml(v.id)}">Delete</button>
                            </div>
                        </td>
                    </tr>
                `;
            }).join('')
            : '<tr><td colspan="6" class="empty-row">No register entries found for this worker.</td></tr>';

        return `
            <div class="stock-header-row">
                <div>
                    <h2 class="workspace-heading">${Utils.escapeHtml(worker.name)} — ${Utils.escapeHtml(group.name)} Register</h2>
                    <p class="workspace-subheading">
                        Pending with ${Utils.escapeHtml(worker.name)}: <strong>${worker.pending} Pcs</strong>
                    </p>
                </div>
                <div style="display:flex;gap:10px;flex-wrap:wrap;">
                    <button type="button" class="btn-outline" data-jwt-action="open-vch-out">+ ${Utils.escapeHtml(group.name)} Out</button>
                    <button type="button" class="btn-outline" data-jwt-action="open-vch-in">+ ${Utils.escapeHtml(group.name)} In</button>
                    <button type="button" class="btn-secondary" data-jwt-action="back-worker-menu">← Back [Esc]</button>
                </div>
            </div>

            <div class="workspace-scroll-body">
                ${viewVoucher ? this._tplRegisterViewBox(viewVoucher) : ''}
                ${editVoucher ? this._tplRegisterEditBox(editVoucher) : ''}
                ${deleteVoucher ? this._tplRegisterDeleteBox(deleteVoucher) : ''}
                ${printVoucher ? this._tplRegisterPrintBox(printVoucher) : ''}

                <div class="card">
                    <div class="register-toolbar">
                        <div>
                            <h3>Voucher History</h3>
                            <span class="card-subtitle">${filtered.length} entries</span>
                        </div>
                        <div class="register-filters">
                            <input type="date" id="jwtRegFrom" value="${Utils.escapeHtml(this.regDateFrom)}" title="From Date" style="width:145px;">
                            <input type="date" id="jwtRegTo" value="${Utils.escapeHtml(this.regDateTo)}" title="To Date" style="width:145px;">
                            <input type="text" id="jwtRegSearch" value="${Utils.escapeHtml(this.regSearch)}" placeholder="Search design, kariger, JW...">
                        </div>
                    </div>

                    <div class="table-wrap">
                        <table>
                            <thead>
                                <tr>
                                    <th>Date</th>
                                    <th>Type</th>
                                    <th>Kariger / Design Details</th>
                                    <th>Total</th>
                                    <th>Status</th>
                                    <th>Actions</th>
                                </tr>
                            </thead>
                            <tbody>${rowsHtml}</tbody>
                        </table>
                    </div>
                </div>
            </div>
        `;
    },

    _tplRegisterViewBox(v) {
        const itemsHtml = (v.items || []).map((it, i) => `
            <tr>
                <td>${i + 1}</td>
                <td>${Utils.escapeHtml(it.maker)}</td>
                <td><strong>${Utils.escapeHtml(it.saree)}</strong></td>
                <td>${Utils.escapeHtml(JwtEngine.formatTrail(it.doneStages, it.destBucket || 'unfinished'))}</td>
                <td><strong>${it.qty} Pcs</strong></td>
            </tr>
        `).join('');

        return `
            <div class="card jwt-action-panel">
                <div class="card-title-row">
                    <h3>Entry Details — ${v.dir === 'out' ? 'OUT' : 'IN'} (${Utils.escapeHtml(Utils.formatDate(v.date))})</h3>
                    <button type="button" class="btn-mini" data-jwt-action="reg-close-panels">Close [Esc]</button>
                </div>
                ${v.isOutstation ? `
                    <p class="card-subtitle" style="margin-bottom:12px;">
                        <strong>Challan:</strong> ${Utils.escapeHtml(v.jwNo || '-')} ·
                        <strong>Firm:</strong> ${Utils.escapeHtml(v.firmName || '-')} ·
                        <strong>Transport:</strong> ${Utils.escapeHtml(v.transport || '-')} ·
                        <strong>LR:</strong> ${Utils.escapeHtml(v.lrNo || '-')}
                    </p>
                ` : ''}
                <div class="table-wrap">
                    <table>
                        <thead><tr><th>#</th><th>Kariger</th><th>Design</th><th>Stage Trail</th><th>Qty</th></tr></thead>
                        <tbody>${itemsHtml}</tbody>
                    </table>
                </div>
            </div>
        `;
    },

    _tplRegisterEditBox(v) {
        const itemsHtml = (v.items || []).map((it, i) => `
            <tr>
                <td>${Utils.escapeHtml(it.maker)}</td>
                <td><strong>${Utils.escapeHtml(it.saree)}</strong></td>
                <td>
                    <input type="number" id="jwtEditQty_${i}" value="${it.qty}" min="1" style="width:95px;height:36px;">
                </td>
                ${v.dir === 'in' ? `
                    <td>
                        <select id="jwtEditDest_${i}" style="height:36px;">
                            <option value="unfinished" ${it.destBucket === 'unfinished' ? 'selected' : ''}>Next Jobwork</option>
                            <option value="finished" ${it.destBucket === 'finished' ? 'selected' : ''}>Finished</option>
                            <option value="lott" ${it.destBucket === 'lott' ? 'selected' : ''}>Lott / Damage</option>
                        </select>
                    </td>
                ` : ''}
            </tr>
        `).join('');

        return `
            <div class="card jwt-action-panel">
                <div class="card-title-row">
                    <h3>Edit Entry (${v.dir === 'out' ? 'OUT' : 'IN'})</h3>
                    <button type="button" class="btn-mini" data-jwt-action="reg-close-panels">Cancel [Esc]</button>
                </div>
                <div class="form-row">
                    <div class="form-col">
                        <label for="jwtEditDate">Date</label>
                        <input type="date" id="jwtEditDate" value="${Utils.escapeHtml(v.date)}">
                    </div>
                    ${v.isOutstation ? `
                        <div class="form-col"><label for="jwtEditJwNo">JW No.</label><input type="text" id="jwtEditJwNo" value="${Utils.escapeHtml(v.jwNo || '')}"></div>
                        <div class="form-col"><label for="jwtEditTrans">Transport</label><input type="text" id="jwtEditTrans" value="${Utils.escapeHtml(v.transport || '')}"></div>
                        <div class="form-col"><label for="jwtEditLr">L.R. No.</label><input type="text" id="jwtEditLr" value="${Utils.escapeHtml(v.lrNo || '')}"></div>
                    ` : ''}
                </div>
                <div class="table-wrap">
                    <table>
                        <thead>
                            <tr>
                                <th>Kariger</th>
                                <th>Design</th>
                                <th>Qty (Pcs)</th>
                                ${v.dir === 'in' ? '<th>Return Status</th>' : ''}
                            </tr>
                        </thead>
                        <tbody>${itemsHtml}</tbody>
                    </table>
                </div>
                <div class="tally-form-actions">
                    <button type="button" class="btn-secondary" data-jwt-action="reg-close-panels">Cancel</button>
                    <button type="button" class="btn-primary" data-jwt-action="reg-save-edit" data-id="${Utils.escapeHtml(v.id)}">Save Changes</button>
                </div>
            </div>
        `;
    },

    _tplRegisterDeleteBox(v) {
        return `
            <div class="tally-accept-box" style="margin-bottom:20px; border-color: var(--danger);">
                <span class="tally-accept-question" style="color: var(--danger);">
                    Delete ${v.dir.toUpperCase()} Entry (${Utils.escapeHtml(Utils.formatDate(v.date))} — ${v.totalQty} Pcs)?
                </span>
                <div class="tally-accept-btns">
                    <button type="button" class="accept-choice-btn is-active" id="jwtConfirmDelYes" data-jwt-action="reg-confirm-del" data-id="${Utils.escapeHtml(v.id)}">Yes, Delete [Y]</button>
                    <button type="button" class="accept-choice-btn" data-jwt-action="reg-close-panels">No [N]</button>
                </div>
            </div>
        `;
    },

    _tplRegisterPrintBox(v) {
        return `
            <div class="tally-accept-box" style="margin-bottom:20px;">
                <span class="tally-accept-question">Print Options ${v.jwNo ? `(${Utils.escapeHtml(v.jwNo)})` : ''}</span>
                <div class="tally-accept-btns">
                    <button type="button" class="accept-choice-btn is-active" data-jwt-action="reg-do-print" data-id="${Utils.escapeHtml(v.id)}" data-mode="challan">Challan [P]</button>
                    ${v.isOutstation && v.dir === 'out' ? `
                        <button type="button" class="accept-choice-btn" data-jwt-action="reg-do-print" data-id="${Utils.escapeHtml(v.id)}" data-mode="slip">Packing Slip [L]</button>
                        <button type="button" class="accept-choice-btn" data-jwt-action="reg-do-print" data-id="${Utils.escapeHtml(v.id)}" data-mode="both">Both [B]</button>
                    ` : ''}
                    <button type="button" class="accept-choice-btn" data-jwt-action="reg-close-panels">Close [Esc]</button>
                </div>
            </div>
        `;
    },

    // =========================================================================
    // INPUT & DELEGATED EVENT BINDING
    // =========================================================================
    _bindViewInputs(snap) {
        if (this.view === 'workers') {
            const searchEl = document.getElementById('jwtWorkerSearch');
            if (searchEl) {
                searchEl.addEventListener('input', () => {
                    this.workerSearch = searchEl.value;
                    this.menuIdx = 0;
                    const curVal = searchEl.value;
                    this.renderView();
                    const el = document.getElementById('jwtWorkerSearch');
                    if (el) {
                        el.value = curVal;
                        el.focus();
                        el.setSelectionRange(curVal.length, curVal.length);
                    }
                });
                searchEl.addEventListener('keydown', (e) => {
                    if (e.key === 'ArrowDown' || e.key === 'Enter') {
                        e.preventDefault();
                        searchEl.blur();
                    }
                });
            }
        }

        if (this.view === 'voucher') {
            this._renderVchRightPanel(snap);
            this._bindVoucherInputs(snap);
        }

        if (this.view === 'register') {
            const fromEl = document.getElementById('jwtRegFrom');
            const toEl = document.getElementById('jwtRegTo');
            const searchEl = document.getElementById('jwtRegSearch');

            if (fromEl) {
                fromEl.addEventListener('change', () => {
                    this.regDateFrom = fromEl.value;
                    this.renderView();
                });
            }
            if (toEl) {
                toEl.addEventListener('change', () => {
                    this.regDateTo = toEl.value;
                    this.renderView();
                });
            }
            if (searchEl) {
                searchEl.addEventListener('input', () => {
                    this.regSearch = searchEl.value;
                    const cur = searchEl.value;
                    this.renderView();
                    const el = document.getElementById('jwtRegSearch');
                    if (el) {
                        el.value = cur;
                        el.focus();
                        el.setSelectionRange(cur.length, cur.length);
                    }
                });
            }

            if (this.regDeleteId) {
                setTimeout(() => document.getElementById('jwtConfirmDelYes')?.focus(), 20);
            }
        }
    },

    _bindVoucherInputs(snap) {
        const isOutst = this.vchDir === 'out' && JwtEngine.isOutstationGroup(this.activeGroupId);
        const fInp = document.getElementById('jwtVchFirm');
        const kInp = document.getElementById('jwtVchKariger');
        const sInp = document.getElementById('jwtVchStage');
        const dSel = document.getElementById('jwtVchDest');
        const qInp = document.getElementById('jwtVchQty');
        const yesBtn = document.getElementById('jwtVchYesBtn');

        const metaOrder = isOutst
            ? ['jwtVchDate', 'jwtVchFirm', 'jwtVchJwNo', 'jwtVchTrans', 'jwtVchLr', 'jwtVchDesign', 'jwtVchKariger']
            : ['jwtVchDate', 'jwtVchKariger'];

        metaOrder.forEach((id, i) => {
            if (id === 'jwtVchFirm' || id === 'jwtVchKariger') return;
            const el = document.getElementById(id);
            if (!el) return;
            el.addEventListener('focus', () => {
                if (this.vchPickStep === 'firm') {
                    this.vchPickStep = 'kariger';
                    this.vchRightIdx = 0;
                    this._renderVchRightPanel(snap);
                }
            });
            el.addEventListener('input', () => this._syncVchMeta());
            el.addEventListener('keydown', (e) => {
                if (e.key === 'Enter' && !e.ctrlKey) {
                    e.preventDefault();
                    this._syncVchMeta();
                    document.getElementById(metaOrder[i + 1])?.focus();
                }
            });
        });

        if (fInp) {
            fInp.addEventListener('focus', () => {
                this.vchPickStep = 'firm';
                this.vchRightIdx = 0;
                this._renderVchRightPanel(snap);
            });
            fInp.addEventListener('input', () => {
                this.vchPickStep = 'firm';
                this.vchRightIdx = 0;
                this.vchMeta.firmName = fInp.value;
                this._renderVchRightPanel(snap);
            });
            fInp.addEventListener('keydown', (e) => {
                if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
                    if (this.vchRightItems.length) {
                        e.preventDefault();
                        this.vchRightIdx = e.key === 'ArrowDown'
                            ? (this.vchRightIdx + 1) % this.vchRightItems.length
                            : (this.vchRightIdx - 1 + this.vchRightItems.length) % this.vchRightItems.length;
                        this._renderVchRightPanel(snap);
                    }
                } else if (e.key === 'Enter' && !e.ctrlKey) {
                    e.preventDefault();
                    if (this.vchRightIdx >= 0 && this.vchRightItems[this.vchRightIdx]) {
                        this._pickVchRight(this.vchRightIdx);
                    } else {
                        document.getElementById('jwtVchJwNo')?.focus();
                    }
                }
            });
        }

        if (kInp) {
            kInp.addEventListener('focus', () => {
                this.vchPickStep = 'kariger';
                this.vchRightIdx = (this.vchBatch.length > 0 && !kInp.value.trim()) ? -1 : 0;
                this._renderVchRightPanel(snap);
            });
            kInp.addEventListener('input', () => {
                this.vchPickStep = 'kariger';
                this.vchRightIdx = (!kInp.value.trim() && this.vchBatch.length > 0) ? -1 : 0;
                this._renderVchRightPanel(snap);
            });
            kInp.addEventListener('keydown', (e) => {
                if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
                    if (this.vchRightItems.length) {
                        e.preventDefault();
                        if (this.vchRightIdx < 0) {
                            this.vchRightIdx = e.key === 'ArrowDown' ? 0 : (this.vchRightItems.length - 1);
                        } else {
                            this.vchRightIdx = e.key === 'ArrowDown'
                                ? (this.vchRightIdx + 1) % this.vchRightItems.length
                                : (this.vchRightIdx - 1 + this.vchRightItems.length) % this.vchRightItems.length;
                        }
                        this._renderVchRightPanel(snap);
                    }
                } else if (e.key === 'Enter' && !e.ctrlKey) {
                    e.preventDefault();
                    if (!kInp.value.trim() && this.vchBatch.length > 0 && this.vchRightIdx < 0) {
                        this.vchAcceptOpen = true;
                        const box = document.getElementById('jwtVchAcceptBox');
                        if (box) box.classList.remove('hidden');
                        setTimeout(() => document.getElementById('jwtVchYesBtn')?.focus(), 20);
                        return;
                    }
                    if (this.vchRightIdx >= 0 && this.vchRightItems[this.vchRightIdx]) {
                        this._pickVchRight(this.vchRightIdx);
                    }
                }
            });
        }

        if (sInp) {
            sInp.addEventListener('focus', () => {
                if (this.vchSelectedMaker) {
                    this.vchPickStep = 'stage';
                    this._renderVchRightPanel(snap);
                }
            });
            sInp.addEventListener('keydown', (e) => {
                if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
                    if (this.vchRightItems.length) {
                        e.preventDefault();
                        this.vchRightIdx = e.key === 'ArrowDown'
                            ? (this.vchRightIdx + 1) % this.vchRightItems.length
                            : (this.vchRightIdx - 1 + this.vchRightItems.length) % this.vchRightItems.length;
                        this._renderVchRightPanel(snap);
                    }
                } else if (e.key === 'Enter' && !e.ctrlKey && this.vchRightItems[this.vchRightIdx]) {
                    e.preventDefault();
                    this._pickVchRight(this.vchRightIdx);
                }
            });
        }

        if (dSel) {
            dSel.addEventListener('keydown', (e) => {
                if (e.key === 'Enter') {
                    e.preventDefault();
                    if (qInp) { qInp.focus(); qInp.select(); }
                }
            });
        }

        if (qInp) {
            qInp.addEventListener('keydown', (e) => {
                if (e.key === 'Enter') {
                    e.preventDefault();
                    this._addVchItem();
                }
            });
        }

        if (yesBtn) {
            yesBtn.addEventListener('keydown', (e) => {
                const k = (e.key || '').toLowerCase();
                if (k === 'y' || e.key === 'Enter') { e.preventDefault(); e.stopPropagation(); this._commitVch(''); }
                else if (k === 'p') { e.preventDefault(); e.stopPropagation(); this._commitVch('challan'); }
                else if (k === 'l' && isOutst) { e.preventDefault(); e.stopPropagation(); this._commitVch('slip'); }
                else if (k === 'b' && isOutst) { e.preventDefault(); e.stopPropagation(); this._commitVch('both'); }
                else if (k === 'n' || e.key === 'Escape' || e.key === 'Backspace') {
                    e.preventDefault();
                    e.stopPropagation();
                    this.vchAcceptOpen = false;
                    document.getElementById('jwtVchAcceptBox')?.classList.add('hidden');
                    kInp?.focus();
                }
            });
        }

        setTimeout(() => {
            if (!this.vchSelectedMaker && !this.vchAcceptOpen) {
                (kInp || document.getElementById('jwtVchDate'))?.focus();
            }
        }, 25);
    },

    _bindRootDelegation() {
        const root = document.getElementById('jwtRoot');
        if (!root) return;

        root.addEventListener('mousedown', (e) => {
            const pickBtn = e.target.closest('[data-jwt-pick]');
            if (pickBtn) {
                e.preventDefault();
                const idx = parseInt(pickBtn.dataset.jwtPick, 10);
                if (!isNaN(idx)) this._pickVchRight(idx);
            }
        });

        root.addEventListener('click', (e) => {
            const target = e.target.closest('[data-jwt-action]');
            if (!target) return;

            const action = target.dataset.jwtAction;

            if (action === 'exit-dash') {
                if (this._onExit) this._onExit();
            } else if (action === 'open-group') {
                this.activeGroupId = target.dataset.groupId;
                this.workerSearch = '';
                this.go('workers');
            } else if (action === 'back-groups') {
                this.go('groups');
            } else if (action === 'open-worker') {
                this.activeWorkerId = target.dataset.workerId;
                this.go('worker-menu');
            } else if (action === 'back-workers') {
                this.go('workers');
            } else if (action === 'goto-create-ledger') {
                if (this._onNavigate) this._onNavigate('cretleger', 'Create Ledger');
            } else if (action === 'open-vch-out') {
                this._initNewVoucherState('out');
                this.go('voucher');
            } else if (action === 'open-vch-in') {
                this._initNewVoucherState('in');
                this.go('voucher');
            } else if (action === 'open-register') {
                this.regDateFrom = '';
                this.regDateTo = '';
                this.regSearch = '';
                this._resetRegisterModes();
                this.go('register');
            } else if (action === 'open-hisab') {
                if (this._onNavigate) this._onNavigate('bills', 'Bills & Hisab');
            } else if (action === 'back-worker-menu') {
                this.go('worker-menu');
            } else if (action === 'vch-add') {
                this._addVchItem();
            } else if (action === 'vch-remove') {
                const idx = parseInt(target.dataset.idx, 10);
                if (!isNaN(idx)) {
                    this._syncVchMeta();
                    this.vchBatch.splice(idx, 1);
                    this.vchRightIdx = this.vchBatch.length ? -1 : 0;
                    this.renderView();
                }
            } else if (action === 'vch-ask-save') {
                if (this.vchBatch.length === 0) {
                    Toast.warning('Batch khali hai!');
                    return;
                }
                this.vchAcceptOpen = true;
                document.getElementById('jwtVchAcceptBox')?.classList.remove('hidden');
                setTimeout(() => document.getElementById('jwtVchYesBtn')?.focus(), 20);
            } else if (action === 'vch-cancel-accept') {
                this.vchAcceptOpen = false;
                document.getElementById('jwtVchAcceptBox')?.classList.add('hidden');
                document.getElementById('jwtVchKariger')?.focus();
            } else if (action === 'vch-commit') {
                this._commitVch(target.dataset.print || '');
            } else if (action === 'reg-view') {
                this._resetRegisterModes();
                this.regViewId = target.dataset.id;
                this.renderView();
            } else if (action === 'reg-edit') {
                this._resetRegisterModes();
                this.regEditId = target.dataset.id;
                this.renderView();
            } else if (action === 'reg-ask-del') {
                this._resetRegisterModes();
                this.regDeleteId = target.dataset.id;
                this.renderView();
            } else if (action === 'reg-print') {
                const allV = JwtEngine.getWorkerVouchers(this.activeWorkerId, this.activeGroupId);
                const v = allV.find(x => x.id === target.dataset.id);
                if (!v) return;
                if (v.isOutstation && v.dir === 'out') {
                    this._resetRegisterModes();
                    this.regPrintId = v.id;
                    this.renderView();
                } else {
                    JwtPrint.printVoucher(v, 'challan');
                }
            } else if (action === 'reg-do-print') {
                const allV = JwtEngine.getWorkerVouchers(this.activeWorkerId, this.activeGroupId);
                const v = allV.find(x => x.id === target.dataset.id);
                if (v) JwtPrint.printVoucher(v, target.dataset.mode || 'challan');
                this._resetRegisterModes();
                this.renderView();
            } else if (action === 'reg-close-panels') {
                this._resetRegisterModes();
                this.renderView();
            } else if (action === 'reg-save-edit') {
                this._saveRegisterEdit(target.dataset.id);
            } else if (action === 'reg-confirm-del') {
                const res = JwtEngine.deleteVoucher(target.dataset.id);
                if (!res.success) {
                    Toast.error(res.error);
                    return;
                }
                Toast.info('Entry deleted successfully');
                this._resetRegisterModes();
                this.renderView();
            }
        });
    },

    _saveRegisterEdit(voucherId) {
        const allV = JwtEngine.getWorkerVouchers(this.activeWorkerId, this.activeGroupId);
        const existing = allV.find(v => v.id === voucherId);
        if (!existing) return;

        const newDate = document.getElementById('jwtEditDate')?.value || existing.date;
        const newItems = (existing.items || []).map((it, i) => {
            const qty = JwtEngine.safeInt(document.getElementById(`jwtEditQty_${i}`)?.value, 0);
            const destEl = document.getElementById(`jwtEditDest_${i}`);
            return {
                ...it,
                qty,
                destBucket: destEl ? destEl.value : it.destBucket
            };
        });

        const patch = {
            date: newDate,
            items: newItems
        };

        if (existing.isOutstation) {
            patch.jwNo = document.getElementById('jwtEditJwNo')?.value?.trim() || existing.jwNo;
            patch.transport = document.getElementById('jwtEditTrans')?.value?.trim() || '';
            patch.lrNo = document.getElementById('jwtEditLr')?.value?.trim() || '';
        }

        const res = JwtEngine.updateVoucher(voucherId, patch);
        if (!res.success) {
            Toast.error(res.error);
            return;
        }

        Toast.success('Register entry updated!');
        this._resetRegisterModes();
        this.renderView();
    },

    _bindGlobalKeydown() {
        this._keydownHandler = (e) => {
            const isGoBack =
                e.key === 'Escape' ||
                (e.key === 'Backspace' && !Utils.isEditableInput(e.target));

            if (isGoBack) {
                e.preventDefault();
                if (this.view === 'voucher') {
                    if (this.vchAcceptOpen) {
                        this.vchAcceptOpen = false;
                        document.getElementById('jwtVchAcceptBox')?.classList.add('hidden');
                        document.getElementById('jwtVchKariger')?.focus();
                    } else if (this.vchPickStep === 'stage') {
                        this.vchPickStep = 'kariger';
                        this.vchSelectedMaker = null;
                        this.vchRightIdx = 0;
                        const kInp = document.getElementById('jwtVchKariger');
                        const sInp = document.getElementById('jwtVchStage');
                        if (kInp) kInp.value = '';
                        if (sInp) sInp.value = '';
                        this._renderVchRightPanel(JwtEngine.computeLiveState());
                        kInp?.focus();
                    } else {
                        this.go('worker-menu');
                    }
                    return;
                }

                if (this.view === 'register') {
                    if (this.regViewId || this.regEditId || this.regDeleteId || this.regPrintId) {
                        this._resetRegisterModes();
                        this.renderView();
                    } else {
                        this.go('worker-menu');
                    }
                    return;
                }

                if (this.view === 'worker-menu') { this.go('workers'); return; }
                if (this.view === 'workers') { this.go('groups'); return; }
                if (this.view === 'groups' && this._onExit) { this._onExit(); }
                return;
            }

            // Voucher Ctrl+Enter save
            if (this.view === 'voucher' && e.ctrlKey && e.key === 'Enter') {
                e.preventDefault();
                if (this.vchBatch.length > 0) {
                    this.vchAcceptOpen = true;
                    document.getElementById('jwtVchAcceptBox')?.classList.remove('hidden');
                    setTimeout(() => document.getElementById('jwtVchYesBtn')?.focus(), 20);
                }
                return;
            }

            // Register Delete Y/N shortcuts
            if (this.view === 'register' && this.regDeleteId) {
                const k = (e.key || '').toLowerCase();
                if (k === 'y') {
                    e.preventDefault();
                    document.getElementById('jwtConfirmDelYes')?.click();
                } else if (k === 'n') {
                    e.preventDefault();
                    this._resetRegisterModes();
                    this.renderView();
                }
                return;
            }

            // Register Print P/L/B shortcuts
            if (this.view === 'register' && this.regPrintId) {
                const k = (e.key || '').toLowerCase();
                const allV = JwtEngine.getWorkerVouchers(this.activeWorkerId, this.activeGroupId);
                const v = allV.find(x => x.id === this.regPrintId);
                if (v && (k === 'p' || k === 'l' || k === 'b')) {
                    e.preventDefault();
                    const mode = k === 'l' ? 'slip' : (k === 'b' ? 'both' : 'challan');
                    JwtPrint.printVoucher(v, mode);
                    this._resetRegisterModes();
                    this.renderView();
                }
                return;
            }

            if (Utils.isInputElement(e.target)) return;

            // Arrow navigation in Groups / Workers / Worker Menu
            if (['groups', 'workers', 'worker-menu'].includes(this.view)) {
                const rows = Array.from(document.querySelectorAll('#jwtRoot .jwt-nav-row'));
                if (rows.length > 0) {
                    if (e.key === 'ArrowDown') {
                        e.preventDefault();
                        this.menuIdx = (this.menuIdx + 1) % rows.length;
                        rows.forEach((r, idx) => {
                            r.classList.toggle('is-selected', idx === this.menuIdx);
                            if (this.view === 'worker-menu') r.classList.toggle('tally-highlight', idx === this.menuIdx);
                        });
                        rows[this.menuIdx]?.scrollIntoView({ block: 'nearest' });
                        return;
                    }
                    if (e.key === 'ArrowUp') {
                        e.preventDefault();
                        this.menuIdx = (this.menuIdx - 1 + rows.length) % rows.length;
                        rows.forEach((r, idx) => {
                            r.classList.toggle('is-selected', idx === this.menuIdx);
                            if (this.view === 'worker-menu') r.classList.toggle('tally-highlight', idx === this.menuIdx);
                        });
                        rows[this.menuIdx]?.scrollIntoView({ block: 'nearest' });
                        return;
                    }
                    if (e.key === 'Enter') {
                        e.preventDefault();
                        rows[this.menuIdx]?.click();
                        return;
                    }
                }

                // Direct 1 / 2 / 3 / H keys in Worker Menu
                if (this.view === 'worker-menu') {
                    const k = (e.key || '').toLowerCase();
                    const match = rows.find(r => r.dataset.menuKey === k);
                    if (match) {
                        e.preventDefault();
                        match.click();
                    }
                }
            }
        };

        document.addEventListener('keydown', this._keydownHandler);
    }
};
