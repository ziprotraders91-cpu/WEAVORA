import { Utils } from '../js/utils.js';
import { Toast } from '../js/toast.js';
import { JwtEngine } from './jwtEngine.js';

/**
 * Jobwork Print Module
 * Generates clean A4/A5 printable Job Work Challans, Swarovski Outstation Challans, and Packing Slips
 */
export const JwtPrint = {
    _openPrintWindow(title, bodyHtml) {
        const win = window.open('', '_blank', 'width=860,height=720');
        if (!win) {
            Toast.warning('Popup blocked! Please allow popups in browser to print.');
            return;
        }

        win.document.open();
        win.document.write(`
            <!DOCTYPE html>
            <html lang="en">
            <head>
                <meta charset="UTF-8">
                <title>${Utils.escapeHtml(title)}</title>
                <style>
                    * { box-sizing: border-box; }
                    body {
                        margin: 0;
                        padding: 20px;
                        font-family: Inter, Arial, sans-serif;
                        color: #1f1a1c;
                        background: #fff;
                    }
                    .doc-box {
                        max-width: 780px;
                        margin: 0 auto 24px;
                        border: 2px solid #512631;
                        border-radius: 8px;
                        padding: 20px 24px;
                    }
                    .doc-header {
                        display: flex;
                        justify-content: space-between;
                        align-items: flex-start;
                        border-bottom: 2px solid #C49A78;
                        padding-bottom: 12px;
                        margin-bottom: 14px;
                        gap: 16px;
                    }
                    .firm-title {
                        font-family: Georgia, serif;
                        font-size: 22px;
                        font-weight: 700;
                        color: #512631;
                        margin: 0 0 4px;
                    }
                    .doc-badge {
                        background: #512631;
                        color: #fff;
                        padding: 5px 12px;
                        border-radius: 4px;
                        font-size: 12px;
                        font-weight: 700;
                        letter-spacing: 0.8px;
                        text-transform: uppercase;
                        white-space: nowrap;
                    }
                    .meta-line {
                        font-size: 12px;
                        color: #4b4245;
                        line-height: 1.5;
                    }
                    .info-grid {
                        display: grid;
                        grid-template-columns: 1fr 1fr;
                        gap: 14px;
                        margin-bottom: 16px;
                        padding: 10px 12px;
                        background: #FAF5F0;
                        border: 1px solid #E9DFD8;
                        border-radius: 6px;
                        font-size: 12.5px;
                    }
                    table {
                        width: 100%;
                        border-collapse: collapse;
                        margin-top: 8px;
                        font-size: 13px;
                    }
                    th, td {
                        border: 1px solid #d6c8be;
                        padding: 8px 10px;
                        text-align: left;
                    }
                    th {
                        background: #512631;
                        color: #fff;
                        font-size: 11.5px;
                        text-transform: uppercase;
                        letter-spacing: 0.4px;
                    }
                    .num { text-align: right; font-variant-numeric: tabular-nums; }
                    .total-row td {
                        background: #FAF5F0;
                        font-weight: 700;
                        font-size: 14px;
                    }
                    .sign-row {
                        display: flex;
                        justify-content: space-between;
                        margin-top: 38px;
                        font-size: 12px;
                        color: #4b4245;
                    }
                    .sign-box {
                        border-top: 1px solid #777;
                        padding-top: 6px;
                        min-width: 170px;
                        text-align: center;
                    }
                    .page-break { page-break-after: always; }
                    @media print {
                        body { padding: 0; }
                        .no-print { display: none !important; }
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

    _buildOutstationChallanHtml(voucher) {
        const firm = JwtEngine.getFirmProfile(voucher.firmId, voucher.firmName);
        const worker = JwtEngine.getJobworkWorkers().find(w => w.id === voucher.workerId) || {
            name: voucher.workerName,
            gst: '',
            mobile: '',
            address: ''
        };

        const items = Array.isArray(voucher.items) ? voucher.items : [];
        const rowsHtml = items
            .map((it, i) => `
                <tr>
                    <td>${i + 1}</td>
                    <td>${Utils.escapeHtml(it.maker)}</td>
                    <td><strong>${Utils.escapeHtml(it.saree)}</strong></td>
                    <td>${Utils.escapeHtml(JwtEngine.formatTrail(it.doneStages, 'unfinished'))}</td>
                    <td class="num"><strong>${JwtEngine.safeInt(it.qty)}</strong></td>
                </tr>
            `)
            .join('');

        return `
            <div class="doc-box">
                <div class="doc-header">
                    <div>
                        <h1 class="firm-title">${Utils.escapeHtml(firm.name)}</h1>
                        <div class="meta-line">
                            ${firm.address ? `${Utils.escapeHtml(firm.address)}<br>` : ''}
                            ${firm.mobile ? `Mob: ${Utils.escapeHtml(firm.mobile)}` : ''}
                            ${firm.gst ? ` &nbsp;|&nbsp; GSTIN: <strong>${Utils.escapeHtml(firm.gst)}</strong>` : ''}
                        </div>
                    </div>
                    <div class="doc-badge">JOB WORK CHALLAN</div>
                </div>

                <div class="info-grid">
                    <div>
                        <strong>To (Jobworker):</strong> ${Utils.escapeHtml(worker.name)}<br>
                        <span class="meta-line">
                            Process: ${Utils.escapeHtml(voucher.groupName)}<br>
                            ${worker.address ? `${Utils.escapeHtml(worker.address)}<br>` : ''}
                            ${worker.mobile ? `Mob: ${Utils.escapeHtml(worker.mobile)}` : ''}
                            ${worker.gst ? ` &nbsp;|&nbsp; GSTIN: ${Utils.escapeHtml(worker.gst)}` : ''}
                        </span>
                    </div>
                    <div>
                        <strong>Challan No.:</strong> ${Utils.escapeHtml(voucher.jwNo || '-')}<br>
                        <strong>Date:</strong> ${Utils.escapeHtml(Utils.formatDate(voucher.date))}<br>
                        <strong>Transport:</strong> ${Utils.escapeHtml(voucher.transport || '-')}<br>
                        <strong>L.R. No.:</strong> ${Utils.escapeHtml(voucher.lrNo || '-')}
                        ${voucher.designNote ? `<br><strong>Note:</strong> ${Utils.escapeHtml(voucher.designNote)}` : ''}
                    </div>
                </div>

                <table>
                    <thead>
                        <tr>
                            <th style="width:45px;">#</th>
                            <th>Kariger / Loom</th>
                            <th>Design / Saree</th>
                            <th>Stage Trail</th>
                            <th class="num" style="width:85px;">Pcs</th>
                        </tr>
                    </thead>
                    <tbody>
                        ${rowsHtml}
                        <tr class="total-row">
                            <td colspan="4" class="num">TOTAL PIECES</td>
                            <td class="num">${JwtEngine.safeInt(voucher.totalQty)} Pcs</td>
                        </tr>
                    </tbody>
                </table>

                <div class="sign-row">
                    <div class="sign-box">Receiver's Signature</div>
                    <div class="sign-box">For ${Utils.escapeHtml(firm.name)}</div>
                </div>
            </div>
        `;
    },

    _buildPackingSlipHtml(voucher) {
        const items = Array.isArray(voucher.items) ? voucher.items : [];
        const rowsHtml = items
            .map((it, i) => `
                <tr>
                    <td>${i + 1}</td>
                    <td><strong>${Utils.escapeHtml(it.saree)}</strong></td>
                    <td>${Utils.escapeHtml(it.maker)}</td>
                    <td class="num"><strong>${JwtEngine.safeInt(it.qty)}</strong></td>
                </tr>
            `)
            .join('');

        return `
            <div class="doc-box">
                <div class="doc-header">
                    <div>
                        <h1 class="firm-title">PACKING SLIP</h1>
                        <div class="meta-line">
                            Party / Jobworker: <strong>${Utils.escapeHtml(voucher.workerName)}</strong> (${Utils.escapeHtml(voucher.groupName)})
                        </div>
                    </div>
                    <div class="doc-badge">${Utils.escapeHtml(voucher.jwNo || 'SLIP')}</div>
                </div>

                <div class="info-grid">
                    <div>
                        <strong>Date:</strong> ${Utils.escapeHtml(Utils.formatDate(voucher.date))}<br>
                        <strong>Transport:</strong> ${Utils.escapeHtml(voucher.transport || '-')}
                    </div>
                    <div>
                        <strong>L.R. No.:</strong> ${Utils.escapeHtml(voucher.lrNo || '-')}<br>
                        <strong>Note:</strong> ${Utils.escapeHtml(voucher.designNote || '-')}
                    </div>
                </div>

                <table>
                    <thead>
                        <tr>
                            <th style="width:45px;">#</th>
                            <th>Design / Saree</th>
                            <th>Kariger / Loom</th>
                            <th class="num" style="width:85px;">Pcs</th>
                        </tr>
                    </thead>
                    <tbody>
                        ${rowsHtml}
                        <tr class="total-row">
                            <td colspan="3" class="num">TOTAL PACKED</td>
                            <td class="num">${JwtEngine.safeInt(voucher.totalQty)} Pcs</td>
                        </tr>
                    </tbody>
                </table>
            </div>
        `;
    },

    _buildStandardSlipHtml(voucher) {
        const dirText = voucher.dir === 'out' ? 'OUT (GAYI)' : 'IN (WAPAS AAYI)';
        const items = Array.isArray(voucher.items) ? voucher.items : [];
        const rowsHtml = items
            .map((it, i) => {
                const trail = JwtEngine.formatTrail(it.doneStages, it.destBucket || 'unfinished');
                return `
                    <tr>
                        <td>${i + 1}</td>
                        <td>${Utils.escapeHtml(it.maker)}</td>
                        <td><strong>${Utils.escapeHtml(it.saree)}</strong></td>
                        <td>${Utils.escapeHtml(trail)}</td>
                        <td class="num"><strong>${JwtEngine.safeInt(it.qty)}</strong></td>
                    </tr>
                `;
            })
            .join('');

        return `
            <div class="doc-box">
                <div class="doc-header">
                    <div>
                        <h1 class="firm-title">WEAVORA — JOB WORK SLIP</h1>
                        <div class="meta-line">
                            Jobworker: <strong>${Utils.escapeHtml(voucher.workerName)}</strong> (${Utils.escapeHtml(voucher.groupName)})<br>
                            Date: ${Utils.escapeHtml(Utils.formatDate(voucher.date))}
                        </div>
                    </div>
                    <div class="doc-badge">${Utils.escapeHtml(voucher.groupName)} ${dirText}</div>
                </div>

                <table>
                    <thead>
                        <tr>
                            <th style="width:45px;">#</th>
                            <th>Kariger / Loom</th>
                            <th>Design / Saree</th>
                            <th>Stage / Status</th>
                            <th class="num" style="width:85px;">Pcs</th>
                        </tr>
                    </thead>
                    <tbody>
                        ${rowsHtml}
                        <tr class="total-row">
                            <td colspan="4" class="num">TOTAL PIECES</td>
                            <td class="num">${JwtEngine.safeInt(voucher.totalQty)} Pcs</td>
                        </tr>
                    </tbody>
                </table>

                <div class="sign-row">
                    <div class="sign-box">Jobworker Signature</div>
                    <div class="sign-box">Authorised Signatory</div>
                </div>
            </div>
        `;
    },

    printVoucher(voucher, mode = 'challan') {
        if (!voucher) return;

        if (voucher.isOutstation && voucher.dir === 'out') {
            if (mode === 'slip') {
                this._openPrintWindow(`Packing Slip ${voucher.jwNo || ''}`, this._buildPackingSlipHtml(voucher));
                return;
            }
            if (mode === 'both') {
                const combined = `
                    ${this._buildOutstationChallanHtml(voucher)}
                    <div class="page-break"></div>
                    ${this._buildPackingSlipHtml(voucher)}
                `;
                this._openPrintWindow(`Challan & Slip ${voucher.jwNo || ''}`, combined);
                return;
            }
            this._openPrintWindow(`Challan ${voucher.jwNo || ''}`, this._buildOutstationChallanHtml(voucher));
            return;
        }

        this._openPrintWindow(
            `${voucher.groupName} ${voucher.dir === 'out' ? 'Out' : 'In'} - ${voucher.workerName}`,
            this._buildStandardSlipHtml(voucher)
        );
    }
};
