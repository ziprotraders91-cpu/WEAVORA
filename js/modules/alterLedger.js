import { DB } from '../db.js';
import { Utils } from '../utils.js';
import { Toast } from '../toast.js';

/**
 * Alter Ledger Module [2]
 * Tally-style Search, Select, Edit, Group-Change, and Delete (Alt+D) for existing Ledgers
 */
export const AlterLedgerModule = {
    mode: 'list', // 'list' | 'edit'
    listIndex: 0,
    searchTerm: '',
    groupFilter: '',
    editingLedger: null,
    selectedGroup: null,
    selectedAgent: 'Direct / No Agent',
    sideMode: 'groups', // 'groups' | 'agents'
    sideIndex: 0,
    sideFilterText: '',
    confirmMode: null, // null | 'save' | 'delete'
    confirmChoice: 'yes',
    _onExit: null,
    _keydownHandler: null,

    render() {
        return `
            <div class="workspace-container workspace-container--fixed" id="alterLedgerScreen">
                <!-- VIEW 1: SELECT LEDGER LIST -->
                <div id="alterSelectView" style="flex:1; min-height:0; display:flex; flex-direction:column; overflow:hidden;">
                    <div class="stock-header-row">
                        <div>
                            <h2 class="workspace-heading">Alter Ledger</h2>
                            <p class="workspace-subheading">Select a ledger using ↑ ↓ and press Enter to edit or Alt+D to delete</p>
                        </div>
                        <button type="button" class="btn-secondary" id="alterBackToDashBtn">← Dashboard [Esc]</button>
                    </div>

                    <div class="card" style="flex:1; min-height:0; display:flex; flex-direction:column; overflow:hidden; margin-bottom:0;">
                        <div class="register-toolbar" style="flex-shrink:0;">
                            <div>
                                <h3>List of Ledgers</h3>
                                <span class="card-subtitle" id="alterListCount">0 ledgers</span>
                            </div>
                            <div class="register-filters">
                                <select id="alterGroupFilter" aria-label="Filter by group">
                                    <option value="">All Groups</option>
                                </select>
                                <input type="text" id="alterSearchInput" placeholder="Type name, mobile, or GST...">
                            </div>
                        </div>

                        <div class="tally-side-panel" style="box-shadow:none; flex:1; min-height:0;">
                            <div class="tally-side-header">
                                <span>Select Ledger to Alter</span>
                                <span class="tally-sub">↑ ↓ Move · Enter Open</span>
                            </div>
                            <div class="tally-side-list" id="alterLedgerList" style="max-height:none; flex:1;"></div>
                            <div class="tally-side-footer">
                                Type to search · ↑ ↓ Navigate · Enter Edit · Esc / Backspace Back
                            </div>
                        </div>
                    </div>
                </div>

                <!-- VIEW 2: EDIT SELECTED LEDGER -->
                <div id="alterEditView" class="hidden" style="flex:1; min-height:0; display:flex; flex-direction:column; overflow:hidden;">
                    <div class="stock-header-row">
                        <div>
                            <h2 class="workspace-heading" id="alterEditHeading">Alter Ledger</h2>
                            <p class="workspace-subheading">Update account details, change group, or press Alt+D to delete</p>
                        </div>
                        <button type="button" class="btn-secondary" id="alterBackToListBtn">← Back to List [Esc]</button>
                    </div>

                    <div class="workspace-scroll-body">
                        <div class="tally-ledger-layout">
                            <!-- Left: Edit Form -->
                            <div class="card tally-form-card">
                                <div class="card-title-row">
                                    <h3>Edit Account Details</h3>
                                    <span class="card-subtitle"><kbd>Enter</kbd> next · <kbd>Ctrl+A</kbd> Save · <kbd>Alt+D</kbd> Delete</span>
                                </div>

                                <form id="alterLedgerForm" autocomplete="off">
                                    <div class="tally-field-row">
                                        <label for="alterName" id="alterNameLabel">Ledger / Kariger Name</label>
                                        <input type="text" id="alterName" placeholder="Enter name..." autocomplete="off">
                                    </div>

                                    <div class="tally-field-row">
                                        <label for="alterGroupInput">Under (Group)</label>
                                        <input type="text" id="alterGroupInput" placeholder="Type to filter or ↑ ↓" autocomplete="off">
                                    </div>

                                    <div class="tally-field-row hidden" id="alterGstRow">
                                        <label for="alterGst">GST No.</label>
                                        <input type="text" id="alterGst" placeholder="e.g. 24AAAAA0000A1Z5" maxlength="15" style="text-transform:uppercase;">
                                    </div>

                                    <div class="tally-field-row" id="alterMobileRow">
                                        <label for="alterMobile">Mobile No.</label>
                                        <input type="tel" id="alterMobile" placeholder="Enter mobile number" maxlength="15">
                                    </div>

                                    <div class="tally-field-row hidden" id="alterAddressRow">
                                        <label for="alterAddress">Address</label>
                                        <input type="text" id="alterAddress" placeholder="Enter full address / city">
                                    </div>

                                    <div class="tally-field-row hidden" id="alterAgentRow">
                                        <label for="alterAgentInput">Agent</label>
                                        <input type="text" id="alterAgentInput" placeholder="Select agent using ↑ ↓ or type..." autocomplete="off">
                                    </div>

                                    <div class="tally-form-actions" style="justify-content: space-between;">
                                        <button type="button" class="btn-secondary" id="alterDeleteBtn" style="border-color: var(--danger); color: var(--danger);">
                                            Delete [Alt+D]
                                        </button>
                                        <div style="display:flex; gap:10px;">
                                            <button type="button" class="btn-secondary" id="alterCancelEditBtn">Cancel [Esc]</button>
                                            <button type="button" class="btn-primary" id="alterSaveBtn">Update Ledger [Ctrl+A]</button>
                                        </div>
                                    </div>
                                </form>

                                <!-- Accept? / Delete? Confirmation Box -->
                                <div id="alterConfirmBox" class="tally-accept-box hidden" role="region" aria-label="Confirm action">
                                    <span class="tally-accept-question" id="alterConfirmQuestion">Accept?</span>
                                    <div class="tally-accept-btns">
                                        <button type="button" class="accept-choice-btn is-active" id="alterConfirmYesBtn">Yes [Y]</button>
                                        <button type="button" class="accept-choice-btn" id="alterConfirmNoBtn">No [N]</button>
                                    </div>
                                </div>
                            </div>

                            <!-- Right: Tally Group / Agent Selection Panel -->
                            <aside class="tally-side-panel" aria-label="Group or Agent List">
                                <div class="tally-side-header">
                                    <span id="alterSideTitle">List of Groups</span>
                                    <span class="tally-sub">↑ ↓ Select</span>
                                </div>
                                <div class="tally-side-list" id="alterSideContainer"></div>
                                <div class="tally-side-footer" id="alterSideHint">
                                    ↑ ↓ Select · Enter Confirm
                                </div>
                            </aside>
                        </div>
                    </div>
                </div>
            </div>
        `;
    },

    mount(context = {}) {
        this._onExit = typeof context.onExit === 'function' ? context.onExit : null;
        DB.init();

        this.mode = 'list';
        this.listIndex = 0;
        this.searchTerm = '';
        this.groupFilter = '';
        this.editingLedger = null;
        this.confirmMode = null;

        this.populateGroupFilter();
        this.showListView();
        this.bindEvents();
    },

    unmount() {
        if (this._keydownHandler) {
            document.removeEventListener('keydown', this._keydownHandler);
            this._keydownHandler = null;
        }
    },

    populateGroupFilter() {
        const select = document.getElementById('alterGroupFilter');
        if (!select) return;

        const groups = DB.getAll('ledgerGroups');
        const options = groups
            .map(g => `<option value="${Utils.escapeHtml(g.id)}">${Utils.escapeHtml(g.name)}</option>`)
            .join('');
        select.innerHTML = `<option value="">All Groups</option>${options}`;
        select.value = this.groupFilter;
    },

    getFilteredLedgers() {
        const all = DB.getAll('ledgers');
        const term = (this.searchTerm || '').trim().toLowerCase();

        return all.filter(item => {
            if (this.groupFilter && item.groupId !== this.groupFilter) return false;
            if (!term) return true;

            return (
                (item.name || '').toLowerCase().includes(term) ||
                (item.groupName || '').toLowerCase().includes(term) ||
                (item.mobile || '').toLowerCase().includes(term) ||
                (item.gst || '').toLowerCase().includes(term) ||
                (item.agent || '').toLowerCase().includes(term)
            );
        });
    },

    renderLedgerList() {
        const container = document.getElementById('alterLedgerList');
        const countEl = document.getElementById('alterListCount');
        const list = this.getFilteredLedgers();

        if (countEl) {
            countEl.textContent = `${list.length} ${list.length === 1 ? 'ledger' : 'ledgers'}`;
        }

        if (!container) return;

        if (list.length === 0) {
            container.innerHTML =
                '<div class="side-list-empty">No ledgers found. Create ledgers from Dashboard [1] first.</div>';
            return;
        }

        if (this.listIndex >= list.length) this.listIndex = 0;
        if (this.listIndex < 0) this.listIndex = list.length - 1;

        container.innerHTML = list
            .map((item, idx) => {
                const isSelected = idx === this.listIndex;
                const extra = [item.mobile, item.gst].filter(Boolean).join(' · ');
                return `
                    <button type="button"
                        class="side-list-item ${isSelected ? 'is-selected' : ''}"
                        data-alter-index="${idx}">
                        <span class="side-item-name">
                            ${Utils.escapeHtml(item.name)}
                            ${extra ? `<span style="opacity:0.75;font-size:12px;font-weight:400;margin-left:8px;">(${Utils.escapeHtml(extra)})</span>` : ''}
                        </span>
                        <span class="side-item-tag">${Utils.escapeHtml(item.groupName)}</span>
                    </button>
                `;
            })
            .join('');

        const activeEl = container.querySelector('.side-list-item.is-selected');
        if (activeEl) {
            activeEl.scrollIntoView({ block: 'nearest' });
        }
    },

    showListView() {
        this.mode = 'list';
        this.confirmMode = null;

        const selectView = document.getElementById('alterSelectView');
        const editView = document.getElementById('alterEditView');
        const confirmBox = document.getElementById('alterConfirmBox');

        if (selectView) selectView.classList.remove('hidden');
        if (editView) editView.classList.add('hidden');
        if (confirmBox) confirmBox.classList.add('hidden');

        this.renderLedgerList();

        setTimeout(() => {
            const searchInput = document.getElementById('alterSearchInput');
            if (searchInput) searchInput.focus();
        }, 25);
    },

    openLedgerForEdit(index) {
        const list = this.getFilteredLedgers();
        if (index < 0 || index >= list.length) return;

        const ledger = list[index];
        this.editingLedger = { ...ledger };
        this.mode = 'edit';
        this.confirmMode = null;

        const groups = DB.getAll('ledgerGroups');
        this.selectedGroup = groups.find(g => g.id === ledger.groupId) || groups[0] || null;
        this.selectedAgent = ledger.agent || 'Direct / No Agent';

        const selectView = document.getElementById('alterSelectView');
        const editView = document.getElementById('alterEditView');
        const headingEl = document.getElementById('alterEditHeading');

        if (selectView) selectView.classList.add('hidden');
        if (editView) editView.classList.remove('hidden');
        if (headingEl) headingEl.textContent = `Alter Ledger: ${ledger.name}`;

        const nameEl = document.getElementById('alterName');
        const groupEl = document.getElementById('alterGroupInput');
        const gstEl = document.getElementById('alterGst');
        const mobileEl = document.getElementById('alterMobile');
        const addressEl = document.getElementById('alterAddress');
        const agentEl = document.getElementById('alterAgentInput');
        const confirmBox = document.getElementById('alterConfirmBox');

        if (nameEl) nameEl.value = ledger.name || '';
        if (groupEl) groupEl.value = this.selectedGroup ? this.selectedGroup.name : (ledger.groupName || '');
        if (gstEl) gstEl.value = ledger.gst || '';
        if (mobileEl) mobileEl.value = ledger.mobile || '';
        if (addressEl) addressEl.value = ledger.address || '';
        if (agentEl) agentEl.value = this.selectedAgent;
        if (confirmBox) confirmBox.classList.add('hidden');

        this.applyGroupFields();
        this.switchSideMode('groups');

        setTimeout(() => {
            if (nameEl) {
                nameEl.focus();
                nameEl.select();
            }
        }, 25);
    },

    getFilteredSideItems() {
        const term = (this.sideFilterText || '').trim().toLowerCase();

        if (this.sideMode === 'agents') {
            const currentId = this.editingLedger ? this.editingLedger.id : null;
            const agentList = [
                { id: 'direct', name: 'Direct / No Agent', meta: 'No Agent' },
                ...DB.getAgents()
                    .filter(a => a.id !== currentId)
                    .map(a => ({
                        id: a.id,
                        name: a.name,
                        meta: a.mobile || 'Agent'
                    }))
            ];
            if (!term) return agentList;
            return agentList.filter(a => a.name.toLowerCase().includes(term));
        }

        const groups = DB.getAll('ledgerGroups');
        if (!term) return groups;
        return groups.filter(g =>
            g.name.toLowerCase().includes(term) ||
            (g.category || '').toLowerCase().includes(term)
        );
    },

    switchSideMode(mode) {
        this.sideMode = mode;
        this.sideFilterText = '';

        const titleEl = document.getElementById('alterSideTitle');
        const hintEl = document.getElementById('alterSideHint');

        if (mode === 'agents') {
            if (titleEl) titleEl.textContent = 'List of Agents';
            if (hintEl) hintEl.textContent = '↑ ↓ Select Agent · Enter Confirm';
            const items = this.getFilteredSideItems();
            const foundIdx = items.findIndex(i => i.name === this.selectedAgent);
            this.sideIndex = foundIdx >= 0 ? foundIdx : 0;
        } else {
            if (titleEl) titleEl.textContent = 'List of Groups';
            if (hintEl) hintEl.textContent = '↑ ↓ Select Group · Enter Confirm';
            const groups = DB.getAll('ledgerGroups');
            const foundIdx = this.selectedGroup
                ? groups.findIndex(g => g.id === this.selectedGroup.id)
                : 0;
            this.sideIndex = foundIdx >= 0 ? foundIdx : 0;
        }

        this.renderSideList();
    },

    renderSideList() {
        const container = document.getElementById('alterSideContainer');
        if (!container) return;

        const items = this.getFilteredSideItems();
        if (items.length === 0) {
            container.innerHTML = `<div class="side-list-empty">No matching ${this.sideMode} found.</div>`;
            return;
        }

        if (this.sideIndex >= items.length) this.sideIndex = 0;
        if (this.sideIndex < 0) this.sideIndex = items.length - 1;

        container.innerHTML = items
            .map((item, idx) => {
                const isActive = idx === this.sideIndex;
                const meta = this.sideMode === 'agents' ? item.meta : item.category;
                return `
                    <button type="button"
                        class="side-list-item ${isActive ? 'is-selected' : ''}"
                        data-alter-side-index="${idx}">
                        <span class="side-item-name">${Utils.escapeHtml(item.name)}</span>
                        <span class="side-item-tag">${Utils.escapeHtml(meta)}</span>
                    </button>
                `;
            })
            .join('');

        const activeEl = container.querySelector('.side-list-item.is-selected');
        if (activeEl) {
            activeEl.scrollIntoView({ block: 'nearest' });
        }
    },

    selectSideItem(index) {
        const items = this.getFilteredSideItems();
        if (index < 0 || index >= items.length) return;

        const chosen = items[index];
        this.sideIndex = index;

        if (this.sideMode === 'agents') {
            this.selectedAgent = chosen.name;
            const agentInput = document.getElementById('alterAgentInput');
            if (agentInput) agentInput.value = chosen.name;
            this.sideFilterText = '';
            this.renderSideList();
            this.openConfirm('save');
        } else {
            this.selectedGroup = chosen;
            const groupInput = document.getElementById('alterGroupInput');
            if (groupInput) groupInput.value = chosen.name;
            this.sideFilterText = '';
            this.applyGroupFields();
            this.renderSideList();
            this.focusFirstDynamicField();
        }
    },

    applyGroupFields() {
        const groups = DB.getAll('ledgerGroups');
        const group = this.selectedGroup || groups[0];
        if (!group) return;

        const nameLabel = document.getElementById('alterNameLabel');
        const groupInput = document.getElementById('alterGroupInput');
        const gstRow = document.getElementById('alterGstRow');
        const mobileRow = document.getElementById('alterMobileRow');
        const addressRow = document.getElementById('alterAddressRow');
        const agentRow = document.getElementById('alterAgentRow');
        const agentInput = document.getElementById('alterAgentInput');

        if (groupInput && document.activeElement !== groupInput) {
            groupInput.value = group.name;
        }

        const fieldType = group.fieldType || 'basic';

        if (nameLabel) {
            if (fieldType === 'firm') nameLabel.textContent = 'Firm Name';
            else if (fieldType === 'party') nameLabel.textContent = 'Party Name';
            else if (fieldType === 'gst_address') nameLabel.textContent = 'Jobworker / Party Name';
            else if (group.id === 'agent') nameLabel.textContent = 'Agent Name';
            else nameLabel.textContent = 'Ledger / Kariger Name';
        }

        const showGst = fieldType === 'gst_address' || fieldType === 'party' || fieldType === 'firm';
        const showAddress = fieldType === 'gst_address' || fieldType === 'party' || fieldType === 'firm';
        const showAgent = fieldType === 'party';

        if (gstRow) gstRow.classList.toggle('hidden', !showGst);
        if (mobileRow) mobileRow.classList.remove('hidden');
        if (addressRow) addressRow.classList.toggle('hidden', !showAddress);
        if (agentRow) agentRow.classList.toggle('hidden', !showAgent);

        if (showAgent && agentInput && !agentInput.value) {
            agentInput.value = this.selectedAgent || 'Direct / No Agent';
        }
    },

    getVisibleFieldOrder() {
        const order = ['alterName', 'alterGroupInput'];
        const fieldType = (this.selectedGroup && this.selectedGroup.fieldType) || 'basic';

        if (fieldType === 'gst_address' || fieldType === 'party' || fieldType === 'firm') {
            order.push('alterGst', 'alterMobile', 'alterAddress');
            if (fieldType === 'party') {
                order.push('alterAgentInput');
            }
        } else {
            order.push('alterMobile');
        }

        return order;
    },

    focusFirstDynamicField() {
        const fieldType = (this.selectedGroup && this.selectedGroup.fieldType) || 'basic';
        const targetId =
            fieldType === 'gst_address' || fieldType === 'party' || fieldType === 'firm'
                ? 'alterGst'
                : 'alterMobile';

        const el = document.getElementById(targetId);
        if (el) {
            el.focus();
            if (typeof el.select === 'function') el.select();
        }
    },

    focusNextField(currentId) {
        const order = this.getVisibleFieldOrder();
        const idx = order.indexOf(currentId);
        if (idx === -1) return;

        if (idx < order.length - 1) {
            const nextEl = document.getElementById(order[idx + 1]);
            if (nextEl) {
                nextEl.focus();
                if (typeof nextEl.select === 'function') nextEl.select();
            }
        } else {
            this.openConfirm('save');
        }
    },

    openConfirm(type = 'save') {
        if (type === 'save') {
            const nameEl = document.getElementById('alterName');
            if (!nameEl || !nameEl.value.trim()) {
                Toast.error('Please enter Name');
                if (nameEl) nameEl.focus();
                return;
            }
        }

        this.confirmMode = type;
        this.confirmChoice = type === 'delete' ? 'no' : 'yes';

        const box = document.getElementById('alterConfirmBox');
        const questionEl = document.getElementById('alterConfirmQuestion');

        if (questionEl) {
            questionEl.textContent = type === 'delete' ? 'Delete this Ledger?' : 'Save Changes?';
            questionEl.style.color = type === 'delete' ? 'var(--danger)' : 'var(--wine-deep)';
        }

        if (box) {
            box.classList.remove('hidden');
            this.updateConfirmButtons();
            const targetBtn = document.getElementById(
                this.confirmChoice === 'yes' ? 'alterConfirmYesBtn' : 'alterConfirmNoBtn'
            );
            if (targetBtn) targetBtn.focus();
        }
    },

    closeConfirm(refocusId = 'alterName') {
        this.confirmMode = null;
        const box = document.getElementById('alterConfirmBox');
        if (box) box.classList.add('hidden');
        const target = document.getElementById(refocusId);
        if (target) target.focus();
    },

    updateConfirmButtons() {
        const yesBtn = document.getElementById('alterConfirmYesBtn');
        const noBtn = document.getElementById('alterConfirmNoBtn');

        if (yesBtn) yesBtn.classList.toggle('is-active', this.confirmChoice === 'yes');
        if (noBtn) noBtn.classList.toggle('is-active', this.confirmChoice === 'no');
    },

    commitUpdateLedger() {
        if (!this.editingLedger) return false;

        const nameEl = document.getElementById('alterName');
        const gstEl = document.getElementById('alterGst');
        const mobileEl = document.getElementById('alterMobile');
        const addressEl = document.getElementById('alterAddress');
        const agentEl = document.getElementById('alterAgentInput');

        const group = this.selectedGroup || DB.getAll('ledgerGroups')[0];
        const cleanName = nameEl ? nameEl.value.trim() : '';

        if (!cleanName) {
            Toast.error('Please enter Name');
            this.closeConfirm('alterName');
            return false;
        }

        const duplicate = DB.getAll('ledgers').some(
            l =>
                l.id !== this.editingLedger.id &&
                l.groupId === group.id &&
                l.name.toLowerCase() === cleanName.toLowerCase()
        );
        if (duplicate) {
            Toast.warning(`"${cleanName}" already exists under ${group.name}`);
            this.closeConfirm('alterName');
            return false;
        }

        const fieldType = group.fieldType || 'basic';
        const showGstAddr = fieldType === 'gst_address' || fieldType === 'party' || fieldType === 'firm';
        const showAgent = fieldType === 'party';

        DB.update('ledgers', this.editingLedger.id, {
            name: cleanName,
            groupId: group.id,
            groupName: group.name,
            fieldType,
            gst: showGstAddr && gstEl ? gstEl.value.trim().toUpperCase() : '',
            mobile: mobileEl ? mobileEl.value.trim() : '',
            address: showGstAddr && addressEl ? addressEl.value.trim() : '',
            agent: showAgent && agentEl ? (agentEl.value.trim() || 'Direct / No Agent') : ''
        });

        Toast.success(`Ledger "${cleanName}" updated`);
        this.editingLedger = null;
        this.showListView();
        return true;
    },

    commitDeleteLedger() {
        if (!this.editingLedger) return false;

        const removed = DB.remove('ledgers', this.editingLedger.id);
        if (removed) {
            Toast.info(`Ledger "${removed.name}" deleted`);
        }

        this.editingLedger = null;
        this.showListView();
        return true;
    },

    bindEvents() {
        const backToDashBtn = document.getElementById('alterBackToDashBtn');
        const searchInput = document.getElementById('alterSearchInput');
        const groupFilterSelect = document.getElementById('alterGroupFilter');
        const ledgerListContainer = document.getElementById('alterLedgerList');

        const editForm = document.getElementById('alterLedgerForm');
        const backToListBtn = document.getElementById('alterBackToListBtn');
        const cancelEditBtn = document.getElementById('alterCancelEditBtn');
        const saveBtn = document.getElementById('alterSaveBtn');
        const deleteBtn = document.getElementById('alterDeleteBtn');

        const nameInput = document.getElementById('alterName');
        const groupInput = document.getElementById('alterGroupInput');
        const gstInput = document.getElementById('alterGst');
        const mobileInput = document.getElementById('alterMobile');
        const addressInput = document.getElementById('alterAddress');
        const agentInput = document.getElementById('alterAgentInput');

        const sideContainer = document.getElementById('alterSideContainer');
        const confirmBox = document.getElementById('alterConfirmBox');
        const confirmYesBtn = document.getElementById('alterConfirmYesBtn');
        const confirmNoBtn = document.getElementById('alterConfirmNoBtn');

        if (editForm) {
            editForm.addEventListener('submit', (e) => e.preventDefault());
        }

        if (backToDashBtn) {
            backToDashBtn.addEventListener('click', () => {
                if (this._onExit) this._onExit();
            });
        }

        if (backToListBtn) backToListBtn.addEventListener('click', () => this.showListView());
        if (cancelEditBtn) cancelEditBtn.addEventListener('click', () => this.showListView());

        if (searchInput) {
            searchInput.addEventListener('input', () => {
                this.searchTerm = searchInput.value;
                this.listIndex = 0;
                this.renderLedgerList();
            });

            searchInput.addEventListener('keydown', (e) => {
                if (e.key === 'ArrowDown') {
                    e.preventDefault();
                    const len = this.getFilteredLedgers().length;
                    if (len > 0) {
                        this.listIndex = (this.listIndex + 1) % len;
                        this.renderLedgerList();
                    }
                } else if (e.key === 'ArrowUp') {
                    e.preventDefault();
                    const len = this.getFilteredLedgers().length;
                    if (len > 0) {
                        this.listIndex = (this.listIndex - 1 + len) % len;
                        this.renderLedgerList();
                    }
                } else if (e.key === 'Enter') {
                    e.preventDefault();
                    this.openLedgerForEdit(this.listIndex);
                }
            });
        }

        if (groupFilterSelect) {
            groupFilterSelect.addEventListener('change', () => {
                this.groupFilter = groupFilterSelect.value;
                this.listIndex = 0;
                this.renderLedgerList();
            });
        }

        if (ledgerListContainer) {
            ledgerListContainer.addEventListener('click', (e) => {
                const rowBtn = e.target.closest('[data-alter-index]');
                if (!rowBtn) return;
                const idx = parseInt(rowBtn.dataset.alterIndex, 10);
                if (!isNaN(idx)) {
                    this.openLedgerForEdit(idx);
                }
            });
        }

        [
            { el: nameInput, id: 'alterName' },
            { el: gstInput, id: 'alterGst' },
            { el: mobileInput, id: 'alterMobile' },
            { el: addressInput, id: 'alterAddress' }
        ].forEach(({ el, id }) => {
            if (!el) return;
            el.addEventListener('keydown', (e) => {
                if (e.key === 'Enter') {
                    e.preventDefault();
                    this.focusNextField(id);
                }
            });
        });

        if (groupInput) {
            groupInput.addEventListener('focus', () => {
                this.switchSideMode('groups');
                groupInput.select();
            });

            groupInput.addEventListener('input', () => {
                this.sideFilterText = groupInput.value;
                this.sideIndex = 0;
                this.renderSideList();
            });

            groupInput.addEventListener('blur', () => {
                setTimeout(() => {
                    if (this.selectedGroup && document.activeElement !== groupInput) {
                        groupInput.value = this.selectedGroup.name;
                    }
                }, 120);
            });

            groupInput.addEventListener('keydown', (e) => {
                if (e.key === 'ArrowDown') {
                    e.preventDefault();
                    const len = this.getFilteredSideItems().length;
                    if (len > 0) {
                        this.sideIndex = (this.sideIndex + 1) % len;
                        this.renderSideList();
                    }
                } else if (e.key === 'ArrowUp') {
                    e.preventDefault();
                    const len = this.getFilteredSideItems().length;
                    if (len > 0) {
                        this.sideIndex = (this.sideIndex - 1 + len) % len;
                        this.renderSideList();
                    }
                } else if (e.key === 'Enter') {
                    e.preventDefault();
                    this.selectSideItem(this.sideIndex);
                }
            });
        }

        if (agentInput) {
            agentInput.addEventListener('focus', () => {
                this.switchSideMode('agents');
                agentInput.select();
            });

            agentInput.addEventListener('input', () => {
                this.sideFilterText = agentInput.value;
                this.sideIndex = 0;
                this.renderSideList();
            });

            agentInput.addEventListener('blur', () => {
                setTimeout(() => {
                    if (document.activeElement !== agentInput) {
                        agentInput.value = this.selectedAgent || 'Direct / No Agent';
                    }
                }, 120);
            });

            agentInput.addEventListener('keydown', (e) => {
                if (e.key === 'ArrowDown') {
                    e.preventDefault();
                    const len = this.getFilteredSideItems().length;
                    if (len > 0) {
                        this.sideIndex = (this.sideIndex + 1) % len;
                        this.renderSideList();
                    }
                } else if (e.key === 'ArrowUp') {
                    e.preventDefault();
                    const len = this.getFilteredSideItems().length;
                    if (len > 0) {
                        this.sideIndex = (this.sideIndex - 1 + len) % len;
                        this.renderSideList();
                    }
                } else if (e.key === 'Enter') {
                    e.preventDefault();
                    this.selectSideItem(this.sideIndex);
                }
            });
        }

        if (sideContainer) {
            sideContainer.addEventListener('mousedown', (e) => {
                const itemBtn = e.target.closest('[data-alter-side-index]');
                if (!itemBtn) return;
                e.preventDefault();
                const idx = parseInt(itemBtn.dataset.alterSideIndex, 10);
                if (!isNaN(idx)) {
                    this.selectSideItem(idx);
                }
            });
        }

        if (saveBtn) saveBtn.addEventListener('click', () => this.openConfirm('save'));
        if (deleteBtn) deleteBtn.addEventListener('click', () => this.openConfirm('delete'));

        const executeConfirmYes = () => {
            if (this.confirmMode === 'delete') {
                this.commitDeleteLedger();
            } else {
                this.commitUpdateLedger();
            }
        };

        if (confirmYesBtn) confirmYesBtn.addEventListener('click', executeConfirmYes);
        if (confirmNoBtn) confirmNoBtn.addEventListener('click', () => this.closeConfirm('alterName'));

        if (confirmBox) {
            confirmBox.addEventListener('keydown', (e) => {
                const k = (e.key || '').toLowerCase();
                if (k === 'y') {
                    e.preventDefault();
                    executeConfirmYes();
                } else if (k === 'n' || e.key === 'Escape' || e.key === 'Backspace') {
                    e.preventDefault();
                    e.stopPropagation();
                    this.closeConfirm('alterName');
                } else if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
                    e.preventDefault();
                    this.confirmChoice = this.confirmChoice === 'yes' ? 'no' : 'yes';
                    this.updateConfirmButtons();
                    const btn = document.getElementById(
                        this.confirmChoice === 'yes' ? 'alterConfirmYesBtn' : 'alterConfirmNoBtn'
                    );
                    if (btn) btn.focus();
                } else if (e.key === 'Enter') {
                    e.preventDefault();
                    if (this.confirmChoice === 'yes') {
                        executeConfirmYes();
                    } else {
                        this.closeConfirm('alterName');
                    }
                }
            });
        }

        this._keydownHandler = (e) => {
            if (this.mode === 'edit') {
                if (e.altKey && (e.key || '').toLowerCase() === 'd') {
                    e.preventDefault();
                    this.openConfirm('delete');
                    return;
                }

                if (e.ctrlKey && !e.shiftKey && !e.altKey && (e.key || '').toLowerCase() === 'a') {
                    e.preventDefault();
                    this.openConfirm('save');
                    return;
                }

                const isGoBack =
                    e.key === 'Escape' ||
                    (e.key === 'Backspace' && !Utils.isEditableInput(e.target));

                if (isGoBack) {
                    e.preventDefault();
                    if (this.confirmMode) {
                        this.closeConfirm('alterName');
                    } else {
                        this.showListView();
                    }
                    return;
                }
            } else {
                const isGoBack =
                    e.key === 'Escape' ||
                    (e.key === 'Backspace' && !Utils.isEditableInput(e.target));

                if (isGoBack) {
                    e.preventDefault();
                    if (this._onExit) this._onExit();
                    return;
                }

                const searchFocused = document.activeElement === searchInput;
                const selectFocused = document.activeElement === groupFilterSelect;
                if (!searchFocused && !selectFocused) {
                    if (e.key === 'ArrowDown') {
                        e.preventDefault();
                        const len = this.getFilteredLedgers().length;
                        if (len > 0) {
                            this.listIndex = (this.listIndex + 1) % len;
                            this.renderLedgerList();
                        }
                    } else if (e.key === 'ArrowUp') {
                        e.preventDefault();
                        const len = this.getFilteredLedgers().length;
                        if (len > 0) {
                            this.listIndex = (this.listIndex - 1 + len) % len;
                            this.renderLedgerList();
                        }
                    } else if (e.key === 'Enter') {
                        e.preventDefault();
                        this.openLedgerForEdit(this.listIndex);
                    }
                }
            }
        };

        document.addEventListener('keydown', this._keydownHandler);
    }
};
