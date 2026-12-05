import { Data } from './data.js';
import { Utils } from './utils.js';

/**
 * Search Module - Stock Register Search, Filter & Table Rendering
 */
export const Search = {
    term: '',
    stageFilter: '',
    lastResults: [],

    setTerm(term) {
        this.term = term || '';
        return this.execute();
    },

    setStageFilter(stage) {
        this.stageFilter = stage || '';
        return this.execute();
    },

    execute(term = this.term, stageFilter = this.stageFilter) {
        this.term = term || '';
        this.stageFilter = stageFilter || '';
        this.lastResults = Data.search(this.term, this.stageFilter);
        return this.lastResults;
    },

    clear() {
        this.term = '';
        this.stageFilter = '';
        this.lastResults = [];
    },

    getResults() {
        return Data.search(this.term, this.stageFilter);
    },

    getRecent(limit = 10) {
        return this.getResults().slice(-limit).reverse();
    },

    renderRegisterTable() {
        const tbody = document.getElementById('regBody');
        const countEl = document.getElementById('regCount');
        const searchInput = document.getElementById('search');
        const stageSelect = document.getElementById('stageFilter');

        const term = searchInput ? searchInput.value : this.term;
        const stage = stageSelect ? stageSelect.value : this.stageFilter;

        const results = this.execute(term, stage);
        const displayList = [...results].reverse();

        if (countEl) {
            const label = displayList.length === 1 ? 'entry' : 'entries';
            countEl.textContent = `${displayList.length} ${label}`;
        }

        if (!tbody) return;

        if (displayList.length === 0) {
            tbody.innerHTML =
                '<tr><td colspan="6" class="empty-row">No matching stock entries found.</td></tr>';
            return;
        }

        tbody.innerHTML = displayList
            .map(item => `
                <tr>
                    <td>${Utils.escapeHtml(Utils.formatDate(item.date))}</td>
                    <td><span class="badge badge-champagne">${Utils.escapeHtml(item.source)}</span></td>
                    <td>${Utils.escapeHtml(item.name)}</td>
                    <td><strong>${Utils.escapeHtml(item.design)}</strong></td>
                    <td><span class="badge badge-wine">${Utils.escapeHtml(item.stage)}</span></td>
                    <td><strong>${Number(item.qty) || 0}</strong> Pcs</td>
                </tr>
            `)
            .join('');
    },

    clearInput(inputId = 'search') {
        const input = document.getElementById(inputId);
        if (input) input.value = '';
        const stageSelect = document.getElementById('stageFilter');
        if (stageSelect) stageSelect.value = '';
        this.clear();
        this.renderRegisterTable();
    }
};
