import { JwtEngine } from '../jobwork-trail/jwtEngine.js';

/**
 * Dashboard Module - 100% Reconciled Live Metrics & Summary Badges
 * Uses JwtEngine.computeLiveState() so Dashboard, Stock In, and JobWork never mismatch.
 */
export const Dashboard = {
    render() {
        try {
            const snap = JwtEngine.computeLiveState();

            const leftCard1 = document.getElementById('leftCard1');
            const leftCard2 = document.getElementById('leftCard2');
            const rightCard1 = document.getElementById('rightCard1');
            const rightCard2 = document.getElementById('rightCard2');
            const dateLabel = document.getElementById('dashDateLabel');

            if (leftCard1) leftCard1.textContent = String(snap.totals.pending);
            if (leftCard2) leftCard2.textContent = '0';
            if (rightCard1) rightCard1.textContent = String(snap.totals.finished);
            if (rightCard2) rightCard2.textContent = '0';

            if (dateLabel) {
                dateLabel.textContent = new Date().toLocaleDateString('en-IN', {
                    weekday: 'short',
                    day: '2-digit',
                    month: 'short',
                    year: 'numeric'
                });
            }

            this.updateSummaryBadges();
        } catch (e) {
            console.error('Dashboard render error:', e);
        }
    },

    updateSummaryBadges() {
        try {
            const snap = JwtEngine.computeLiveState();
            const badges = document.getElementById('summaryBadges');
            if (!badges) return;

            badges.innerHTML = `
                <span class="badge badge-champagne">Godam Unfinished: ${snap.totals.raw} Pcs</span>
                <span class="badge badge-champagne">In JobWork: ${snap.totals.pending} Pcs</span>
                <span class="badge badge-champagne">Finished: ${snap.totals.finished} Pcs</span>
                ${snap.totals.lott > 0 ? `<span class="badge badge-champagne">Lott: ${snap.totals.lott} Pcs</span>` : ''}
                <span class="badge badge-wine">Total Stock: ${snap.totals.total} Pcs</span>
            `;
        } catch (e) {
            console.error('Dashboard updateBadges error:', e);
        }
    }
};
