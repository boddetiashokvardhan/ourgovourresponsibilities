/* =====================================================================
 * Our Government Our Responsibility (మన ప్రభుత్వం - మన బాధ్యత)
 * Powered by HackPulse Core (VIIT)
 * Offline SVG Data Visualization Charts for AP Budget & Expenditure
 * ===================================================================== */
window.OGOR = window.OGOR || {};

window.OGOR.Charts = {
  renderBudgetBars(container, budgetItems, lang) {
    if (!container || !budgetItems || !budgetItems.length) return;
    const maxVal = Math.max(...budgetItems.map((b) => b.allocatedCr), 1);

    const rows = budgetItems
      .map((b) => {
        const allocPct = Math.max(4, Math.round((b.allocatedCr / maxVal) * 100));
        const utilPct = Math.max(2, Math.round((b.utilizedCr / maxVal) * 100));
        const rate = Math.round((b.utilizedCr / b.allocatedCr) * 100);
        const label = lang === "te" ? b.deptTe : b.dept;
        return `
          <div class="chart-bar-row">
            <div class="chart-bar-head">
              <span class="chart-bar-label">
                <span class="chart-dot" style="background:${b.color}"></span>
                ${label}
              </span>
              <span class="chart-bar-val">
                <strong>₹${b.utilizedCr.toLocaleString("en-IN")} Cr</strong>
                <span class="muted"> / ₹${b.allocatedCr.toLocaleString("en-IN")} Cr (${rate}%)</span>
              </span>
            </div>
            <div class="chart-bar-track">
              <div class="chart-bar-alloc" style="width:${allocPct}%"></div>
              <div class="chart-bar-util" style="width:${utilPct}%;background:${b.color}"></div>
            </div>
            <div class="chart-bar-meta">RTI Ref: ${b.rtiRef} • Released: ₹${b.releasedCr.toLocaleString("en-IN")} Cr</div>
          </div>`;
      })
      .join("");

    container.innerHTML = `<div class="chart-bars-wrap">${rows}</div>`;
  },

  renderUtilizationDonut(container, allocated, utilized, lang) {
    if (!container) return;
    const pct = allocated > 0 ? Math.min(100, Math.round((utilized / allocated) * 100)) : 0;
    const r = 64;
    const circ = 2 * Math.PI * r;
    const dash = (pct / 100) * circ;
    const labelText = lang === "te" ? "వినియోగం" : "Utilized";

    container.innerHTML = `
      <div class="donut-wrap">
        <svg viewBox="0 0 180 180" width="180" height="180" class="donut-svg">
          <circle cx="90" cy="90" r="${r}" fill="none" stroke="#E2E8F0" stroke-width="18"></circle>
          <circle cx="90" cy="90" r="${r}" fill="none" stroke="url(#ogorDonutGrad)" stroke-width="18"
            stroke-linecap="round" stroke-dasharray="${dash} ${circ}" transform="rotate(-90 90 90)"></circle>
          <defs>
            <linearGradient id="ogorDonutGrad" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stop-color="#0F766E"/>
              <stop offset="100%" stop-color="#E07A16"/>
            </linearGradient>
          </defs>
          <text x="90" y="86" text-anchor="middle" font-size="30" font-weight="800" fill="#0B2545">${pct}%</text>
          <text x="90" y="108" text-anchor="middle" font-size="12" font-weight="600" fill="#64748B">${labelText}</text>
        </svg>
        <div class="donut-legend">
          <div><span class="chart-dot" style="background:#0F766E"></span>${lang === "te" ? "ఖర్చు" : "Spent"}: <strong>₹${utilized.toLocaleString("en-IN")} Cr</strong></div>
          <div><span class="chart-dot" style="background:#CBD5E1"></span>${lang === "te" ? "మిగిలినది" : "Remaining"}: <strong>₹${Math.max(0, allocated - utilized).toLocaleString("en-IN")} Cr</strong></div>
        </div>
      </div>`;
  }
};
