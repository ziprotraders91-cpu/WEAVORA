import { Data } from './data.js';
import { Constants } from './constants.js';
import { Utils } from './utils.js';
import { Toast } from './toast.js';

/**
 * Batch Module - Kariger Batch Inward Management
 */
export const Batch = {
    tempItems: [],

    addItem(kariger, stage, qty) {
        const cleanName = (kariger || '').trim();
        const parsedQty = parseInt(qty, 10);

        if (!cleanName) {
            Toast.error('Please enter kariger name');
            return { success: false, error: 'Kariger name required' };
        }

        if (isNaN(parsedQty) || parsedQty <= 0) {
            Toast.error('Please enter valid quantity (minimum 1 Pc)');
            return { success: false, error: 'Valid quantity required' };
        }

        const item = {
            kariger: cleanName,
            stage: stage || Constants.STAGES.FRESH_KORA,
            qty: parsedQty,
            addedAt: new Date().toISOString()
        };

        this.tempItems.push(item);
        return { success: true, item };
    },

    removeItem(index) {
        if (index >= 0 && index < this.tempItems.length) {
            return this.tempItems.splice(index, 1)[0];
        }
        return null;
    },

    save(date, design) {
        const cleanDate = (date || '').trim();
        const cleanDesign = (design || '').trim();

        if (!cleanDate) {
            Toast.error('Please enter batch date');
            return { success: false, error: 'Date required' };
        }

        if (!cleanDesign) {
            Toast.error('Please enter design name');
            return { success: false, error: 'Design name required' };
        }

        if (this.tempItems.length === 0) {
            Toast.warning('Add at least one kariger to the batch');
            return { success: false, error: 'No items to save' };
        }

        let savedCount = 0;
        for (const item of this.tempItems) {
            if (item.qty > 0) {
                Data.addStockItem({
                    date: cleanDate,
                    source: 'Batch',
                    name: item.kariger,
                    design: cleanDesign,
                    stage: item.stage,
                    qty: item.qty
                });
                savedCount++;
            }
        }

        Data.save('stock');
        this.clear();

        Toast.success(`Batch saved successfully (${savedCount} ${savedCount === 1 ? 'entry' : 'entries'})`);
        return { success: true, count: savedCount };
    },

    clear() {
        this.tempItems = [];
        Data.clearTempBatch();
    },

    getItems() {
        return [...this.tempItems];
    },

    getItemCount() {
        return this.tempItems.reduce((sum, item) => sum + (Number(item.qty) || 0), 0);
    },

    renderTable() {
        const tbody = document.getElementById('batchBody');
        const totalEl = document.getElementById('batchTotalQty');

        if (totalEl) {
            totalEl.textContent = String(this.getItemCount());
        }

        if (!tbody) return;

        if (this.tempItems.length === 0) {
            tbody.innerHTML =
                '<tr><td colspan="4" class="empty-row">No karigers added to this batch yet.</td></tr>';
            return;
        }

        tbody.innerHTML = this.tempItems
            .map((item, idx) => `
                <tr>
                    <td>${Utils.escapeHtml(item.kariger)}</td>
                    <td><span class="badge badge-champagne">${Utils.escapeHtml(item.stage)}</span></td>
                    <td><strong>${item.qty}</strong></td>
                    <td class="col-action">
                        <button type="button" class="btn-icon-remove" data-remove-index="${idx}" title="Remove item" aria-label="Remove ${Utils.escapeHtml(item.kariger)}">✕</button>
                    </td>
                </tr>
            `)
            .join('');
    }
};
