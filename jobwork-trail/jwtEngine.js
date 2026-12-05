import { DB } from '../js/db.js';
import { Utils } from '../js/utils.js';

const JW_SEQ_KEY = 'weavora_jw_challan_seq';

/**
 * Jobwork Trail Engine
 * Single Source of Truth for Stock Reconciliation, Flexible Stage Trails,
 * Strict Group+Worker Isolation, and Safe Voucher Mutations.
 */
export const JwtEngine = {
    normText(val, fallback = '') {
        const str = String(val == null ? '' : val).trim().toUpperCase();
        return str || fallback;
    },

    safeInt(val, fallback = 0) {
        const n = parseInt(String(val == null ? '' : val).replace(/,/g, '').trim(), 10);
        return Number.isFinite(n) ? n : fallback;
    },

    isJobworkGroup(group) {
        if (!group) return false;
        const cat = String(group.category || '').toLowerCase();
        return cat.includes('jobwork');
    },

    isOutstationGroup(groupOrId) {
        if (!groupOrId) return false;
        const group = typeof groupOrId === 'string'
            ? this.getGroupObj(groupOrId)
            : groupOrId;
        if (!group) return false;
        return Boolean(group.outstation) || String(group.id || '').toLowerCase() === 'swarovski';
    },

    getJobworkGroups() {
        DB.init();
        return DB.getAll('ledgerGroups').filter(g => this.isJobworkGroup(g));
    },

    getGroupObj(groupId) {
        DB.init();
        const found = DB.getAll('ledgerGroups').find(g => g.id === groupId);
        if (found) return found;
        const label = groupId ? groupId.charAt(0).toUpperCase() + groupId.slice(1) : 'JobWork';
        return {
            id: groupId || 'cutting',
            name: label,
            category: 'Jobwork',
            fieldType: 'basic',
            outstation: String(groupId || '').toLowerCase() === 'swarovski'
        };
    },

    getGroupLabel(groupId) {
        return this.getGroupObj(groupId).name;
    },

    getJobworkWorkers(groupId = '') {
        DB.init();
        const allLedgers = DB.getAll('ledgers');
        if (groupId) {
            return allLedgers.filter(l => l.groupId === groupId);
        }
        const jobGroupIds = new Set(this.getJobworkGroups().map(g => g.id));
        return allLedgers.filter(l => jobGroupIds.has(l.groupId));
    },

    getFirmsList() {
        DB.init();
        return DB.getFirms();
    },

    getFirmProfile(firmId = '', firmName = '') {
        const firms = this.getFirmsList();
        let match = null;
        if (firmId) match = firms.find(f => f.id === firmId);
        if (!match && firmName) {
            match = firms.find(f => this.normText(f.name) === this.normText(firmName));
        }
        if (!match) match = firms[0] || null;

        if (!match) {
            return { id: '', name: 'WEAVORA TEXTILES', address: '', mobile: '', gst: '' };
        }
        return {
            id: match.id || '',
            name: match.name || 'WEAVORA TEXTILES',
            address: match.address || '',
            mobile: match.mobile || '',
            gst: match.gst || ''
        };
    },

    getNextChallanNo() {
        let maxSeq = 0;
        try {
            maxSeq = this.safeInt(localStorage.getItem(JW_SEQ_KEY), 0);
        } catch (_) {}

        DB.getAll('jobworks').forEach(v => {
            const m = String(v?.jwNo || '').match(/(\d+)$/);
            if (m) {
                const n = parseInt(m[1], 10);
                if (n > maxSeq) maxSeq = n;
            }
        });

        return `JW-${String(maxSeq + 1).padStart(3, '0')}`;
    },

    bumpChallanSeq(jwNoStr) {
        const m = String(jwNoStr || '').match(/(\d+)$/);
        if (!m) return;
        const n = parseInt(m[1], 10);
        try {
            const cur = this.safeInt(localStorage.getItem(JW_SEQ_KEY), 0);
            if (n > cur) {
                localStorage.setItem(JW_SEQ_KEY, String(n));
            }
        } catch (_) {}
    },

    inferStockSeedMeta(stockItem) {
        if (Array.isArray(stockItem?.doneStages) && stockItem?.bucket) {
            return {
                doneStages: [...stockItem.doneStages],
                bucket: stockItem.bucket
            };
        }

        const st = String(stockItem?.stage || '').trim().toLowerCase();
        if (st.includes('finished')) {
            return { doneStages: ['finished'], bucket: 'finished' };
        }
        if (st.includes('lott') || st.includes('damage')) {
            return { doneStages: [], bucket: 'lott' };
        }
        if (st.includes('cutting')) {
            return { doneStages: ['cutting'], bucket: 'unfinished' };
        }
        if (st.includes('embroidery')) {
            return { doneStages: ['embroidery'], bucket: 'unfinished' };
        }
        if (st.includes('calender')) {
            return { doneStages: ['calender'], bucket: 'unfinished' };
        }
        if (st.includes('swarovski')) {
            return { doneStages: ['swarovski'], bucket: 'unfinished' };
        }
        return { doneStages: [], bucket: 'unfinished' };
    },

    formatTrail(doneStages, bucket = 'unfinished') {
        const arr = Array.isArray(doneStages) ? doneStages : [];
        if (bucket === 'finished') {
            const work = arr.filter(x => x !== 'finished');
            return work.length
                ? `Finished (${work.map(id => this.getGroupLabel(id)).join(' → ')})`
                : 'Finished';
        }
        if (bucket === 'lott') {
            return arr.length
                ? `Lott (${arr.map(id => this.getGroupLabel(id)).join(' → ')})`
                : 'Lott / Damage';
        }
        if (arr.length === 0) return 'Fresh (Kora)';
        return arr.map(id => this.getGroupLabel(id)).join(' → ');
    },

    /**
     * Core Reconciliation Engine
     * Replays Stock In + all Jobwork Out/In vouchers chronologically.
     * Guarantees 100% conservation: Stock In == Godam Unfinished + In JobWork + Finished + Lott
     */
    computeStateFrom(stockList, voucherList) {
        const groups = this.getJobworkGroups();
        const workerLedgers = this.getJobworkWorkers();

        const godamMap = new Map();
        const workerPendingMap = new Map(); // workerId -> Map(batchKey -> pendingObj)
        const workerTotals = new Map();     // workerId -> { diya, aai, lott }
        const anomalies = [];

        const getWorkerPMap = (wId) => {
            if (!workerPendingMap.has(wId)) workerPendingMap.set(wId, new Map());
            return workerPendingMap.get(wId);
        };

        const addToGodam = (design, maker, bucket, doneStages, qty, dateStr) => {
            if (qty <= 0) return;
            const dN = this.normText(design, 'GENERAL SAREE');
            const mN = this.normText(maker, 'KARKHANA');
            const st = Array.isArray(doneStages) ? [...doneStages] : [];
            const trailKey = st.join('|');
            const key = `${dN}|||${mN}|||${bucket}|||${trailKey}`;

            let batch = godamMap.get(key);
            if (!batch) {
                batch = {
                    key,
                    summaryKey: `${dN}|||${mN}|||${bucket}`,
                    saree: dN,
                    maker: mN,
                    bucket,
                    doneStages: st,
                    trailKey,
                    pcs: 0,
                    lastDate: dateStr || ''
                };
                godamMap.set(key, batch);
            }
            batch.pcs += qty;
            if (dateStr && (!batch.lastDate || dateStr > batch.lastDate)) {
                batch.lastDate = dateStr;
            }
        };

        const deductFromGodam = (design, maker, doneStages, qty, refLabel) => {
            if (qty <= 0) return true;
            const dN = this.normText(design, 'GENERAL SAREE');
            const mN = this.normText(maker, 'KARKHANA');
            const st = Array.isArray(doneStages) ? [...doneStages] : [];
            const key = `${dN}|||${mN}|||unfinished|||${st.join('|')}`;
            const batch = godamMap.get(key);

            if (!batch || batch.pcs < qty) {
                const avail = batch ? batch.pcs : 0;
                anomalies.push(`${refLabel}: ${mN} (${dN}) ka Godam stock sirf ${avail} Pcs hai (chahiye ${qty} Pcs).`);
                return false;
            }
            batch.pcs -= qty;
            return true;
        };

        const addToWorkerPending = (wId, wName, gId, design, maker, doneStages, qty) => {
            if (qty <= 0) return;
            const dN = this.normText(design, 'GENERAL SAREE');
            const mN = this.normText(maker, 'KARKHANA');
            const st = Array.isArray(doneStages) ? [...doneStages] : [];
            const trailKey = st.join('|');
            const pKey = `${wId}|||${dN}|||${mN}|||${trailKey}`;
            const pMap = getWorkerPMap(wId);

            let p = pMap.get(pKey);
            if (!p) {
                p = {
                    key: pKey,
                    workerId: wId,
                    workerName: wName,
                    groupId: gId,
                    saree: dN,
                    maker: mN,
                    doneStages: st,
                    trailKey,
                    pcs: 0
                };
                pMap.set(pKey, p);
            }
            p.pcs += qty;
        };

        const deductFromWorkerPending = (wId, design, maker, prevStages, qty, refLabel) => {
            if (qty <= 0) return true;
            const dN = this.normText(design, 'GENERAL SAREE');
            const mN = this.normText(maker, 'KARKHANA');
            const st = Array.isArray(prevStages) ? [...prevStages] : [];
            const pKey = `${wId}|||${dN}|||${mN}|||${st.join('|')}`;
            const pMap = getWorkerPMap(wId);
            const p = pMap.get(pKey);

            if (!p || p.pcs < qty) {
                const avail = p ? p.pcs : 0;
                anomalies.push(`${refLabel}: ${mN} (${dN}) ka Pending sirf ${avail} Pcs hai (chahiye ${qty} Pcs).`);
                return false;
            }
            p.pcs -= qty;
            return true;
        };

        // 1. Replay all Stock In entries
        (Array.isArray(stockList) ? stockList : []).forEach(item => {
            if (!item) return;
            const qty = this.safeInt(item.qty, 0);
            if (qty <= 0) return;
            const { doneStages, bucket } = this.inferStockSeedMeta(item);
            addToGodam(item.design, item.name, bucket, doneStages, qty, item.date || '');
        });

        // 2. Replay all Jobwork Vouchers in chronological order
        const chronoVouchers = (Array.isArray(voucherList) ? voucherList : [])
            .filter(Boolean)
            .slice()
            .sort((a, b) => {
                const da = String(a.date || '');
                const db = String(b.date || '');
                if (da !== db) return da.localeCompare(db);
                return (a.createdAtTs || 0) - (b.createdAtTs || 0);
            });

        chronoVouchers.forEach(v => {
            const wId = v.workerId;
            if (!workerTotals.has(wId)) {
                workerTotals.set(wId, { diya: 0, aai: 0, lott: 0 });
            }
            const wt = workerTotals.get(wId);
            const items = Array.isArray(v.items) ? v.items : [];

            if (v.dir === 'out') {
                items.forEach(it => {
                    const q = this.safeInt(it.qty, 0);
                    if (q <= 0) return;
                    deductFromGodam(it.saree, it.maker, it.doneStages, q, `${v.workerName} Out (${v.date})`);
                    addToWorkerPending(wId, v.workerName, v.groupId, it.saree, it.maker, it.doneStages, q);
                    wt.diya += q;
                });
            } else if (v.dir === 'in') {
                items.forEach(it => {
                    const q = this.safeInt(it.qty, 0);
                    if (q <= 0) return;
                    deductFromWorkerPending(wId, it.saree, it.maker, it.prevStages, q, `${v.workerName} In (${v.date})`);
                    const targetBucket = it.destBucket === 'finished'
                        ? 'finished'
                        : (it.destBucket === 'lott' ? 'lott' : 'unfinished');
                    addToGodam(it.saree, it.maker, targetBucket, it.doneStages, q, v.date || '');
                    if (targetBucket === 'lott') wt.lott += q;
                    else wt.aai += q;
                });
            }
        });

        const godamBatches = Array.from(godamMap.values()).filter(b => b.pcs > 0);

        const summaryMap = new Map();
        godamBatches.forEach(b => {
            let sg = summaryMap.get(b.summaryKey);
            if (!sg) {
                sg = {
                    summaryKey: b.summaryKey,
                    saree: b.saree,
                    maker: b.maker,
                    bucket: b.bucket,
                    pcs: 0,
                    batches: []
                };
                summaryMap.set(b.summaryKey, sg);
            }
            sg.pcs += b.pcs;
            sg.batches.push(b);
        });
        const godamSummaries = Array.from(summaryMap.values());

        const pendingBatches = [];
        const workers = workerLedgers.map(w => {
            const pMap = getWorkerPMap(w.id);
            const pList = Array.from(pMap.values()).filter(p => p.pcs > 0);
            pList.forEach(p => pendingBatches.push(p));

            const wt = workerTotals.get(w.id) || { diya: 0, aai: 0, lott: 0 };
            const pendingPcs = pList.reduce((s, p) => s + p.pcs, 0);

            return {
                id: w.id,
                name: w.name,
                groupId: w.groupId,
                groupName: w.groupName || this.getGroupLabel(w.groupId),
                mobile: w.mobile || '',
                address: w.address || '',
                gst: w.gst || '',
                diya: wt.diya,
                aai: wt.aai,
                lott: wt.lott,
                pending: pendingPcs,
                pendingItems: pList
            };
        });

        const rawPcs = godamBatches
            .filter(b => b.bucket === 'unfinished')
            .reduce((s, b) => s + b.pcs, 0);
        const pendingPcs = pendingBatches.reduce((s, p) => s + p.pcs, 0);
        const finishedPcs = godamBatches
            .filter(b => b.bucket === 'finished')
            .reduce((s, b) => s + b.pcs, 0);
        const lottPcs = godamBatches
            .filter(b => b.bucket === 'lott')
            .reduce((s, b) => s + b.pcs, 0);

        // Fresh/Kora count = unfinished batches with 0 doneStages
        const freshKoraPcs = godamBatches
            .filter(b => b.bucket === 'unfinished' && b.doneStages.length === 0)
            .reduce((s, b) => s + b.pcs, 0);

        return {
            groups,
            workers,
            godamBatches,
            godamSummaries,
            pendingBatches,
            anomalies,
            totals: {
                freshKora: freshKoraPcs,
                raw: rawPcs,
                pending: pendingPcs,
                finished: finishedPcs,
                lott: lottPcs,
                total: rawPcs + pendingPcs + finishedPcs + lottPcs
            }
        };
    },

    computeLiveState() {
        DB.init();
        return this.computeStateFrom(DB.getAll('stock'), DB.getAll('jobworks'));
    },

    // ===== 2-Step Picker Helpers =====
    getBatchUsedQty(batchArr, batchKey) {
        return (batchArr || [])
            .filter(x => x.batchKey === batchKey)
            .reduce((s, x) => s + this.safeInt(x.qty, 0), 0);
    },

    buildKarigerPickerList(sourceBatches, usedBatchArr = [], query = '') {
        const q = String(query || '').trim().toLowerCase();
        const kMap = new Map();

        (sourceBatches || []).forEach(b => {
            const avail = b.pcs - this.getBatchUsedQty(usedBatchArr, b.key);
            if (avail <= 0) return;

            let entry = kMap.get(b.maker);
            if (!entry) {
                entry = { maker: b.maker, totalPcs: 0, stagesCount: 0, sarees: new Set() };
                kMap.set(b.maker, entry);
            }
            entry.totalPcs += avail;
            entry.stagesCount += 1;
            entry.sarees.add(b.saree);
        });

        return Array.from(kMap.values())
            .filter(k => !q || `${k.maker} ${Array.from(k.sarees).join(' ')}`.toLowerCase().includes(q))
            .sort((a, b) => a.maker.localeCompare(b.maker));
    },

    buildStagePickerList(sourceBatches, makerName, usedBatchArr = []) {
        return (sourceBatches || [])
            .filter(b => b.maker === makerName)
            .map(b => ({
                ...b,
                availPcs: b.pcs - this.getBatchUsedQty(usedBatchArr, b.key)
            }))
            .filter(b => b.availPcs > 0);
    },

    // ===== Voucher Queries & FIFO Status =====
    getWorkerVouchers(workerId, groupId) {
        DB.init();
        const raw = DB.getAll('jobworks')
            .filter(v => v && v.workerId === workerId && v.groupId === groupId)
            .slice()
            .sort((a, b) => {
                const da = String(a.date || '');
                const db = String(b.date || '');
                if (da !== db) return da.localeCompare(db);
                return (a.createdAtTs || 0) - (b.createdAtTs || 0);
            });

        // Calculate exact FIFO pending status per Out voucher matched by (saree|maker|prevStages)
        const returnedPool = new Map(); // `${saree}|||${maker}|||${prevTrail}` -> qty
        raw.forEach(v => {
            if (v.dir === 'in') {
                (v.items || []).forEach(it => {
                    const pKey = `${it.saree}|||${it.maker}|||${(it.prevStages || []).join('|')}`;
                    returnedPool.set(pKey, (returnedPool.get(pKey) || 0) + this.safeInt(it.qty, 0));
                });
            }
        });

        const enriched = raw.map(v => {
            if (v.dir === 'in') {
                return { ...v, status: 'Completed', pendingQty: 0 };
            }

            let outPending = 0;
            (v.items || []).forEach(it => {
                const q = this.safeInt(it.qty, 0);
                const pKey = `${it.saree}|||${it.maker}|||${(it.doneStages || []).join('|')}`;
                const availReturn = returnedPool.get(pKey) || 0;
                const matched = Math.min(q, availReturn);
                returnedPool.set(pKey, availReturn - matched);
                outPending += (q - matched);
            });

            const totalOut = this.safeInt(v.totalQty, 0);
            let status = 'Pending';
            if (outPending === 0) status = 'Completed';
            else if (outPending < totalOut) status = 'Partial';

            return { ...v, status, pendingQty: outPending };
        });

        return enriched.reverse();
    },

    getAllJobworkVouchers() {
        DB.init();
        const groups = this.getJobworkGroups();
        const workers = this.getJobworkWorkers();
        const results = [];

        groups.forEach(g => {
            workers
                .filter(w => w.groupId === g.id)
                .forEach(w => {
                    const list = this.getWorkerVouchers(w.id, g.id);
                    list.forEach(v => results.push(v));
                });
        });

        return results.sort((a, b) => {
            const da = String(a.date || '');
            const db = String(b.date || '');
            if (da !== db) return db.localeCompare(da);
            return (b.createdAtTs || 0) - (a.createdAtTs || 0);
        });
    },

    // ===== Safe Mutations (Out, In, Edit, Delete) =====
    commitOutVoucher(worker, meta, batchItems) {
        if (!worker) return { success: false, error: 'Worker not found' };
        if (!Array.isArray(batchItems) || batchItems.length === 0) {
            return { success: false, error: 'Batch khali hai! Kam se kam 1 entry add karein.' };
        }

        const cleanDate = String(meta?.date || '').trim() || Utils.getTodayISO();
        const isOutstation = this.isOutstationGroup(worker.groupId);
        const snap = this.computeLiveState();

        // Validate available Godam stock
        const neededByKey = new Map();
        for (const it of batchItems) {
            const q = this.safeInt(it.qty, 0);
            if (q <= 0) return { success: false, error: 'Qty kam se kam 1 Pc honi chahiye.' };
            neededByKey.set(it.batchKey, (neededByKey.get(it.batchKey) || 0) + q);
        }

        for (const [bKey, needQty] of neededByKey.entries()) {
            const batch = snap.godamBatches.find(b => b.key === bKey);
            const avail = batch ? batch.pcs : 0;
            if (needQty > avail) {
                return {
                    success: false,
                    error: `Godam stock kam hai! Available: ${avail} Pcs, Required: ${needQty} Pcs.`
                };
            }
        }

        const totalQty = batchItems.reduce((s, it) => s + this.safeInt(it.qty, 0), 0);
        const jwNo = isOutstation
            ? (String(meta?.jwNo || '').trim() || this.getNextChallanNo())
            : '';

        const voucher = {
            id: `jwv_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
            dir: 'out',
            date: cleanDate,
            groupId: worker.groupId,
            groupName: worker.groupName || this.getGroupLabel(worker.groupId),
            workerId: worker.id,
            workerName: worker.name,
            isOutstation,
            firmId: isOutstation ? (meta?.firmId || '') : '',
            firmName: isOutstation ? (meta?.firmName || '') : '',
            jwNo,
            transport: isOutstation ? String(meta?.transport || '').trim() : '',
            lrNo: isOutstation ? String(meta?.lrNo || '').trim() : '',
            designNote: isOutstation ? String(meta?.designNote || '').trim() : '',
            totalQty,
            items: batchItems.map(it => ({
                saree: it.saree,
                maker: it.maker,
                doneStages: [...(it.doneStages || [])],
                qty: this.safeInt(it.qty, 0)
            })),
            createdAtTs: Date.now()
        };

        DB.add('jobworks', voucher);
        if (isOutstation && jwNo) {
            this.bumpChallanSeq(jwNo);
        }

        return { success: true, voucher };
    },

    commitInVoucher(worker, date, batchItems) {
        if (!worker) return { success: false, error: 'Worker not found' };
        if (!Array.isArray(batchItems) || batchItems.length === 0) {
            return { success: false, error: 'Batch khali hai! Kam se kam 1 entry add karein.' };
        }

        const cleanDate = String(date || '').trim() || Utils.getTodayISO();
        const snap = this.computeLiveState();
        const liveWorker = snap.workers.find(w => w.id === worker.id);

        // Validate worker pending pcs
        const neededByKey = new Map();
        for (const it of batchItems) {
            const q = this.safeInt(it.qty, 0);
            if (q <= 0) return { success: false, error: 'Qty kam se kam 1 Pc honi chahiye.' };
            neededByKey.set(it.batchKey, (neededByKey.get(it.batchKey) || 0) + q);
        }

        for (const [bKey, needQty] of neededByKey.entries()) {
            const pBatch = liveWorker ? liveWorker.pendingItems.find(p => p.key === bKey) : null;
            const avail = pBatch ? pBatch.pcs : 0;
            if (needQty > avail) {
                return {
                    success: false,
                    error: `Worker ke paas sirf ${avail} Pcs pending hain (aap ${needQty} Pcs daal rahe hain).`
                };
            }
        }

        const totalQty = batchItems.reduce((s, it) => s + this.safeInt(it.qty, 0), 0);
        const voucher = {
            id: `jwv_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
            dir: 'in',
            date: cleanDate,
            groupId: worker.groupId,
            groupName: worker.groupName || this.getGroupLabel(worker.groupId),
            workerId: worker.id,
            workerName: worker.name,
            isOutstation: false,
            totalQty,
            items: batchItems.map(it => {
                const prevStages = [...(it.doneStages || [])];
                const nextStages = [...prevStages];
                if (worker.groupId && !nextStages.includes(worker.groupId)) {
                    nextStages.push(worker.groupId);
                }
                const destBucket = it.dest === 'finished'
                    ? 'finished'
                    : (it.dest === 'lott' ? 'lott' : 'unfinished');

                return {
                    saree: it.saree,
                    maker: it.maker,
                    prevStages,
                    doneStages: nextStages,
                    destBucket,
                    qty: this.safeInt(it.qty, 0)
                };
            }),
            createdAtTs: Date.now()
        };

        DB.add('jobworks', voucher);
        return { success: true, voucher };
    },

    updateVoucher(voucherId, updatedPatch) {
        DB.init();
        const all = DB.getAll('jobworks');
        const idx = all.findIndex(v => v.id === voucherId);
        if (idx === -1) return { success: false, error: 'Entry nahi mili' };

        const existing = all[idx];
        const newItems = Array.isArray(updatedPatch.items) ? updatedPatch.items : existing.items;
        const totalQty = newItems.reduce((s, it) => s + this.safeInt(it.qty, 0), 0);

        if (totalQty <= 0) {
            return { success: false, error: 'Har item ki Qty kam se kam 1 Pc honi chahiye' };
        }

        const candidate = {
            ...existing,
            ...updatedPatch,
            items: newItems,
            totalQty,
            updatedAt: new Date().toISOString()
        };

        // Simulate entire ledger to verify 100% stock consistency
        const simulatedVouchers = all.map(v => (v.id === voucherId ? candidate : v));
        const simResult = this.computeStateFrom(DB.getAll('stock'), simulatedVouchers);

        if (simResult.anomalies.length > 0) {
            return { success: false, error: simResult.anomalies[0] };
        }

        DB.update('jobworks', voucherId, candidate);
        return { success: true, voucher: candidate };
    },

    deleteVoucher(voucherId) {
        DB.init();
        const all = DB.getAll('jobworks');
        const target = all.find(v => v.id === voucherId);
        if (!target) return { success: false, error: 'Entry nahi mili' };

        // Simulate removal to verify no downstream Out/In breaks
        const simulatedVouchers = all.filter(v => v.id !== voucherId);
        const simResult = this.computeStateFrom(DB.getAll('stock'), simulatedVouchers);

        if (simResult.anomalies.length > 0) {
            return {
                success: false,
                error: 'Ye entry delete nahi ho sakti kyunki iski sarees aage In/Out ho chuki hain. Pehle aage wali entry delete karein.'
            };
        }

        DB.remove('jobworks', voucherId);
        return { success: true, removed: target };
    }
};
