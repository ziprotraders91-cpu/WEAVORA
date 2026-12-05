import { DB } from './db.js';

/**
 * Core Data Module
 * Bridges Stock modules (Batch, Direct, Search, Dashboard) to the central DB layer
 */
export const Data = {
    tempBatch: [],

    get stock() {
        return DB.getAll('stock');
    },

    set stock(value) {
        DB.state.stock = Array.isArray(value) ? value : [];
    },

    init() {
        DB.init();
    },

    save(key = 'stock') {
        DB.save(key);
    },

    addStockItem(item) {
        if (!item) return;
        DB.state.stock.push(item);
    },

    clearTempBatch() {
        this.tempBatch = [];
    },

    getSummary() {
        const list = this.stock;
        const total = list.reduce((sum, item) => sum + (Number(item.qty) || 0), 0);

        const fresh = list
            .filter(item => {
                const st = (item.stage || '').toLowerCase();
                return st.includes('kora') || st.includes('fresh');
            })
            .reduce((sum, item) => sum + (Number(item.qty) || 0), 0);

        const finished = list
            .filter(item => (item.stage || '').toLowerCase().includes('finished'))
            .reduce((sum, item) => sum + (Number(item.qty) || 0), 0);

        const inJobWork = list
            .filter(item => {
                const st = (item.stage || '').toLowerCase();
                return st.includes('cutting') || st.includes('embroidery');
            })
            .reduce((sum, item) => sum + (Number(item.qty) || 0), 0);

        return { total, fresh, finished, inJobWork };
    },

    search(term = '', stageFilter = '') {
        const cleanTerm = (term || '').trim().toLowerCase();
        const cleanStage = (stageFilter || '').trim().toLowerCase();

        return this.stock.filter(item => {
            const matchesStage = !cleanStage || (item.stage || '').toLowerCase() === cleanStage;
            if (!matchesStage) return false;

            if (!cleanTerm) return true;

            const design = (item.design || '').toLowerCase();
            const name = (item.name || '').toLowerCase();
            const source = (item.source || '').toLowerCase();
            const stage = (item.stage || '').toLowerCase();

            return (
                design.includes(cleanTerm) ||
                name.includes(cleanTerm) ||
                source.includes(cleanTerm) ||
                stage.includes(cleanTerm)
            );
        });
    }
};
