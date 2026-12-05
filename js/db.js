import { Constants } from './constants.js';
import { Utils } from './utils.js';

/**
 * Central Database Layer (DB)
 * Single source of truth for all app data (Stock, Groups, Ledgers, JobWork, Orders, Challans, Bills).
 * Later, replacing localStorage with a real backend/API only requires editing this file.
 */
const COLLECTION_KEYS = {
    stock: Constants.STORAGE_KEYS.STOCK_DATA,
    ledgerGroups: Constants.STORAGE_KEYS.LEDGER_GROUPS,
    ledgers: Constants.STORAGE_KEYS.LEDGERS,
    jobworks: 'weavora_jobworks',
    orders: 'weavora_orders',
    challans: 'weavora_challans',
    bills: 'weavora_bills'
};

export const DB = {
    state: {
        stock: [],
        ledgerGroups: [],
        ledgers: [],
        jobworks: [],
        orders: [],
        challans: [],
        bills: []
    },

    _initialized: false,

    init() {
        if (this._initialized) return;
        this._initialized = true;

        Object.keys(COLLECTION_KEYS).forEach(col => {
            this.loadCollection(col);
        });
    },

    loadCollection(collection) {
        const storageKey = COLLECTION_KEYS[collection];
        if (!storageKey) return [];

        try {
            const raw = localStorage.getItem(storageKey);
            const parsed = raw ? JSON.parse(raw) : null;

            if (collection === 'stock') {
                if (Array.isArray(parsed) && parsed.length > 0) {
                    this.state.stock = parsed;
                } else {
                    this.state.stock = [
                        {
                            date: '2026-12-01',
                            source: 'Batch',
                            name: 'Ramesh',
                            design: 'Floral-01',
                            stage: Constants.STAGES.FRESH_KORA,
                            qty: 50
                        },
                        {
                            date: '2026-12-01',
                            source: 'Direct',
                            name: 'Ankita Textiles',
                            design: 'Silk-Royal',
                            stage: Constants.STAGES.FINISHED,
                            qty: 20
                        }
                    ];
                    this.save('stock');
                }
                return this.state.stock;
            }

            if (collection === 'ledgerGroups') {
                if (Array.isArray(parsed) && parsed.length > 0) {
                    const existingIds = new Set(parsed.map(g => g.id));
                    const missingDefaults = Constants.DEFAULT_LEDGER_GROUPS.filter(
                        d => !existingIds.has(d.id)
                    );
                    this.state.ledgerGroups = [...parsed, ...missingDefaults];
                } else {
                    this.state.ledgerGroups = Utils.deepCopy(Constants.DEFAULT_LEDGER_GROUPS) || [];
                    this.save('ledgerGroups');
                }
                return this.state.ledgerGroups;
            }

            this.state[collection] = Array.isArray(parsed) ? parsed : [];
            return this.state[collection];
        } catch (e) {
            console.error(`DB load error (${collection}):`, e);
            this.state[collection] = [];
            return [];
        }
    },

    save(collection) {
        const storageKey = COLLECTION_KEYS[collection];
        if (!storageKey) return false;

        try {
            localStorage.setItem(storageKey, JSON.stringify(this.state[collection]));
            return true;
        } catch (e) {
            console.error(`DB save error (${collection}):`, e);
            return false;
        }
    },

    getAll(collection) {
        if (!this._initialized) this.init();
        return this.state[collection] || [];
    },

    getById(collection, id) {
        return this.getAll(collection).find(item => item.id === id) || null;
    },

    add(collection, item) {
        if (!this._initialized) this.init();
        if (!this.state[collection]) return null;

        this.state[collection].push(item);
        this.save(collection);
        return item;
    },

    update(collection, id, patch) {
        const list = this.getAll(collection);
        const index = list.findIndex(item => item.id === id);
        if (index === -1) return null;

        list[index] = { ...list[index], ...patch, updatedAt: new Date().toISOString() };
        this.save(collection);
        return list[index];
    },

    remove(collection, id) {
        const list = this.getAll(collection);
        const index = list.findIndex(item => item.id === id);
        if (index === -1) return null;

        const removed = list.splice(index, 1)[0];
        this.save(collection);
        return removed;
    },

    // ===== Domain Helpers (Ledgers & Groups) =====
    getLedgersByGroup(groupId) {
        return this.getAll('ledgers').filter(l => l.groupId === groupId);
    },

    getJobworkLedgers() {
        const jobGroupIds = new Set(
            this.getAll('ledgerGroups')
                .filter(g => (g.category || '').toLowerCase().includes('jobwork'))
                .map(g => g.id)
        );
        return this.getAll('ledgers').filter(l => jobGroupIds.has(l.groupId));
    },

    getParties() {
        return this.getLedgersByGroup('party');
    },

    getAgents() {
        return this.getLedgersByGroup('agent');
    },

    getFirms() {
        return this.getLedgersByGroup('firm');
    },

    getLedgerCountsByGroup() {
        const counts = {};
        this.getAll('ledgers').forEach(l => {
            counts[l.groupId] = (counts[l.groupId] || 0) + 1;
        });
        return counts;
    }
};
