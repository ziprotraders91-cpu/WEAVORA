import { Utils } from '../utils.js';
import { Toast } from '../toast.js';

const PRESET_KEY = 'weavora_barcode_presets';
const SETTINGS_KEY = 'weavora_barcode_settings';

/**
 * ISO/IEC 15417 Code 128 Encoding Table (Values 0-106)
 * Generates crisp, offline, scanner-ready SVG barcodes for TSC thermal printers
 */
const CODE128_PATTERNS = [
    '212222', '222122', '222221', '121223', '121322', '131222', '122213', '122312', '132212', '221213',
    '221312', '231212', '112232', '122132', '122231', '113222', '123122', '123221', '223211', '221132',
    '221231', '213212', '223112', '312131', '311222', '321122', '321221', '312212', '322112', '322211',
    '212123', '212321', '232121', '111323', '131123', '131321', '112313', '132113', '132311', '211313',
    '231113', '231311', '112133', '112331', '132131', '113123', '113321', '133121', '313121', '211331',
    '231131', '213113', '213311', '213131', '311123', '311321', '331121', '312113', '312311', '332111',
    '314111', '221411', '431111', '111224', '111422', '121124', '121421', '141122', '141221', '112214',
    '112412', '122114', '122411', '142112', '142211', '241211', '221114', '413111', '241112', '134111',
    '111242', '121142', '121241', '114212', '124112', '124211', '411212', '421112', '421211', '212141',
    '214121', '412121', '111143', '111341', '131141', '114113', '114311', '411113', '411311', '113141',
    '114131', '311141', '411131', '211412', '211214', '211232', '2331112'
];

function buildCode128Svg(rawText, barHeight = 36) {
    const clean = String(rawText || '')
        .replace(/[^\x20-\x7E]/g, '')
        .trim();

    if (!clean) {
        return '<div class="bc-empty-barcode">Enter Barcode Code</div>';
    }

    const symbols = [104]; // Start B
    let checksum = 104;

    for (let i = 0; i < clean.length; i++) {
        const val = clean.charCodeAt(i) - 32;
        symbols.push(val);
        checksum += val * (i + 1);
    }

    symbols.push(checksum % 103); // Check digit
    symbols.push(106);            // Stop

    const quietZone = 8;
    let x = quietZone;
    const rects = [];

    symbols.forEach(sym => {
        const pattern = CODE128_PATTERNS[sym] || '';
        for (let i = 0; i < pattern.length; i++) {
            const width = parseInt(pattern[i], 10);
            if (i % 2 === 0) {
                rects.push(`<rect x="${x}" y="0" width="${width}" height="${barHeight}" fill="#000000"/>`);
            }
            x += width;
        }
    });

    const totalWidth = x + quietZone;
    return `
        <svg class="bc-svg" viewBox="0 0 ${totalWidth} ${barHeight}" preserveAspectRatio="none" aria-label="Barcode ${Utils.escapeHtml(clean)}">
            <rect x="0" y="0" width="${totalWidth}" height="${barHeight}" fill="#ffffff"/>
            ${rects.join('')}
        </svg>
    `;
}

/**
 * Naming & Barcoding Module [5]
 * Standalone Sticker Designer & TSC Thermal Label Printer (No Stock Calculation)
 */
