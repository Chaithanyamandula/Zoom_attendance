/**
 * EduTrack — Chart.js Factory Functions (Cyber Glassmorphism Theme)
 */

// Global Chart.js defaults
Chart.defaults.color = '#94a3b8';
Chart.defaults.borderColor = 'rgba(255,255,255,0.06)';
Chart.defaults.font.family = "'Plus Jakarta Sans', 'Outfit', system-ui, sans-serif";

const COLORS = {
    accent:  '#02ffd1', // Neon Cyan
    purple:  '#d946ef', // Royal Orchid Violet
    success: '#00f5a0', // Bright Emerald
    warning: '#f59e0b', // Amber
    danger:  '#ff4d6d', // Electric Rose
    info:    '#00f2fe',
    muted:   '#475569',
};

/**
 * Render the attendance trend line chart.
 */
function renderTrendChart(canvasId, labels, rates) {
    const ctx = document.getElementById(canvasId);
    if (!ctx) return null;

    return new Chart(ctx, {
        type: 'line',
        data: {
            labels,
            datasets: [{
                label: 'Attendance Rate (%)',
                data: rates,
                borderColor: COLORS.accent,
                backgroundColor: 'rgba(2, 255, 209, 0.08)',
                borderWidth: 2.5,
                pointBackgroundColor: COLORS.purple,
                pointBorderColor: '#070a13',
                pointBorderWidth: 2,
                pointRadius: 5,
                pointHoverRadius: 7,
                fill: true,
                tension: 0.4,
            }],
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: { display: false },
                tooltip: {
                    backgroundColor: '#111625',
                    borderColor: 'rgba(2, 255, 209, 0.2)',
                    borderWidth: 1,
                    padding: 12,
                    callbacks: {
                        label: ctx => ` ${ctx.parsed.y.toFixed(1)}% attendance`,
                    },
                },
            },
            scales: {
                x: {
                    grid: { color: 'rgba(255, 255, 255, 0.04)' },
                    ticks: { maxRotation: 45 },
                },
                y: {
                    min: 0, max: 100,
                    grid: { color: 'rgba(255, 255, 255, 0.04)' },
                    ticks: { callback: v => v + '%' },
                },
            },
            interaction: { intersect: false, mode: 'index' },
        },
    });
}

/**
 * Render the per-student bar chart.
 */
function renderBarChart(canvasId, labels, rates) {
    const ctx = document.getElementById(canvasId);
    if (!ctx || !labels.length) return null;

    // Color bars by rate
    const bgColors = rates.map(r =>
        r >= 75 ? 'rgba(0, 245, 160, 0.6)'
               : r >= 50 ? 'rgba(245, 158, 11, 0.6)'
                         : 'rgba(255, 77, 109, 0.6)'
    );
    const borderColors = rates.map(r =>
        r >= 75 ? COLORS.success : r >= 50 ? COLORS.warning : COLORS.danger
    );

    return new Chart(ctx, {
        type: 'bar',
        data: {
            labels,
            datasets: [{
                label: 'Attendance Rate (%)',
                data: rates,
                backgroundColor: bgColors,
                borderColor: borderColors,
                borderWidth: 1.5,
                borderRadius: 4,
            }],
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: { display: false },
                tooltip: {
                    backgroundColor: '#111625',
                    borderColor: 'rgba(255,255,255,0.1)',
                    borderWidth: 1,
                    callbacks: {
                        label: ctx => ` ${ctx.parsed.y.toFixed(1)}%`,
                    },
                },
            },
            scales: {
                x: { grid: { display: false }, ticks: { maxRotation: 45, font: { size: 10 } } },
                y: {
                    min: 0, max: 100,
                    grid: { color: 'rgba(255, 255, 255, 0.04)' },
                    ticks: { callback: v => v + '%' },
                },
            },
        },
    });
}

/**
 * Render the present/absent/partial pie chart.
 */
function renderPieChart(canvasId, present, absent, partial) {
    const ctx = document.getElementById(canvasId);
    if (!ctx) return null;

    return new Chart(ctx, {
        type: 'doughnut',
        data: {
            labels: ['Present', 'Absent', 'Partial'],
            datasets: [{
                data: [present, absent, partial],
                backgroundColor: [
                    'rgba(0, 245, 160, 0.75)',
                    'rgba(255, 77, 109, 0.75)',
                    'rgba(245, 158, 11, 0.75)',
                ],
                borderColor: [COLORS.success, COLORS.danger, COLORS.warning],
                borderWidth: 2,
                hoverOffset: 8,
            }],
        },
        options: {
            responsive: true,
            cutout: '65%',
            plugins: {
                legend: {
                    position: 'bottom',
                    labels: { padding: 12, usePointStyle: true, pointStyle: 'circle' },
                },
                tooltip: {
                    backgroundColor: '#111625',
                    borderColor: 'rgba(255,255,255,0.1)',
                    borderWidth: 1,
                    callbacks: {
                        label: ctx => {
                            const total = ctx.dataset.data.reduce((a, b) => a + b, 0);
                            const pct = total > 0 ? ((ctx.parsed / total) * 100).toFixed(1) : 0;
                            return ` ${ctx.label}: ${ctx.parsed} (${pct}%)`;
                        },
                    },
                },
            },
        },
    });
}

/**
 * Render K-Means student behavior clusters chart.
 */
