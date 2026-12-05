import { Toast } from './toast.js';
import { DB } from './db.js';
import { JwtEngine } from '../jobwork-trail/jwtEngine.js';

const ERROR_LOG_KEY = 'weavora_error_logs';
const MAX_LOGS = 30;

/**
 * Global Error Handler & Diagnostics Utility
 */
export const ErrorHandler = {
    _bound: false,

    init() {
        if (this._bound) return;
        this._bound = true;

        window.addEventListener('error', (event) => {
            this.capture(event.error || event.message, 'UncaughtError', {
                file: event.filename,
                line: event.lineno,
                col: event.colno
            });
        });

        window.addEventListener('unhandledrejection', (event) => {
            this.capture(event.reason, 'UnhandledPromise');
        });

        window.WeavoraDebug = {
            checkStock: () => this.verifyStockIntegrity(),
            getErrors: () => this.getLogs(),
            clearErrors: () => this.clearLogs(),
            exportBackup: () => this.downloadBackup()
        };
    },

    capture(err, source = 'App', meta = {}) {
        const message = err instanceof Error ? err.message : String(err || 'Unknown error');
        const stack = err instanceof Error ? err.stack : '';

        console.error(`[Weavora ${source}]`, message, meta, stack);

        try {
            const logs = this.getLogs();
            logs.unshift({
                time: new Date().toISOString(),
                source,
                message,
                meta,
                stack: stack ? stack.slice(0, 600) : ''
            });
            localStorage.setItem(ERROR_LOG_KEY, JSON.stringify(logs.slice(0, MAX_LOGS)));
        } catch (_) {}

        Toast.error(`Error (${source}): ${message}`);
    },

    getLogs() {
        try {
            const raw = localStorage.getItem(ERROR_LOG_KEY);
            const parsed = raw ? JSON.parse(raw) : [];
            return Array.isArray(parsed) ? parsed : [];
        } catch (_) {
            return [];
        }
    },

    clearLogs() {
        try {
            localStorage.removeItem(ERROR_LOG_KEY);
            return true;
        } catch (_) {
            return false;
        }
    },

    verifyStockIntegrity() {
        DB.init();
        const snap = JwtEngine.computeLiveState();
        const rawStockSum = DB.getAll('stock').reduce((s, it) => s + JwtEngine.safeInt(it.qty, 0), 0);
        const reconciledSum = snap.totals.total;
        const diff = rawStockSum - reconciledSum;
        const ok = diff === 0 && snap.anomalies.length === 0;

        const report = {
            ok,
            totalStockIn: rawStockSum,
            reconciledTotal: reconciledSum,
            difference: diff,
            breakdown: snap.totals,
            anomalies: snap.anomalies
        };

        console.table(snap.totals);
        if (!ok) {
            console.warn('Stock Mismatch Detected:', report);
        } else {
            console.info('Stock 100% Matched:', report);
        }
        return report;
    },

    downloadBackup() {
        try {
            DB.init();
            const payload = {
                app: 'Weavora',
                exportedAt: new Date().toISOString(),
                data: DB.state
            };
            const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
            const url = URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = `weavora-backup-${new Date().toISOString().slice(0, 10)}.json`;
            a.click();
            URL.revokeObjectURL(url);
            Toast.success('Backup file downloaded');
            return true;
        } catch (e) {
            this.capture(e, 'BackupExport');
            return false;
        }
    }
};
