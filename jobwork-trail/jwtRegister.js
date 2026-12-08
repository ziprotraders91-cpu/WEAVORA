import { Utils } from '../js/utils.js';
import { Toast } from '../js/toast.js';
import { JwtEngine } from './jwtEngine.js';
import { JwtPrint } from './jwtPrint.js';

/**
 * Job Work Register Module [4]
 * Combined Register across all Jobwork Groups & Workers with Filter, View, Edit, Print & Delete
 */
export const JwtRegisterModule = {
    groupFilter: '',
    statusFilter: '',
    dirFilter: '',
    dateFrom: '',
    dateTo: '',
    searchTerm: '',

    viewId: null,
    editId: null,
    deleteId: null,
    printId: null,

    _onExit: null,
    _keydownHandler: null,

    render() {
        return `<div class="workspace-container workspace-container--fixed" id="jwtRegRoot"></div>`;
    },

    mount(context = {}) {
        this._onExit = typeof context.onExit === 'function' ? context.onExit : null;

        this.groupFilter = '';
        this.statusFilter = '';
        this.dirFilter = '';
        this.dateFrom = '';
        this.dateTo = '';
        this.searchTerm = '';
        this._resetPanels();

        this._bindDelegation();
        this._bindKeydown();
        this.renderView();
    },

    unmount() {
        if (this._keydownHandler) {
            document.removeEventListener('keydown', this._keydownHandler);
            this._keydownHandler = null;
        }
    },

    _resetPanels() {
        this.viewId = null;
        this.editId = null;
        this.deleteId = null;
        this.printId = null;
    },

    _getFilteredVouchers() {
        const all = JwtEngine.getAllJobworkVouchers();
        const q = (this.searchTerm || '').trim().toLowerCase();

        return all.filter(v => {
            if (this.groupFilter && v.groupId !== this.groupFilter) return false;
            if (this.dirFilter && v.dir !== this.dirFilter) return false;
            if (this.statusFilter && v.status !== this.statusFilter) return false;
            if (this.dateFrom && v.date < this.dateFrom) return false;
            if (this.dateTo && v.date > this.dateTo) return false;

            if (!q) return true;
            const itemsTxt = (v.items || []).map(it => `${it.maker} ${it.saree}`).join(' ').toLowerCase();
            return `${v.workerName || ''} ${v.groupName || ''} ${v.jwNo || ''} ${itemsTxt}`.toLowerCase().includes(q);
        });
    },

    renderView() {
        const root = document.getElementById('jwtRegRoot');
        if (!root) return;

        const snap = JwtEngine.computeLiveState();
        const groups = snap.groups;
        const all = JwtEngine.getAllJobworkVouchers();
        const filtered = this._getFilteredVouchers();

        const viewV = this.viewId ? all.find(v => v.id === this.viewId) : null;
        const editV = this.editId ? all.find(v => v.id === this.editId) : null;
        const delV = this.deleteId ? all.find(v => v.id === this.deleteId) : null;
        const printV = this.printId ? all.find(v => v.id === this.printId) : null;

        const totalOut = snap.workers.reduce((s, w) => s + w.diya, 0);
        const totalIn = snap.workers.reduce((s, w) => s + w.aai, 0);

        const groupOpts = groups
            .map(g => `<option value="${Utils.escapeHtml(g.id)}" ${this.groupFilter === g.id ? 'selected' : ''}>${Utils.escapeHtml(g.name)}</option>`)
            .join('');

        const rowsHtml = filtered.length
            ? filtered.map(v => {
                const summary = (v.items || [])
                    .map(it => `${it.maker}: ${it.saree} (${it.qty})`)
                    .join(', ');

                let statusBadge = '<span class="badge badge-champagne">Completed</span>';
                if (v.dir === 'out') {
                    if (v.status === 'Pending') {
                        statusBadge = `<span class="badge badge-wine">Pending (${v.pendingQty} Pc)</span>`;
                    } else if (v.status === 'Partial') {
                        statusBadge = `<span class="badge badge-wine">Partial (${v.pendingQty} Pc)</span>`;
                    }
                }

                return `
                    <tr>
                        <td>${Utils.escapeHtml(Utils.formatDate(v.date))}</td>
                        <td>
                            <strong>${Utils.escapeHtml(v.workerName)}</strong>
                            <div class="jwt-sub-meta">${Utils.escapeHtml(v.groupName)}</div>
                        </td>
                        <td>
                            <span class="badge ${v.dir === 'out' ? 'badge-wine' : 'badge-champagne'}">${v.dir.toUpperCase()}</span>
                            ${v.jwNo ? `<div class="jwt-sub-meta">${Utils.escapeHtml(v.jwNo)}</div>` : ''}
                        </td>
                        <td>${Utils.escapeHtml(summary)}</td>
                        <td><strong>${v.totalQty} Pcs</strong></td>
                        <td>${statusBadge}</td>
                        <td>
                            <div class="jwt-row-actions">
                                <button type="button" class="btn-mini" data-reg-action="view" data-id="${Utils.escapeHtml(v.id)}">View</button>
                                <button type="button" class="btn-mini" data-reg-action="edit" data-id="${Utils.escapeHtml(v.id)}">Edit</button>
                                <button type="button" class="btn-mini" data-reg-action="print" data-id="${Utils.escapeHtml(v.id)}">Print</button>
                                <button type="button" class="btn-mini btn-mini--danger" data-reg-action="ask-del" data-id="${Utils.escapeHtml(v.id)}">Delete</button>
                            </div>
                        </td>
                    </tr>
                `;
            }).join('')
            : '<tr><td colspan="7" class="empty-row">No matching jobwork entries found.</td></tr>';

        root.innerHTML = `
            <div class="stock-header-row">
                <div>
                    <h2 class="workspace-heading">Job Work Register</h2>
                    <p class="workspace-subheading">Combined Jobwork Out / In history &amp; pending status across all groups</p>
                </div>
                <button type="button" class="btn-secondary" data-reg-action="exit-dash">← Dashboard [Esc]</button>
            </div>

            <div class="workspace-scroll-body">
                <div class="jwt-stat-strip">
                    <div class="card jwt-mini-stat">
                        <span class="card-subtitle">Total Out (All Workers)</span>
                        <strong>${totalOut} Pcs</strong>
                    </div>
                    <div class="card jwt-mini-stat">
                        <span class="card-subtitle">Total Returned (In)</span>
                        <strong>${totalIn} Pcs</strong>
                    </div>
                    <div class="card jwt-mini-stat">
                        <span class="card-subtitle">Total Lott / Damage</span>
                        <strong>${snap.totals.lott} Pcs</strong>
                    </div>
                    <div class="card jwt-mini-stat jwt-mini-stat--accent">
                        <span class="card-subtitle">Currently Pending</span>
                        <strong>${snap.totals.pending} Pcs</strong>
                    </div>
                </div>

                ${viewV ? this._tplView(viewV) : ''}
                ${editV ? this._tplEdit(editV) : ''}
                ${delV ? this._tplDelete(delV) : ''}
                ${printV ? this._tplPrint(printV) : ''}

                <div class="card">
                    <div class="register-toolbar">
                        <div>
                            <h3>All Jobwork Entries</h3>
                            <span class="card-subtitle">${filtered.length} entries</span>
                        </div>
                        <div class="register-filters">
                            <select id="jwtAllGroupFilter" aria-label="Filter by group">
                                <option value="">All Groups</option>
                                ${groupOpts}
                            </select>
                            <select id="jwtAllDirFilter" aria-label="Filter by direction" style="width:120px;">
                                <option value="" ${this.dirFilter === '' ? 'selected' : ''}>Out &amp; In</option>
                                <option value="out" ${this.dirFilter === 'out' ? 'selected' : ''}>Only Out</option>
                                <option value="in" ${this.dirFilter === 'in' ? 'selected' : ''}>Only In</option>
                            </select>
                            <select id="jwtAllStatusFilter" aria-label="Filter by status" style="width:140px;">
                                <option value="" ${this.statusFilter === '' ? 'selected' : ''}>All Status</option>
                                <option value="Pending" ${this.statusFilter === 'Pending' ? 'selected' : ''}>Pending</option>
                                <option value="Partial" ${this.statusFilter === 'Partial' ? 'selected' : ''}>Partial</option>
                                <option value="Completed" ${this.statusFilter === 'Completed' ? 'selected' : ''}>Completed</option>
                            </select>
                            <input type="date" id="jwtAllFrom" value="${Utils.escapeHtml(this.dateFrom)}" style="width:140px;" title="From Date">
                            <input type="date" id="jwtAllTo" value="${Utils.escapeHtml(this.dateTo)}" style="width:140px;" title="To Date">
                            <input type="text" id="jwtAllSearch" value="${Utils.escapeHtml(this.searchTerm)}" placeholder="Search worker, kariger, design...">
                        </div>
                    </div>

                    <div class="table-wrap">
                        <table>
                            <thead>
                                <tr>
                                    <th>Date</th>
                                    <th>Jobworker</th>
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

        this._bindFilterInputs();
    },

    _tplView(v) {
        const rows = (v.items || []).map((it, i) => `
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
                    <h3>${Utils.escapeHtml(v.workerName)} (${Utils.escapeHtml(v.groupName)}) — ${v.dir.toUpperCase()} (${Utils.escapeHtml(Utils.formatDate(v.date))})</h3>
                    <button type="button" class="btn-mini" data-reg-action="close-panels">Close [Esc]</button>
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
                        <tbody>${rows}</tbody>
                    </table>
                </div>
            </div>
        `;
    },

    _tplEdit(v) {
        const rows = (v.items || []).map((it, i) => `
            <tr>
                <td>${Utils.escapeHtml(it.maker)}</td>
                <td><strong>${Utils.escapeHtml(it.saree)}</strong></td>
                <td><input type="number" id="regEditQty_${i}" value="${it.qty}" min="1" style="width:95px;height:36px;"></td>
                ${v.dir === 'in' ? `
                    <td>
                        <select id="regEditDest_${i}" style="height:36px;">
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
                    <h3>Edit Entry: ${Utils.escapeHtml(v.workerName)} (${v.dir.toUpperCase()})</h3>
                    <button type="button" class="btn-mini" data-reg-action="close-panels">Cancel [Esc]</button>
                </div>
                <div class="form-row">
                    <div class="form-col"><label for="regEditDate">Date</label><input type="date" id="regEditDate" value="${Utils.escapeHtml(v.date)}"></div>
                    ${v.isOutstation ? `
                        <div class="form-col"><label for="regEditJwNo">JW No.</label><input type="text" id="regEditJwNo" value="${Utils.escapeHtml(v.jwNo || '')}"></div>
                        <div class="form-col"><label for="regEditTrans">Transport</label><input type="text" id="regEditTrans" value="${Utils.escapeHtml(v.transport || '')}"></div>
                        <div class="form-col"><label for="regEditLr">L.R. No.</label><input type="text" id="regEditLr" value="${Utils.escapeHtml(v.lrNo || '')}"></div>
                    ` : ''}
                </div>
                <div class="table-wrap">
                    <table>
                        <thead><tr><th>Kariger</th><th>Design</th><th>Qty (Pcs)</th>${v.dir === 'in' ? '<th>Return Status</th>' : ''}</tr></thead>
                        <tbody>${rows}</tbody>
                    </table>
                </div>
                <div class="tally-form-actions">
                    <button type="button" class="btn-secondary" data-reg-action="close-panels">Cancel</button>
                    <button type="button" class="btn-primary" data-reg-action="save-edit" data-id="${Utils.escapeHtml(v.id)}">Save Changes</button>
                </div>
            </div>
        `;
    },

    _tplDelete(v) {
        return `
            <div class="tally-accept-box" style="margin-bottom:20px; border-color: var(--danger);">
                <span class="tally-accept-question" style="color: var(--danger);">
                    Delete ${Utils.escapeHtml(v.workerName)} ${v.dir.toUpperCase()} (${v.totalQty} Pcs)?
                </span>
                <div class="tally-accept-btns">
                    <button type="button" class="accept-choice-btn is-active" id="regDelYesBtn" data-reg-action="confirm-del" data-id="${Utils.escapeHtml(v.id)}">Yes, Delete [Y]</button>
                    <button type="button" class="accept-choice-btn" data-reg-action="close-panels">No [N]</button>
                </div>
            </div>
        `;
    },

    _tplPrint(v) {
        return `
            <div class="tally-accept-box" style="margin-bottom:20px;">
                <span class="tally-accept-question">Print Options (${Utils.escapeHtml(v.jwNo || v.workerName)})</span>
                <div class="tally-accept-btns">
                    <button type="button" class="accept-choice-btn is-active" data-reg-action="do-print" data-id="${Utils.escapeHtml(v.id)}" data-mode="challan">Challan [P]</button>
                    <button type="button" class="accept-choice-btn" data-reg-action="do-print" data-id="${Utils.escapeHtml(v.id)}" data-mode="slip">Packing Slip [L]</button>
                    <button type="button" class="accept-choice-btn" data-reg-action="do-print" data-id="${Utils.escapeHtml(v.id)}" data-mode="both">Both [B]</button>
                    <button type="button" class="accept-choice-btn" data-reg-action="close-panels">Close [Esc]</button>
                </div>
            </div>
        `;
    },

    _bindFilterInputs() {
        const gSel = document.getElementById('jwtAllGroupFilter');
        const dSel = document.getElementById('jwtAllDirFilter');
        const sSel = document.getElementById('jwtAllStatusFilter');
        const fromEl = document.getElementById('jwtAllFrom');
        const toEl = document.getElementById('jwtAllTo');
        const searchEl = document.getElementById('jwtAllSearch');

        if (gSel) gSel.addEventListener('change', () => { this.groupFilter = gSel.value; this.renderView(); });
        if (dSel) dSel.addEventListener('change', () => { this.dirFilter = dSel.value; this.renderView(); });
        if (sSel) sSel.addEventListener('change', () => { this.statusFilter = sSel.value; this.renderView(); });
        if (fromEl) fromEl.addEventListener('change', () => { this.dateFrom = fromEl.value; this.renderView(); });
        if (toEl) toEl.addEventListener('change', () => { this.dateTo = toEl.value; this.renderView(); });

        if (searchEl) {
            searchEl.addEventListener('input', () => {
                this.searchTerm = searchEl.value;
                const cur = searchEl.value;
                this.renderView();
                const el = document.getElementById('jwtAllSearch');
                if (el) {
                    el.value = cur;
                    el.focus();
                    el.setSelectionRange(cur.length, cur.length);
                }
            });
        }

        if (this.deleteId) {
            setTimeout(() => document.getElementById('regDelYesBtn')?.focus(), 20);
        }
    },

    _bindDelegation() {
        const root = document.getElementById('jwtRegRoot');
        if (!root) return;

        root.addEventListener('click', (e) => {
            const btn = e.target.closest('[data-reg-action]');
            if (!btn) return;
            const action = btn.dataset.regAction;
            const id = btn.dataset.id;

            if (action === 'exit-dash') {
                if (this._onExit) this._onExit();
            } else if (action === 'view') {
                this._resetPanels();
                this.viewId = id;
                this.renderView();
            } else if (action === 'edit') {
                this._resetPanels();
                this.editId = id;
                this.renderView();
            } else if (action === 'ask-del') {
                this._resetPanels();
                this.deleteId = id;
                this.renderView();
            } else if (action === 'print') {
                const v = JwtEngine.getAllJobworkVouchers().find(x => x.id === id);
                if (!v) return;
                if (v.isOutstation && v.dir === 'out') {
                    this._resetPanels();
                    this.printId = id;
                    this.renderView();
                } else {
                    JwtPrint.printVoucher(v, 'challan');
                }
            } else if (action === 'do-print') {
                const v = JwtEngine.getAllJobworkVouchers().find(x => x.id === id);
                if (v) JwtPrint.printVoucher(v, btn.dataset.mode || 'challan');
                this._resetPanels();
                this.renderView();
            } else if (action === 'close-panels') {
                this._resetPanels();
                this.renderView();
            } else if (action === 'save-edit') {
                this._saveEdit(id);
            } else if (action === 'confirm-del') {
                const res = JwtEngine.deleteVoucher(id);
                if (!res.success) {
                    Toast.error(res.error);
                    return;
                }
                Toast.info('Entry deleted successfully');
                this._resetPanels();
                this.renderView();
            }
        });
    },

    _saveEdit(voucherId) {
        const existing = JwtEngine.getAllJobworkVouchers().find(v => v.id === voucherId);
        if (!existing) return;

        const newDate = document.getElementById('regEditDate')?.value || existing.date;
        const newItems = (existing.items || []).map((it, i) => {
            const qty = JwtEngine.safeInt(document.getElementById(`regEditQty_${i}`)?.value, 0);
            const destEl = document.getElementById(`regEditDest_${i}`);
            return {
                ...it,
                qty,
                destBucket: destEl ? destEl.value : it.destBucket
            };
        });

        const patch = { date: newDate, items: newItems };
        if (existing.isOutstation) {
            patch.jwNo = document.getElementById('regEditJwNo')?.value?.trim() || existing.jwNo;
            patch.transport = document.getElementById('regEditTrans')?.value?.trim() || '';
            patch.lrNo = document.getElementById('regEditLr')?.value?.trim() || '';
        }

        const res = JwtEngine.updateVoucher(voucherId, patch);
        if (!res.success) {
            Toast.error(res.error);
            return;
        }

        Toast.success('Entry updated successfully');
        this._resetPanels();
        this.renderView();
    },

    _bindKeydown() {
        this._keydownHandler = (e) => {
            const isGoBack =
                e.key === 'Escape' ||
                (e.key === 'Backspace' && !Utils.isEditableInput(e.target));

            if (isGoBack) {
                e.preventDefault();
                if (this.viewId || this.editId || this.deleteId || this.printId) {
                    this._resetPanels();
                    this.renderView();
                } else if (this._onExit) {
                    this._onExit();
                }
                return;
            }

            if (this.deleteId) {
                const k = (e.key || '').toLowerCase();
                if (k === 'y') {
                    e.preventDefault();
                    document.getElementById('regDelYesBtn')?.click();
                } else if (k === 'n') {
                    e.preventDefault();
                    this._resetPanels();
                    this.renderView();
                }
            }
        };

        document.addEventListener('keydown', this._keydownHandler);
    }
};