function renderClusterChart(canvasId, clusterCounts) {
    const ctx = document.getElementById(canvasId);
    if (!ctx || !clusterCounts) return null;

    const labels = Object.keys(clusterCounts);
    const data = Object.values(clusterCounts);

    const bgColors = [
        'rgba(0, 245, 160, 0.75)', // Always Present (Green)
        'rgba(217, 70, 239, 0.75)', // Consistently Late/Short (Violet)
        'rgba(0, 242, 254, 0.75)',  // Irregular (Cyan)
        'rgba(255, 77, 109, 0.75)', // Chronically Absent (Red)
    ];
    const borderColors = [
        COLORS.success,
        COLORS.purple,
        '#00f2fe',
        COLORS.danger
    ];

    const legendContainer = document.getElementById('clusterLegend');
    if (legendContainer) {
        legendContainer.innerHTML = '';
        labels.forEach((label, idx) => {
            legendContainer.innerHTML += `
                <div class="legend-item">
                    <span class="legend-color" style="background: ${borderColors[idx]}"></span>
                    <span class="text-truncate">${label}: <strong>${data[idx]}</strong></span>
                </div>
            `;
        });
    }

    return new Chart(ctx, {
        type: 'doughnut',
        data: {
            labels: labels,
            datasets: [{
                data: data,
                backgroundColor: bgColors,
                borderColor: borderColors,
                borderWidth: 2,
                hoverOffset: 8,
            }],
        },
        options: {
            responsive: true,
            cutout: '65%',
            plugins: {
                legend: { display: false },
                tooltip: {
                    backgroundColor: '#111625',
                    borderColor: 'rgba(255,255,255,0.1)',
                    borderWidth: 1,
                    callbacks: {
                        label: ctx => {
                            const total = ctx.dataset.data.reduce((a, b) => a + b, 0);
                            const pct = total > 0 ? ((ctx.parsed / total) * 100).toFixed(1) : 0;
                            return ` ${ctx.label}: ${ctx.parsed} (${pct}%)`;
                        },
                    },
                },
            },
        },
    });
}

/**
 * Render a student's individual attendance mini chart.
 */
function renderStudentMiniChart(canvasId, labels, statuses, durations) {
    const ctx = document.getElementById(canvasId);
    if (!ctx) return null;

    return new Chart(ctx, {
        type: 'bar',
        data: {
            labels,
            datasets: [
                {
                    label: 'Present (1) / Absent (0)',
                    data: statuses,
                    backgroundColor: statuses.map(s =>
                        s === 1 ? 'rgba(0, 245, 160, 0.7)' : 'rgba(255, 77, 109, 0.5)'
                    ),
                    borderColor: statuses.map(s =>
                        s === 1 ? COLORS.success : COLORS.danger
                    ),
                    borderWidth: 1.5,
                    borderRadius: 4,
                    yAxisID: 'y',
                },
                {
                    label: 'Duration (min)',
                    data: durations,
                    type: 'line',
                    borderColor: COLORS.accent,
                    backgroundColor: 'transparent',
                    borderWidth: 2,
                    pointRadius: 3,
                    tension: 0.4,
                    yAxisID: 'y2',
                },
            ],
        },
        options: {
            responsive: true,
            plugins: {
                legend: { position: 'bottom', labels: { usePointStyle: true, font: { size: 10 } } },
            },
            scales: {
                y: {
                    min: 0, max: 1,
                    position: 'left',
                    ticks: { callback: v => v === 1 ? '✓' : '✗' },
                    grid: { color: 'rgba(255, 255, 255, 0.04)' },
                },
                y2: {
                    position: 'right',
                    grid: { display: false },
                    ticks: { callback: v => v + 'm' },
                },
            },
        },
    });
}

/**
 * Render the attendance heatmap (student × session grid).
 */
async function renderHeatmap(containerId) {
    const container = document.getElementById(containerId);
    if (!container) return;

    try {
        const [trendResp, sessionsResp] = await Promise.all([
            fetch('/api/attendance/trend?days=90'),
            fetch('/api/attendance/trend?days=90'),
        ]);
        const trendData = await trendResp.json();

        if (!trendData.labels || trendData.labels.length === 0) {
            container.innerHTML = '<p class="text-muted text-center py-3">No session data available for heatmap.</p>';
            return;
        }

        let html = '<div style="overflow-x:auto;"><table class="heatmap-table" style="border-collapse:separate; border-spacing:4px; width: 100%;">';
        html += '<tr><th style="text-align:left; color:#64748b; font-size:11px; padding-right:8px;">Session</th>';
        html += '<th style="color:#64748b; font-size:11px; padding:4px;">Attendance Rate</th></tr>';

        trendData.labels.forEach((label, i) => {
            const rate = trendData.rates[i];
            const color = rate >= 75 ? COLORS.success : rate >= 50 ? COLORS.warning : COLORS.danger;
            html += `<tr>
                <td style="font-size:11px; color:#94a3b8; padding-right:8px; white-space:nowrap; font-weight: 600;">${label}</td>
                <td>
                    <div style="display:flex; align-items:center; gap:8px;">
                        <div style="flex-grow:1; height:12px; background:rgba(0,0,0,0.2); border-radius:6px; overflow:hidden; border: 1px solid rgba(255,255,255,0.05);">
                            <div style="width:${rate}%; height:100%; background:${color}; border-radius:6px; transition:width 0.6s;"></div>
                        </div>
                        <span style="font-size:12px; font-weight:700; color:${color}; min-width: 45px; text-align: right;">${rate}%</span>
                    </div>
                </td>
            </tr>`;
        });

        html += '</table></div>';
        container.innerHTML = html;
    } catch (e) {
        container.innerHTML = '<p class="text-muted text-center py-3">Heatmap unavailable.</p>';
    }
}