export const BarcodingModule = {
    topLine: '3.60 CM EMB. JHALAR',
    designName: 'RASHMIKA',
    barcodeCode: 'RASHMIKA-KT',
    copies: 4,
    layout: 'tsc-2up', // 'tsc-2up' | 'tsc-1up' | 'a4-grid'
    labelWidthMm: 50,
    labelHeightMm: 25,
    gapMm: 2,
    presets: [],
    presetSearch: '',
    _onExit: null,
    _keydownHandler: null,

    render() {
        return `
            <div class="workspace-container workspace-container--fixed" id="bcRoot">
                <div class="stock-header-row">
                    <div>
                        <h2 class="workspace-heading">Naming &amp; Barcoding</h2>
                        <p class="workspace-subheading">Design &amp; print saree sticker labels for TSC thermal printer (No stock impact)</p>
                    </div>
                    <button type="button" class="btn-secondary" id="bcBackBtn">← Gateway [Esc]</button>
                </div>

                <div class="tally-ledger-layout" style="grid-template-columns: 1.25fr 1fr;">
                    <!-- Left: Fixed Sticker Form -->
                    <div class="card tally-form-card">
                        <div class="card-title-row">
                            <h3>Sticker Details</h3>
                            <span class="card-subtitle"><kbd>Enter</kbd> next field · <kbd>Ctrl+P</kbd> Print</span>
                        </div>

                        <div class="tally-form-body">
                            <form id="bcForm" autocomplete="off">
                                <div class="tally-field-row">
                                    <label for="bcTopLine">Top Line (Work / Cut)</label>
                                    <input type="text" id="bcTopLine" placeholder="e.g. 3.60 CM EMB. JHALAR" style="text-transform:uppercase;">
                                </div>

                                <div class="tally-field-row">
                                    <label for="bcDesignName">Design Name</label>
                                    <input type="text" id="bcDesignName" placeholder="e.g. RASHMIKA" style="text-transform:uppercase;">
                                </div>

                                <div class="tally-field-row">
                                    <label for="bcCode">Barcode Code</label>
                                    <input type="text" id="bcCode" placeholder="e.g. RASHMIKA-KT" style="text-transform:uppercase;">
                                </div>

                                <div class="tally-field-row">
                                    <label for="bcCopies">Total Stickers (Copies)</label>
                                    <input type="number" id="bcCopies" min="1" max="1000" value="4">
                                </div>

                                <div class="tally-field-row">
                                    <label for="bcLayout">Printer Roll Format</label>
                                    <select id="bcLayout">
                                        <option value="tsc-2up">TSC 2-Up Roll (2 Stickers / Row)</option>
                                        <option value="tsc-1up">TSC 1-Up Roll (1 Sticker / Row)</option>
                                        <option value="a4-grid">A4 Sheet (3-Column Grid)</option>
                                    </select>
                                </div>

                                <div class="tally-field-row" id="bcSizeRow">
                                    <label>1 Sticker Size (mm)</label>
                                    <div style="display:grid; grid-template-columns:1fr 1fr 1fr; gap:8px;">
                                        <input type="number" id="bcWidthMm" min="20" max="110" title="Width (mm)" placeholder="W mm">
                                        <input type="number" id="bcHeightMm" min="15" max="100" title="Height (mm)" placeholder="H mm">
                                        <input type="number" id="bcGapMm" min="0" max="15" title="Center Gap (mm)" placeholder="Gap mm">
                                    </div>
                                </div>

                                <div class="tally-form-actions" style="justify-content:space-between;">
                                    <button type="button" class="btn-secondary" id="bcSavePresetBtn">Save Label Only</button>
                                    <div style="display:flex; gap:10px;">
                                        <button type="button" class="btn-secondary" id="bcClearBtn">Clear</button>
                                        <button type="button" class="btn-primary" id="bcPrintBtn">Print Stickers [Ctrl+P]</button>
                                    </div>
                                </div>
                            </form>
                        </div>
                    </div>

                    <!-- Right: Live TSC Preview + Saved Label Presets -->
                    <aside class="tally-side-panel" aria-label="Live Sticker Preview and Presets">
                        <div class="tally-side-header">
                            <span>Live TSC Sticker Preview</span>
                            <span class="tally-sub" id="bcPreviewModeTag">2-Up Roll</span>
                        </div>

                        <div style="padding:14px; background:#EFE6DD; border-bottom:1px solid var(--line); flex-shrink:0;">
                            <div id="bcLivePreview" style="display:flex; justify-content:center; gap:8px; flex-wrap:wrap;"></div>
                        </div>

                        <div class="register-toolbar" style="padding:10px 14px 6px; margin-bottom:0; border-bottom:1px solid var(--line);">
                            <span style="font-size:12.5px; font-weight:700; color:var(--wine-deep);">Saved Labels (<span id="bcPresetCount">0</span>)</span>
                            <input type="text" id="bcPresetSearch" placeholder="Search saved..." style="width:155px; height:32px; font-size:12px;">
                        </div>

                        <div class="tally-side-list" id="bcPresetList"></div>
                        <div class="tally-side-footer">
                            Click any saved label to load &amp; reprint quickly
                        </div>
                    </aside>
                </div>
            </div>
        `;
    },

    mount(context = {}) {
        this._onExit = typeof context.onExit === 'function' ? context.onExit : null;
        this._loadData();
        this._syncInputsFromState();
        this._renderPreview();
        this._renderPresets();
        this._bindEvents();

        setTimeout(() => {
            document.getElementById('bcTopLine')?.focus();
            document.getElementById('bcTopLine')?.select();
        }, 30);
    },

    unmount() {
        if (this._keydownHandler) {
            document.removeEventListener('keydown', this._keydownHandler);
            this._keydownHandler = null;
        }
    },

    _loadData() {
        try {
            const rawPresets = localStorage.getItem(PRESET_KEY);
            const parsed = rawPresets ? JSON.parse(rawPresets) : null;
            this.presets = Array.isArray(parsed) ? parsed : [];
        } catch (_) {
            this.presets = [];
        }

        try {
            const rawSettings = localStorage.getItem(SETTINGS_KEY);
            const cfg = rawSettings ? JSON.parse(rawSettings) : null;
            if (cfg && typeof cfg === 'object') {
                this.layout = cfg.layout || 'tsc-2up';
                this.labelWidthMm = Number(cfg.labelWidthMm) || 50;
                this.labelHeightMm = Number(cfg.labelHeightMm) || 25;
                this.gapMm = Number.isFinite(Number(cfg.gapMm)) ? Number(cfg.gapMm) : 2;
            }
        } catch (_) {}
    },

    _saveSettings() {
        try {
            localStorage.setItem(SETTINGS_KEY, JSON.stringify({
                layout: this.layout,
                labelWidthMm: this.labelWidthMm,
                labelHeightMm: this.labelHeightMm,
                gapMm: this.gapMm
            }));
        } catch (_) {}
    },

    _savePresets() {
        try {
            localStorage.setItem(PRESET_KEY, JSON.stringify(this.presets));
        } catch (e) {
            console.error('Barcode preset save error:', e);
        }
    },

    _syncInputsFromState() {
        const setVal = (id, val) => {
            const el = document.getElementById(id);
            if (el) el.value = val;
        };

        setVal('bcTopLine', this.topLine);
        setVal('bcDesignName', this.designName);
        setVal('bcCode', this.barcodeCode);
        setVal('bcCopies', this.copies);
        setVal('bcLayout', this.layout);
        setVal('bcWidthMm', this.labelWidthMm);
        setVal('bcHeightMm', this.labelHeightMm);
        setVal('bcGapMm', this.gapMm);

        const sizeRow = document.getElementById('bcSizeRow');
        if (sizeRow) sizeRow.classList.toggle('hidden', this.layout === 'a4-grid');
    },

    _syncStateFromInputs() {
        const topEl = document.getElementById('bcTopLine');
        const designEl = document.getElementById('bcDesignName');
        const codeEl = document.getElementById('bcCode');
        const copiesEl = document.getElementById('bcCopies');
        const layoutEl = document.getElementById('bcLayout');
        const wEl = document.getElementById('bcWidthMm');
        const hEl = document.getElementById('bcHeightMm');
        const gEl = document.getElementById('bcGapMm');

        this.topLine = (topEl?.value || '').trim().toUpperCase();
        this.designName = (designEl?.value || '').trim().toUpperCase();
        this.barcodeCode = (codeEl?.value || '').trim().toUpperCase();
        this.copies = Math.max(1, parseInt(copiesEl?.value, 10) || 1);
        this.layout = layoutEl?.value || 'tsc-2up';
        this.labelWidthMm = Math.max(20, Number(wEl?.value) || 50);
        this.labelHeightMm = Math.max(15, Number(hEl?.value) || 25);
        this.gapMm = Math.max(0, Number(gEl?.value) || 0);

        const sizeRow = document.getElementById('bcSizeRow');
        if (sizeRow) sizeRow.classList.toggle('hidden', this.layout === 'a4-grid');

        this._saveSettings();
    },

    _buildSingleStickerHtml(topLine, designName, barcodeCode) {
        const svg = buildCode128Svg(barcodeCode, 34);
        return `
            <div class="tsc-sticker">
                ${topLine ? `<div class="tsc-top">${Utils.escapeHtml(topLine)}</div>` : ''}
                ${designName ? `<div class="tsc-design">${Utils.escapeHtml(designName)}</div>` : ''}
                <div class="tsc-bars">${svg}</div>
                <div class="tsc-code">${Utils.escapeHtml(barcodeCode)}</div>
            </div>
        `;
    },

    _renderPreview() {
        const previewEl = document.getElementById('bcLivePreview');
        const tagEl = document.getElementById('bcPreviewModeTag');
        if (!previewEl) return;

        const code = this.barcodeCode || this.designName;
        const single = this._buildSingleStickerHtml(this.topLine, this.designName, code);

        const modeLabels = {
            'tsc-2up': '2-Up Roll',
            'tsc-1up': '1-Up Roll',
            'a4-grid': 'A4 Sheet'
        };
        if (tagEl) tagEl.textContent = modeLabels[this.layout] || '2-Up Roll';

        const boxStyle = `
            width: 178px;
            min-height: 92px;
            background: #ffffff;
            border: 1px dashed #bdb2aa;
            border-radius: 5px;
            padding: 5px 7px;
            display: flex;
            flex-direction: column;
            align-items: center;
            justify-content: center;
            text-align: center;
            color: #000000;
            font-family: Arial, Helvetica, sans-serif;
            box-shadow: 0 2px 6px rgba(0,0,0,0.08);
        `;

        const innerCss = `
            <style>
                #bcLivePreview .tsc-sticker { width:100%; display:flex; flex-direction:column; align-items:center; justify-content:center; gap:1px; }
                #bcLivePreview .tsc-top { font-size:9px; font-weight:700; letter-spacing:0.2px; line-height:1.15; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; max-width:100%; }
                #bcLivePreview .tsc-design { font-size:12.5px; font-weight:800; letter-spacing:0.4px; line-height:1.15; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; max-width:100%; }
                #bcLivePreview .tsc-bars { width:92%; height:30px; margin:2px 0 1px; display:flex; align-items:center; justify-content:center; }
                #bcLivePreview .tsc-bars .bc-svg { width:100%; height:100%; display:block; }
                #bcLivePreview .tsc-code { font-size:10.5px; font-weight:700; letter-spacing:0.4px; line-height:1.15; }
                #bcLivePreview .bc-empty-barcode { font-size:10px; color:#888; border:1px dashed #ccc; padding:4px 8px; }
            </style>
        `;

        if (this.layout === 'tsc-2up') {
            previewEl.innerHTML = `${innerCss}
                <div style="${boxStyle}">${single}</div>
                <div style="${boxStyle}">${single}</div>
            `;
        } else {
            previewEl.innerHTML = `${innerCss}<div style="${boxStyle}">${single}</div>`;
        }
    },

    _saveCurrentPreset(silent = false) {
        this._syncStateFromInputs();
        const code = this.barcodeCode || this.designName;
        if (!this.designName && !code) {
            if (!silent) Toast.error('Please enter Design Name or Barcode Code');
            return false;
        }

        const existingIdx = this.presets.findIndex(
            p => p.barcodeCode === code && p.designName === this.designName && p.topLine === this.topLine
        );

        const record = {
            id: existingIdx >= 0 ? this.presets[existingIdx].id : `bc_${Date.now()}`,
            topLine: this.topLine,
            designName: this.designName,
            barcodeCode: code,
            copies: this.copies,
            updatedAt: new Date().toISOString()
        };

        if (existingIdx >= 0) {
            this.presets.splice(existingIdx, 1);
        }
        this.presets.unshift(record);
        if (this.presets.length > 60) {
            this.presets = this.presets.slice(0, 60);
        }

        this._savePresets();
        this._renderPresets();
        if (!silent) Toast.success(`Label "${code}" saved`);
        return true;
    },

    _renderPresets() {
        const listEl = document.getElementById('bcPresetList');
        const cntEl = document.getElementById('bcPresetCount');
        if (!listEl) return;

        const q = (this.presetSearch || '').trim().toLowerCase();
        const filtered = this.presets.filter(p =>
            !q || `${p.topLine} ${p.designName} ${p.barcodeCode}`.toLowerCase().includes(q)
        );

        if (cntEl) cntEl.textContent = String(this.presets.length);

        if (filtered.length === 0) {
            listEl.innerHTML = '<div class="side-list-empty">No saved labels yet. Print or Save a label to reuse it here.</div>';
            return;
        }

        listEl.innerHTML = filtered
            .map(p => `
                <div class="side-list-item" style="cursor:pointer;" data-load-id="${Utils.escapeHtml(p.id)}">
                    <span class="side-item-name">
                        <strong>${Utils.escapeHtml(p.designName || p.barcodeCode)}</strong>
                        <span class="jwt-sub-meta">${Utils.escapeHtml(p.barcodeCode)}</span>
                        ${p.topLine ? `<div style="font-size:11px; color:var(--muted);">${Utils.escapeHtml(p.topLine)}</div>` : ''}
                    </span>
                    <span style="display:flex; align-items:center; gap:6px;">
                        <span class="side-item-tag">${p.copies || 4} Pc</span>
                        <button type="button" class="btn-icon-remove" data-del-id="${Utils.escapeHtml(p.id)}" title="Delete preset">✕</button>
                    </span>
                </div>
            `)
            .join('');
    },

    printStickers() {
        this._syncStateFromInputs();
        const code = this.barcodeCode || this.designName;

        if (!code) {
            Toast.error('Please enter Design Name or Barcode Code to print');
            document.getElementById('bcDesignName')?.focus();
            return;
        }

        // Save preset silently so user can reprint anytime
        this._saveCurrentPreset(true);

        const win = window.open('', '_blank', 'width=820,height=650');
        if (!win) {
            Toast.warning('Popup blocked! Please allow popups in browser to print stickers.');
            return;
        }

        const singleHtml = this._buildSingleStickerHtml(this.topLine, this.designName, code);
        const totalCopies = this.copies;
        const w = this.labelWidthMm;
        const h = this.labelHeightMm;
        const gap = this.gapMm;

        let pageCss = '';
        let bodyHtml = '';

        if (this.layout === 'tsc-2up') {
            const totalPageWidth = w * 2 + gap;
            pageCss = `
                @page { size: ${totalPageWidth}mm ${h}mm; margin: 0; }
                body { margin: 0; padding: 0; }
                .row-2up {
                    width: ${totalPageWidth}mm;
                    height: ${h}mm;
                    display: grid;
                    grid-template-columns: ${w}mm ${w}mm;
                    column-gap: ${gap}mm;
                    page-break-after: always;
                    break-after: page;
                    overflow: hidden;
                }
                .row-2up:last-child { page-break-after: auto; break-after: auto; }
                .cell {
                    width: ${w}mm;
                    height: ${h}mm;
                    padding: 1.2mm 2mm;
                    display: flex;
                    align-items: center;
                    justify-content: center;
                    overflow: hidden;
                }
            `;

            const rows = [];
            for (let i = 0; i < totalCopies; i += 2) {
                const leftCell = `<div class="cell">${singleHtml}</div>`;
                const rightCell = (i + 1 < totalCopies)
                    ? `<div class="cell">${singleHtml}</div>`
                    : '<div class="cell"></div>';
                rows.push(`<div class="row-2up">${leftCell}${rightCell}</div>`);
            }
            bodyHtml = rows.join('');
        } else if (this.layout === 'tsc-1up') {
            pageCss = `
                @page { size: ${w}mm ${h}mm; margin: 0; }
                body { margin: 0; padding: 0; }
                .row-1up {
                    width: ${w}mm;
                    height: ${h}mm;
                    padding: 1.2mm 2mm;
                    display: flex;
                    align-items: center;
                    justify-content: center;
                    page-break-after: always;
                    break-after: page;
                    overflow: hidden;
                }
                .row-1up:last-child { page-break-after: auto; break-after: auto; }
            `;
            bodyHtml = Array.from({ length: totalCopies }, () => `<div class="row-1up">${singleHtml}</div>`).join('');
        } else {
            pageCss = `
                @page { size: A4; margin: 8mm; }
                body { margin: 0; padding: 0; }
                .a4-grid {
                    display: grid;
                    grid-template-columns: repeat(3, 1fr);
                    gap: 4mm;
                }
                .a4-cell {
                    border: 1px dashed #ccc;
                    height: ${h}mm;
                    padding: 2mm 3mm;
                    display: flex;
                    align-items: center;
                    justify-content: center;
                    break-inside: avoid;
                }
            `;
            const cells = Array.from({ length: totalCopies }, () => `<div class="a4-cell">${singleHtml}</div>`).join('');
            bodyHtml = `<div class="a4-grid">${cells}</div>`;
        }

        win.document.open();
        win.document.write(`
            <!DOCTYPE html>
            <html lang="en">
            <head>
                <meta charset="UTF-8">
                <title>Barcode Stickers - ${Utils.escapeHtml(code)}</title>
                <style>
                    * { box-sizing: border-box; }
                    ${pageCss}
                    .tsc-sticker {
                        width: 100%;
                        height: 100%;
                        display: flex;
                        flex-direction: column;
                        align-items: center;
                        justify-content: center;
                        text-align: center;
                        color: #000000;
                        font-family: Arial, Helvetica, sans-serif;
                        line-height: 1.1;
                    }
                    .tsc-top {
                        font-size: 7.5pt;
                        font-weight: 700;
                        letter-spacing: 0.2px;
                        white-space: nowrap;
                        overflow: hidden;
                        text-overflow: ellipsis;
                        max-width: 100%;
                        margin-bottom: 0.5mm;
                    }
                    .tsc-design {
                        font-size: 10.5pt;
                        font-weight: 800;
                        letter-spacing: 0.3px;
                        white-space: nowrap;
                        overflow: hidden;
                        text-overflow: ellipsis;
                        max-width: 100%;
                        margin-bottom: 0.8mm;
                    }
                    .tsc-bars {
                        width: 90%;
                        height: 7.5mm;
                        display: flex;
                        align-items: center;
                        justify-content: center;
                    }
                    .tsc-bars .bc-svg {
                        width: 100%;
                        height: 100%;
                        display: block;
                    }
                    .tsc-code {
                        font-size: 8.5pt;
                        font-weight: 700;
                        letter-spacing: 0.3px;
                        margin-top: 0.6mm;
                    }
                    @media screen {
                        body { background: #e5e7eb; padding: 12px; }
                        .row-2up, .row-1up { background: #fff; margin: 0 auto 8px; box-shadow: 0 1px 4px rgba(0,0,0,0.15); }
                        .a4-grid { background: #fff; padding: 8mm; max-width: 210mm; margin: 0 auto; }
                    }
                </style>
            </head>
            <body>
                ${bodyHtml}
                <script>
                    window.onload = function() {
                        setTimeout(function() { window.print(); }, 200);
                    };
                </script>
            </body>
            </html>
        `);
        win.document.close();
    },

    _bindEvents() {
        const backBtn = document.getElementById('bcBackBtn');
        const form = document.getElementById('bcForm');
        const topEl = document.getElementById('bcTopLine');
        const designEl = document.getElementById('bcDesignName');
        const codeEl = document.getElementById('bcCode');
        const copiesEl = document.getElementById('bcCopies');
        const layoutEl = document.getElementById('bcLayout');
        const wEl = document.getElementById('bcWidthMm');
        const hEl = document.getElementById('bcHeightMm');
        const gEl = document.getElementById('bcGapMm');
        const printBtn = document.getElementById('bcPrintBtn');
        const savePresetBtn = document.getElementById('bcSavePresetBtn');
        const clearBtn = document.getElementById('bcClearBtn');
        const presetSearchEl = document.getElementById('bcPresetSearch');
        const presetListEl = document.getElementById('bcPresetList');

        let codeManuallyEdited = false;

        if (form) form.addEventListener('submit', (e) => e.preventDefault());
        if (backBtn) backBtn.addEventListener('click', () => { if (this._onExit) this._onExit(); });

        if (designEl && codeEl) {
            codeEl.addEventListener('input', () => {
                codeManuallyEdited = Boolean(codeEl.value.trim());
            });
            designEl.addEventListener('input', () => {
                if (!codeManuallyEdited) {
                    codeEl.value = designEl.value.trim().toUpperCase();
                }
            });
        }

        [topEl, designEl, codeEl, copiesEl, wEl, hEl, gEl].forEach(el => {
            if (!el) return;
            el.addEventListener('input', () => {
                this._syncStateFromInputs();
                this._renderPreview();
            });
        });

        if (layoutEl) {
            layoutEl.addEventListener('change', () => {
                this._syncStateFromInputs();
                this._renderPreview();
            });
        }

        const fieldOrder = ['bcTopLine', 'bcDesignName', 'bcCode', 'bcCopies'];
        fieldOrder.forEach((id, idx) => {
            const el = document.getElementById(id);
            if (!el) return;
            el.addEventListener('keydown', (e) => {
                if (e.key === 'Enter') {
                    e.preventDefault();
                    if (idx < fieldOrder.length - 1) {
                        const nxt = document.getElementById(fieldOrder[idx + 1]);
                        nxt?.focus();
                        nxt?.select();
                    } else {
                        this.printStickers();
                    }
                }
            });
        });

        if (printBtn) printBtn.addEventListener('click', () => this.printStickers());
        if (savePresetBtn) savePresetBtn.addEventListener('click', () => this._saveCurrentPreset(false));

        if (clearBtn) {
            clearBtn.addEventListener('click', () => {
                this.topLine = '';
                this.designName = '';
                this.barcodeCode = '';
                this.copies = 4;
                codeManuallyEdited = false;
                this._syncInputsFromState();
                this._renderPreview();
                topEl?.focus();
            });
        }

        if (presetSearchEl) {
            presetSearchEl.addEventListener('input', () => {
                this.presetSearch = presetSearchEl.value;
                this._renderPresets();
            });
        }

        if (presetListEl) {
            presetListEl.addEventListener('click', (e) => {
                const delBtn = e.target.closest('[data-del-id]');
                if (delBtn) {
                    e.stopPropagation();
                    const id = delBtn.dataset.delId;
                    this.presets = this.presets.filter(p => p.id !== id);
                    this._savePresets();
                    this._renderPresets();
                    Toast.info('Saved label removed');
                    return;
                }

                const row = e.target.closest('[data-load-id]');
                if (!row) return;
                const preset = this.presets.find(p => p.id === row.dataset.loadId);
                if (!preset) return;

                this.topLine = preset.topLine || '';
                this.designName = preset.designName || '';
                this.barcodeCode = preset.barcodeCode || '';
                this.copies = preset.copies || 4;
                codeManuallyEdited = true;
                this._syncInputsFromState();
                this._renderPreview();
                copiesEl?.focus();
                copiesEl?.select();
            });
        }

        this._keydownHandler = (e) => {
            if (e.ctrlKey && (e.key || '').toLowerCase() === 'p') {
                e.preventDefault();
                this.printStickers();
                return;
            }

            const isGoBack =
                e.key === 'Escape' ||
                (e.key === 'Backspace' && !Utils.isEditableInput(e.target));

            if (isGoBack) {
                e.preventDefault();
                if (this._onExit) this._onExit();
            }
        };

        document.addEventListener('keydown', this._keydownHandler);
    }
};
