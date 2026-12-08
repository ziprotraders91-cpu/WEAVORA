import { DB } from '../db.js';
import { Utils } from '../utils.js';
import { Toast } from '../toast.js';

/**
 * Create Ledger Module [1]
 * Self-contained Tally-style Ledger Creation with 100% Keyboard Navigation
 */
export const CreateLedgerModule = {
    selectedGroup: null,
    selectedAgent: 'Direct / No Agent',
    sideMode: 'groups', // 'groups' | 'agents'
    sideIndex: 0,
    filterText: '',
    acceptChoice: 'yes',
    _onExit: null,
    _keydownHandler: null,

    render() {
        return `
            <div class="workspace-container workspace-container--fixed" id="createLedgerScreen">
                <div class="stock-header-row">
                    <div>
                        <h2 class="workspace-heading">Ledger Creation</h2>
                        <p class="workspace-subheading">Create Jobworker, Swarovski, Party, Agent, or Firm accounts — Keyboard First</p>
                    </div>
                    <button type="button" class="btn-secondary" id="ledgerBackToDashBtn">← Dashboard [Esc]</button>
                </div>

                <div class="workspace-scroll-body">
                    <div class="tally-ledger-layout">
                        <!-- Left: Tally Form Card -->
                        <div class="card tally-form-card">
                            <div class="card-title-row">
                                <h3>Account Details</h3>
                                <span class="card-subtitle">Press <kbd>Enter</kbd> next field · <kbd>Alt+C</kbd> New Group</span>
                            </div>

                            <form id="ledgerForm" autocomplete="off">
                                <div class="tally-field-row">
                                    <label for="ledgerName" id="ledgerNameLabel">Ledger / Kariger Name</label>
                                    <input type="text" id="ledgerName" placeholder="Enter name..." autocomplete="off">
                                </div>

                                <div class="tally-field-row">
                                    <label for="ledgerGroupInput">Under (Group)</label>
                                    <div class="tally-group-input-wrap">
                                        <input type="text" id="ledgerGroupInput" placeholder="Type to search or use ↑ ↓" autocomplete="off">
                                        <span class="tally-inline-hint">[+] New Group</span>
                                    </div>
                                </div>

                                <div class="tally-field-row hidden" id="ledgerGstRow">
                                    <label for="ledgerGst">GST No.</label>
                                    <input type="text" id="ledgerGst" placeholder="e.g. 24AAAAA0000A1Z5" maxlength="15" style="text-transform:uppercase;">
                                </div>

                                <div class="tally-field-row" id="ledgerMobileRow">
                                    <label for="ledgerMobile">Mobile No.</label>
                                    <input type="tel" id="ledgerMobile" placeholder="Enter 10-digit mobile number" maxlength="15">
                                </div>

                                <div class="tally-field-row hidden" id="ledgerAddressRow">
                                    <label for="ledgerAddress">Address</label>
                                    <input type="text" id="ledgerAddress" placeholder="Enter full address / city">
                                </div>

                                <div class="tally-field-row hidden" id="ledgerAgentRow">
                                    <label for="ledgerAgentInput">Agent</label>
                                    <input type="text" id="ledgerAgentInput" placeholder="Select agent using ↑ ↓ or type..." autocomplete="off">
                                </div>

                                <div class="tally-form-actions">
                                    <button type="button" class="btn-secondary" id="ledgerResetBtn">Clear</button>
                                    <button type="button" class="btn-primary" id="ledgerSaveBtn">Save Ledger [Ctrl+A]</button>
                                </div>
                            </form>

                            <!-- Tally Accept? Yes / No Bar -->
                            <div id="ledgerAcceptBox" class="tally-accept-box hidden" role="region" aria-label="Confirm save">
                                <span class="tally-accept-question">Accept?</span>
                                <div class="tally-accept-btns">
                                    <button type="button" class="accept-choice-btn is-active" id="ledgerAcceptYesBtn">Yes [Y]</button>
                                    <button type="button" class="accept-choice-btn" id="ledgerAcceptNoBtn">No [N]</button>
                                </div>
                            </div>
                        </div>

                        <!-- Right: Tally Side Panel (List of Groups / List of Agents) -->
                        <aside class="tally-side-panel" aria-label="Tally Selection List">
                            <div class="tally-side-header">
                                <span id="sideListTitle">List of Groups</span>
                                <button type="button" class="side-add-btn" id="openAddGroupBtn" title="Create New Group [Alt+C or +]">
                                    + Group
                                </button>
                            </div>
                            <div class="tally-side-list" id="sideListContainer"></div>
                            <div class="tally-side-footer" id="sideListHint">
                                ↑ ↓ Select · Enter Confirm · [+] New Group
                            </div>
                        </aside>
                    </div>

                    <!-- Group-wise Count Bar -->
                    <div class="card">
                        <div class="card-title-row">
                            <h3>Ledgers by Group</h3>
                            <span class="card-subtitle">Jobworkers go to Job Work [3] · Parties go to Party Register [A] · Edit in Alter Ledger [2]</span>
                        </div>
                        <div class="badge-row" id="ledgerGroupSummaryBadges"></div>
                    </div>
                </div>
            </div>

            <!-- Add New Group Modal -->
            <div id="addGroupModal" class="modal-backdrop hidden" role="dialog" aria-modal="true" aria-labelledby="addGroupModalTitle">
                <div class="modal-dialog modal-dialog--sm">
                    <div class="modal-header">
                        <h3 id="addGroupModalTitle">Create Ledger Group</h3>
                        <span class="tally-sub-pill">Jobwork Group</span>
                    </div>
                    <form id="addGroupForm" autocomplete="off">
                        <div class="modal-body-field">
                            <label for="newGroupName">New Group Name</label>
                            <input type="text" id="newGroupName" placeholder="e.g. Dyeing, Zari, Handwork" autocomplete="off">
                            <p class="modal-field-note">Uses standard Name &amp; Mobile fields (same as Cutting / Calender).</p>
                        </div>
                        <div class="modal-actions-row">
                            <button type="button" class="btn-secondary" id="cancelNewGroupBtn">Cancel [Esc]</button>
                            <button type="submit" class="btn-primary" id="saveNewGroupBtn">Create Group [Enter]</button>
                        </div>
                    </form>
                </div>
            </div>
        `;
    },

    mount(context = {}) {
        this._onExit = typeof context.onExit === 'function' ? context.onExit : null;
        DB.init();

        const groups = DB.getAll('ledgerGroups');
        if (!this.selectedGroup || !groups.some(g => g.id === this.selectedGroup.id)) {
            this.selectedGroup = groups[0] || null;
        }

        this.selectedAgent = 'Direct / No Agent';
        this.filterText = '';
        this.sideMode = 'groups';

        this.applyGroupFields();
        this.switchSideMode('groups');
        this.renderGroupSummary();
        this.bindEvents();

        setTimeout(() => {
            const nameInput = document.getElementById('ledgerName');
            if (nameInput) nameInput.focus();
        }, 30);
    },

    unmount() {
        if (this._keydownHandler) {
            document.removeEventListener('keydown', this._keydownHandler);
            this._keydownHandler = null;
        }
    },

    getFilteredSideItems() {
        const term = (this.filterText || '').trim().toLowerCase();

        if (this.sideMode === 'agents') {
            const agentList = [
                { id: 'direct', name: 'Direct / No Agent', meta: 'No Agent' },
                ...DB.getAgents().map(a => ({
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
        this.filterText = '';

        const titleEl = document.getElementById('sideListTitle');
        const addBtn = document.getElementById('openAddGroupBtn');
        const hintEl = document.getElementById('sideListHint');

        if (mode === 'agents') {
            if (titleEl) titleEl.textContent = 'List of Agents';
            if (addBtn) addBtn.classList.add('hidden');
            if (hintEl) hintEl.textContent = '↑ ↓ Select Agent · Enter Confirm';
            const items = this.getFilteredSideItems();
            const foundIdx = items.findIndex(i => i.name === this.selectedAgent);
            this.sideIndex = foundIdx >= 0 ? foundIdx : 0;
        } else {
            if (titleEl) titleEl.textContent = 'List of Groups';
            if (addBtn) addBtn.classList.remove('hidden');
            if (hintEl) hintEl.textContent = '↑ ↓ Select · Enter Confirm · [+] New Group';
            const groups = DB.getAll('ledgerGroups');
            const foundIdx = this.selectedGroup
                ? groups.findIndex(g => g.id === this.selectedGroup.id)
                : 0;
            this.sideIndex = foundIdx >= 0 ? foundIdx : 0;
        }

        this.renderSideList();
    },

    renderSideList() {
        const container = document.getElementById('sideListContainer');
        if (!container) return;

        const items = this.getFilteredSideItems();
        if (items.length === 0) {
            container.innerHTML = `<div class="side-list-empty">No matching ${this.sideMode === 'agents' ? 'agents' : 'groups'} found.</div>`;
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
                        data-side-index="${idx}">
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
            const agentInput = document.getElementById('ledgerAgentInput');
            if (agentInput) agentInput.value = chosen.name;
            this.filterText = '';
            this.renderSideList();
            this.openAcceptPrompt();
        } else {
            this.selectedGroup = chosen;
            const groupInput = document.getElementById('ledgerGroupInput');
            if (groupInput) groupInput.value = chosen.name;
            this.filterText = '';
            this.applyGroupFields();
            this.renderSideList();
            this.focusFirstDynamicField();
        }
    },

    applyGroupFields() {
        const groups = DB.getAll('ledgerGroups');
        const group = this.selectedGroup || groups[0];
        if (!group) return;

        const nameLabel = document.getElementById('ledgerNameLabel');
        const groupInput = document.getElementById('ledgerGroupInput');
        const gstRow = document.getElementById('ledgerGstRow');
        const mobileRow = document.getElementById('ledgerMobileRow');
        const addressRow = document.getElementById('ledgerAddressRow');
        const agentRow = document.getElementById('ledgerAgentRow');
        const agentInput = document.getElementById('ledgerAgentInput');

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
        const order = ['ledgerName', 'ledgerGroupInput'];
        const fieldType = (this.selectedGroup && this.selectedGroup.fieldType) || 'basic';

        if (fieldType === 'gst_address' || fieldType === 'party' || fieldType === 'firm') {
            order.push('ledgerGst', 'ledgerMobile', 'ledgerAddress');
            if (fieldType === 'party') {
                order.push('ledgerAgentInput');
            }
        } else {
            order.push('ledgerMobile');
        }

        return order;
    },

    focusFirstDynamicField() {
        const fieldType = (this.selectedGroup && this.selectedGroup.fieldType) || 'basic';
        const targetId =
            fieldType === 'gst_address' || fieldType === 'party' || fieldType === 'firm'
                ? 'ledgerGst'
                : 'ledgerMobile';

        const el = document.getElementById(targetId);
        if (el) el.focus();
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
            this.openAcceptPrompt();
        }
    },

    openAcceptPrompt() {
        const nameEl = document.getElementById('ledgerName');
        const cleanName = nameEl ? nameEl.value.trim() : '';

        if (!cleanName) {
            Toast.error('Please enter Name first');
            if (nameEl) nameEl.focus();
            return;
        }

        const box = document.getElementById('ledgerAcceptBox');
        if (box) {
            box.classList.remove('hidden');
            this.acceptChoice = 'yes';
            this.updateAcceptButtons();
            const yesBtn = document.getElementById('ledgerAcceptYesBtn');
            if (yesBtn) yesBtn.focus();
        }
    },

    closeAcceptPrompt(refocusId = 'ledgerName') {
        const box = document.getElementById('ledgerAcceptBox');
        if (box) box.classList.add('hidden');
        const target = document.getElementById(refocusId);
        if (target) target.focus();
    },

    updateAcceptButtons() {
        const yesBtn = document.getElementById('ledgerAcceptYesBtn');
        const noBtn = document.getElementById('ledgerAcceptNoBtn');

        if (yesBtn) yesBtn.classList.toggle('is-active', this.acceptChoice === 'yes');
        if (noBtn) noBtn.classList.toggle('is-active', this.acceptChoice === 'no');
    },

    commitSaveLedger() {
        const nameEl = document.getElementById('ledgerName');
        const gstEl = document.getElementById('ledgerGst');
        const mobileEl = document.getElementById('ledgerMobile');
        const addressEl = document.getElementById('ledgerAddress');
        const agentEl = document.getElementById('ledgerAgentInput');

        const groups = DB.getAll('ledgerGroups');
        const group = this.selectedGroup || groups[0];
        const cleanName = nameEl ? nameEl.value.trim() : '';

        if (!cleanName) {
            Toast.error('Please enter Name');
            this.closeAcceptPrompt('ledgerName');
            return false;
        }

        const duplicate = DB.getAll('ledgers').some(
            l => l.groupId === group.id && l.name.toLowerCase() === cleanName.toLowerCase()
        );
        if (duplicate) {
            Toast.warning(`"${cleanName}" already exists under ${group.name}`);
            this.closeAcceptPrompt('ledgerName');
            return false;
        }

        const fieldType = group.fieldType || 'basic';
        const showGstAddr = fieldType === 'gst_address' || fieldType === 'party' || fieldType === 'firm';
        const showAgent = fieldType === 'party';

        const entry = {
            id: `ldg_${Date.now()}`,
            name: cleanName,
            groupId: group.id,
            groupName: group.name,
            fieldType,
            gst: showGstAddr && gstEl ? gstEl.value.trim().toUpperCase() : '',
            mobile: mobileEl ? mobileEl.value.trim() : '',
            address: showGstAddr && addressEl ? addressEl.value.trim() : '',
            agent: showAgent && agentEl ? (agentEl.value.trim() || 'Direct / No Agent') : '',
            createdAt: new Date().toISOString()
        };

        DB.add('ledgers', entry);

        Toast.success(`Ledger "${entry.name}" added to ${entry.groupName}`);
        this.resetForm(true);
        this.renderGroupSummary();
        this.switchSideMode('groups');
        return true;
    },

    resetForm(focusName = true) {
        const nameEl = document.getElementById('ledgerName');
        const gstEl = document.getElementById('ledgerGst');
        const mobileEl = document.getElementById('ledgerMobile');
        const addressEl = document.getElementById('ledgerAddress');
        const agentEl = document.getElementById('ledgerAgentInput');
        const acceptBox = document.getElementById('ledgerAcceptBox');

        if (nameEl) nameEl.value = '';
        if (gstEl) gstEl.value = '';
        if (mobileEl) mobileEl.value = '';
        if (addressEl) addressEl.value = '';
        if (agentEl) agentEl.value = 'Direct / No Agent';
        if (acceptBox) acceptBox.classList.add('hidden');

        this.selectedAgent = 'Direct / No Agent';
        this.filterText = '';

        if (focusName && nameEl) {
            nameEl.focus();
        }
    },

    openAddGroupModal() {
        const modal = document.getElementById('addGroupModal');
        const input = document.getElementById('newGroupName');
        console.log('[CreateGroup] Opening Add Group modal', { modalFound: Boolean(modal), inputFound: Boolean(input) });

        if (!modal) {
            console.error('[CreateGroup] #addGroupModal not found in DOM');
            Toast.error('Group modal not found');
            return;
        }

        modal.classList.remove('hidden');
        if (input) {
            input.value = '';
            setTimeout(() => input.focus(), 20);
        }
    },

    closeAddGroupModal(refocusGroup = true) {
        const modal = document.getElementById('addGroupModal');
        if (modal) modal.classList.add('hidden');
        if (refocusGroup) {
            const groupInput = document.getElementById('ledgerGroupInput');
            if (groupInput) groupInput.focus();
        }
    },

    createCustomGroup(groupName) {
        try {
            const cleanName = String(groupName || '').trim();
            console.log('[CreateGroup] Attempting to create group:', cleanName);

            if (!cleanName) {
                Toast.error('Please enter group name');
                document.getElementById('newGroupName')?.focus();
                return false;
            }

            DB.init();
            const groups = DB.getAll('ledgerGroups');
            const exists = groups.some(g => (g.name || '').trim().toLowerCase() === cleanName.toLowerCase());
            if (exists) {
                Toast.warning(`Group "${cleanName}" already exists`);
                document.getElementById('newGroupName')?.select();
                return false;
            }

            const baseSlug = cleanName.toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_+|_+$/g, '') || 'custom';
            const slug = `${baseSlug}_${Date.now()}`;
            const newGroup = {
                id: slug,
                name: cleanName,
                category: 'Jobwork (Custom)',
                fieldType: 'basic',
                outstation: false,
                isDefault: false
            };

            const added = DB.add('ledgerGroups', newGroup);
            const savedOk = added && DB.save('ledgerGroups');

            if (!savedOk) {
                console.error('[CreateGroup] Failed to persist new group to DB/localStorage', { added, newGroup });
                Toast.error('Failed to save new group. Check storage permissions.');
                return false;
            }

            console.log('[CreateGroup] Saved successfully:', newGroup, 'Total groups:', DB.getAll('ledgerGroups').length);

            this.selectedGroup = newGroup;
            this.filterText = '';

            const groupInput = document.getElementById('ledgerGroupInput');
            if (groupInput) groupInput.value = newGroup.name;

            this.closeAddGroupModal(false);
            this.switchSideMode('groups');
            this.applyGroupFields();
            this.renderGroupSummary();
            this.focusFirstDynamicField();

            Toast.success(`Group "${newGroup.name}" created`);
            return true;
        } catch (err) {
            console.error('[CreateGroup] Unexpected error:', err);
            Toast.error(`Group error: ${err.message}`);
            return false;
        }
    },

    renderGroupSummary() {
        const container = document.getElementById('ledgerGroupSummaryBadges');
        if (!container) return;

        const groups = DB.getAll('ledgerGroups');
        const counts = DB.getLedgerCountsByGroup();
        const total = DB.getAll('ledgers').length;

        const groupBadges = groups
            .map(g => {
                const count = counts[g.id] || 0;
                return `<span class="badge badge-champagne">${Utils.escapeHtml(g.name)}: ${count}</span>`;
            })
            .join('');

        container.innerHTML = `${groupBadges}<span class="badge badge-wine">Total: ${total}</span>`;
    },

    bindEvents() {
        const nameInput = document.getElementById('ledgerName');
        const groupInput = document.getElementById('ledgerGroupInput');
        const gstInput = document.getElementById('ledgerGst');
        const mobileInput = document.getElementById('ledgerMobile');
        const addressInput = document.getElementById('ledgerAddress');
        const agentInput = document.getElementById('ledgerAgentInput');

        const ledgerForm = document.getElementById('ledgerForm');
        const saveBtn = document.getElementById('ledgerSaveBtn');
        const resetBtn = document.getElementById('ledgerResetBtn');
        const acceptYesBtn = document.getElementById('ledgerAcceptYesBtn');
        const acceptNoBtn = document.getElementById('ledgerAcceptNoBtn');
        const acceptBox = document.getElementById('ledgerAcceptBox');

        const sideContainer = document.getElementById('sideListContainer');
        const openAddGroupBtn = document.getElementById('openAddGroupBtn');
        const addGroupModal = document.getElementById('addGroupModal');
        const addGroupForm = document.getElementById('addGroupForm');
        const newGroupNameInput = document.getElementById('newGroupName');
        const cancelNewGroupBtn = document.getElementById('cancelNewGroupBtn');
        const backBtn = document.getElementById('ledgerBackToDashBtn');

        if (ledgerForm) {
            ledgerForm.addEventListener('submit', (e) => e.preventDefault());
        }

        if (backBtn) {
            backBtn.addEventListener('click', () => {
                if (this._onExit) this._onExit();
            });
        }

        [
            { el: nameInput, id: 'ledgerName' },
            { el: gstInput, id: 'ledgerGst' },
            { el: mobileInput, id: 'ledgerMobile' },
            { el: addressInput, id: 'ledgerAddress' }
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
                this.filterText = groupInput.value;
                this.sideIndex = 0;
                this.renderSideList();
            });

            groupInput.addEventListener('blur', () => {
                setTimeout(() => {
                    const modal = document.getElementById('addGroupModal');
                    const isModalOpen = modal && !modal.classList.contains('hidden');
                    if (!isModalOpen && this.selectedGroup && document.activeElement !== groupInput) {
                        groupInput.value = this.selectedGroup.name;
                    }
                }, 120);
            });

            groupInput.addEventListener('keydown', (e) => {
                if (e.key === '+' || e.code === 'NumpadAdd' || (e.shiftKey && e.key === '=')) {
                    e.preventDefault();
                    this.openAddGroupModal();
                    return;
                }

                if (e.key === 'ArrowDown') {
                    e.preventDefault();
                    const len = this.getFilteredSideItems().length;
                    if (len > 0) {
                        this.sideIndex = (this.sideIndex + 1) % len;
                        this.renderSideList();
                    }
                    return;
                }

                if (e.key === 'ArrowUp') {
                    e.preventDefault();
                    const len = this.getFilteredSideItems().length;
                    if (len > 0) {
                        this.sideIndex = (this.sideIndex - 1 + len) % len;
                        this.renderSideList();
                    }
                    return;
                }

                if (e.key === 'Enter') {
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
                this.filterText = agentInput.value;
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
                    return;
                }

                if (e.key === 'ArrowUp') {
                    e.preventDefault();
                    const len = this.getFilteredSideItems().length;
                    if (len > 0) {
                        this.sideIndex = (this.sideIndex - 1 + len) % len;
                        this.renderSideList();
                    }
                    return;
                }

                if (e.key === 'Enter') {
                    e.preventDefault();
                    this.selectSideItem(this.sideIndex);
                }
            });
        }

        if (sideContainer) {
            sideContainer.addEventListener('mousedown', (e) => {
                const itemBtn = e.target.closest('[data-side-index]');
                if (!itemBtn) return;
                e.preventDefault();
                const idx = parseInt(itemBtn.dataset.sideIndex, 10);
                if (!isNaN(idx)) {
                    this.selectSideItem(idx);
                }
            });
        }

        if (saveBtn) saveBtn.addEventListener('click', () => this.openAcceptPrompt());
        if (resetBtn) resetBtn.addEventListener('click', () => this.resetForm(true));

        if (acceptYesBtn) acceptYesBtn.addEventListener('click', () => this.commitSaveLedger());
        if (acceptNoBtn) acceptNoBtn.addEventListener('click', () => this.closeAcceptPrompt('ledgerName'));

        if (acceptBox) {
            acceptBox.addEventListener('keydown', (e) => {
                const k = (e.key || '').toLowerCase();
                if (k === 'y') {
                    e.preventDefault();
                    this.commitSaveLedger();
                } else if (k === 'n' || e.key === 'Escape' || e.key === 'Backspace') {
                    e.preventDefault();
                    e.stopPropagation();
                    this.closeAcceptPrompt('ledgerName');
                } else if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
                    e.preventDefault();
                    this.acceptChoice = this.acceptChoice === 'yes' ? 'no' : 'yes';
                    this.updateAcceptButtons();
                    const btn = document.getElementById(
                        this.acceptChoice === 'yes' ? 'ledgerAcceptYesBtn' : 'ledgerAcceptNoBtn'
                    );
                    if (btn) btn.focus();
                } else if (e.key === 'Enter') {
                    e.preventDefault();
                    if (this.acceptChoice === 'yes') {
                        this.commitSaveLedger();
                    } else {
                        this.closeAcceptPrompt('ledgerName');
                    }
                }
            });
        }

        if (openAddGroupBtn) {
            // Prevent blur race on groupInput before opening modal
            openAddGroupBtn.addEventListener('mousedown', (e) => {
                e.preventDefault();
            });
            openAddGroupBtn.addEventListener('click', () => this.openAddGroupModal());
        }

        if (addGroupForm && newGroupNameInput) {
            addGroupForm.addEventListener('submit', (e) => {
                e.preventDefault();
                this.createCustomGroup(newGroupNameInput.value);
            });
        }

        if (cancelNewGroupBtn) {
            cancelNewGroupBtn.addEventListener('click', () => this.closeAddGroupModal(true));
        }

        if (newGroupNameInput) {
            newGroupNameInput.addEventListener('keydown', (e) => {
                if (e.key === 'Escape') {
                    e.preventDefault();
                    e.stopPropagation();
                    this.closeAddGroupModal(true);
                }
            });
        }

        if (addGroupModal) {
            addGroupModal.addEventListener('click', (e) => {
                if (e.target === addGroupModal) {
                    this.closeAddGroupModal(true);
                }
            });
        }

        this._keydownHandler = (e) => {
            const modalOpen = addGroupModal && !addGroupModal.classList.contains('hidden');

            if (e.altKey && (e.key || '').toLowerCase() === 'c') {
                e.preventDefault();
                this.openAddGroupModal();
                return;
            }

            if (!modalOpen && (e.key === '+' || e.code === 'NumpadAdd') && !Utils.isEditableInput(e.target)) {
                e.preventDefault();
                this.openAddGroupModal();
                return;
            }

            if (e.ctrlKey && !e.shiftKey && !e.altKey && (e.key || '').toLowerCase() === 'a') {
                if (!modalOpen) {
                    e.preventDefault();
                    this.openAcceptPrompt();
                }
                return;
            }

            const isGoBackKey =
                e.key === 'Escape' ||
                (e.key === 'Backspace' && !Utils.isEditableInput(e.target));

            if (isGoBackKey) {
                e.preventDefault();
                if (modalOpen) {
                    this.closeAddGroupModal(true);
                } else if (acceptBox && !acceptBox.classList.contains('hidden')) {
                    this.closeAcceptPrompt('ledgerName');
                } else if (this._onExit) {
                    this._onExit();
                }
            }
        };

        document.addEventListener('keydown', this._keydownHandler);
    }
};
