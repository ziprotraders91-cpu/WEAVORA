/**
 * Stats Module - Inventory & Business Statistics Calculations
 */
export const Stats = {
    calculateSummary(stock = []) {
        const list = Array.isArray(stock) ? stock : [];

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

        const byStage = list.reduce((acc, item) => {
            const key = item.stage || 'Unknown';
            acc[key] = (acc[key] || 0) + (Number(item.qty) || 0);
            return acc;
        }, {});

        const bySource = list.reduce((acc, item) => {
            const key = item.source || 'Unknown';
            acc[key] = (acc[key] || 0) + (Number(item.qty) || 0);
            return acc;
        }, {});

        return {
            total,
            fresh,
            finished,
            inJobWork,
            byStage,
            bySource,
            count: list.length
        };
    },

    getItemCount(stock = [], stage = '') {
        const list = Array.isArray(stock) ? stock : [];
        if (!stage) return list.length;
        return list.filter(item => item.stage === stage).length;
    },

    getTotalQty(stock = []) {
        const list = Array.isArray(stock) ? stock : [];
        return list.reduce((sum, item) => sum + (Number(item.qty) || 0), 0);
    },

    getRecent(stock = [], limit = 10) {
        const list = Array.isArray(stock) ? stock : [];
        return list.slice(-limit).reverse();
    },

    getTopDesigns(stock = [], limit = 5) {
        const list = Array.isArray(stock) ? stock : [];
        const byDesign = list.reduce((acc, item) => {
            const key = item.design || 'Unspecified';
            acc[key] = (acc[key] || 0) + (Number(item.qty) || 0);
            return acc;
        }, {});

        return Object.entries(byDesign)
            .sort((a, b) => b[1] - a[1])
            .slice(0, limit);
    },

    getTopParties(stock = [], limit = 5) {
        const list = Array.isArray(stock) ? stock : [];
        const byParty = list.reduce((acc, item) => {
            const key = item.name || 'Unspecified';
            acc[key] = (acc[key] || 0) + (Number(item.qty) || 0);
            return acc;
        }, {});

        return Object.entries(byParty)
            .sort((a, b) => b[1] - a[1])
            .slice(0, limit);
    }
};
