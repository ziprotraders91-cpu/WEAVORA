import { Data } from './data.js';
import { Constants } from './constants.js';
import { Toast } from './toast.js';
import { Utils } from './utils.js';

/**
 * Direct Module - Direct Purchase Inward Management
 */
export const Direct = {
    save(date, party, design, stage, qty) {
        const cleanDate = (date || '').trim();
        const cleanParty = (party || '').trim();
        const cleanDesign = (design || '').trim();
        const parsedQty = parseInt(qty, 10);

        if (!cleanDate) {
            Toast.error('Please select purchase date');
            return { success: false, error: 'Date required' };
        }

        if (!cleanParty) {
            Toast.error('Please enter party / supplier name');
            return { success: false, error: 'Party name required' };
        }

        if (!cleanDesign) {
            Toast.error('Please enter design name');
            return { success: false, error: 'Design name required' };
        }

        if (isNaN(parsedQty) || parsedQty <= 0) {
            Toast.error('Please enter valid quantity (minimum 1 Pc)');
            return { success: false, error: 'Valid quantity required' };
        }

        const item = {
            date: cleanDate,
            source: 'Direct',
            name: cleanParty,
            design: cleanDesign,
            stage: stage || Constants.STAGES.FRESH_KORA,
            qty: parsedQty
        };

        Data.addStockItem(item);
        Data.save('stock');

        Toast.success('Direct entry saved successfully');
        return { success: true, item };
    },

    clearForm() {
        const dateEl = document.getElementById('dirDate');
        const partyEl = document.getElementById('dirParty');
        const designEl = document.getElementById('dirDesign');
        const qtyEl = document.getElementById('dirQty');
        const stageEl = document.getElementById('dirStage');

        if (dateEl) dateEl.value = Utils.getTodayISO();
        if (partyEl) partyEl.value = '';
        if (designEl) designEl.value = '';
        if (qtyEl) qtyEl.value = '';
        if (stageEl) stageEl.value = Constants.STAGES.FRESH_KORA;
    }
};
