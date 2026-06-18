/**
 * EduTrack — Dashboard Controller (Cyber Glassmorphism Theme)
 */

let trendChart = null;
let pieChart   = null;
let barChart   = null;
let clusterChart = null;

// ─── Init on DOM ready ───────────────────────────────────────────
document.addEventListener('DOMContentLoaded', async () => {
    await initCharts();
    initLivePolling();
    await loadCourseFilter();
});

// ─── Chart Initialization ─────────────────────────────────────────
async function initCharts() {
    const data = window.DASHBOARD_DATA || {};

    // Trend line chart
    trendChart = renderTrendChart('trendChart', data.chartLabels || [], data.chartRates || []);

    // Cluster donut chart
    if (data.clusterCounts) {
        clusterChart = renderClusterChart('clusterChart', data.clusterCounts);
    }

    // Pie chart — load from last session
    await loadPieChart();

    // Bar chart — per-student rates
    await loadBarChart();

    // Heatmap
    renderHeatmap('heatmapContainer');
}

async function loadPieChart() {
    try {
        const resp = await fetch('/api/attendance/trend?days=7');
        const data = await resp.json();

        if (!data.session_ids || data.session_ids.length === 0) {
            renderPieChart('pieChart', 0, 0, 0);
            return;
        }

        const lastSessionId = data.session_ids[data.session_ids.length - 1];
        const lastRate = data.rates[data.rates.length - 1] || 0;
        renderPieChart('pieChart', Math.round(lastRate), Math.round(100 - lastRate), 0);
    } catch (e) {
        renderPieChart('pieChart', 0, 0, 0);
    }
}

async function loadBarChart() {
    try {
        const allStudentsResp = await fetch('/api/attendance/trend?days=90');
        const allData = await allStudentsResp.json();

        const labels = allData.labels || [];
        const rates  = allData.rates  || [];

        if (labels.length > 0) {
            barChart = renderBarChart('barChart', labels, rates);
        }
    } catch (e) {
        console.warn('Bar chart load failed:', e);
    }
}

// ─── Course filter ────────────────────────────────────────────────
async function loadCourseFilter() {
    try {
        const resp = await fetch('/api/courses');
        const courses = await resp.json();
        const select = document.getElementById('courseTrendFilter');
        if (select && courses.length > 0) {
            courses.forEach(c => {
                const opt = document.createElement('option');
                opt.value = c; opt.textContent = c;
                select.appendChild(opt);
            });
        }
    } catch(e) {}

    document.getElementById('courseTrendFilter')?.addEventListener('change', reloadTrend);
    document.getElementById('daysTrendFilter')?.addEventListener('change', reloadTrend);
}

async function reloadTrend() {
    const course = document.getElementById('courseTrendFilter')?.value || '';
    const days   = document.getElementById('daysTrendFilter')?.value || '30';
    try {
        const resp = await fetch(`/api/attendance/trend?course=${encodeURIComponent(course)}&days=${days}`);
        const data = await resp.json();
        if (trendChart) {
            trendChart.data.labels = data.labels;
            trendChart.data.datasets[0].data = data.rates;
            trendChart.update('active');
        }
    } catch (e) {}
}

// ─── Live Session Polling ─────────────────────────────────────────
function initLivePolling() {
    const sessionId = window.DASHBOARD_DATA?.liveSessionId;
    if (!sessionId) return;

    const indicator = document.getElementById('liveIndicator');
    if (indicator) indicator.style.display = 'flex';

    pollLiveSession(sessionId);
    setInterval(() => pollLiveSession(sessionId), 30000);
}

async function pollLiveSession(sessionId) {
    try {
        const resp = await fetch(`/api/session/${sessionId}/live`);
        const data = await resp.json();

        if (!data.is_live) return;

        const partEl = document.getElementById('liveParticipants');
        if (partEl) partEl.textContent = data.participant_count ?? '—';

        const durEl = document.getElementById('liveDuration');
        if (durEl) {
            const mins = Math.floor((data.duration_seconds || 0) / 60);
            const hrs  = Math.floor(mins / 60);
            const rem  = mins % 60;
            durEl.textContent = hrs > 0 ? `${hrs}h ${rem}m` : `${mins}m`;
        }
    } catch (e) {
        console.warn('Live poll failed:', e);
    }
}

// ─── Match Confirmation (Review Queue) ────────────────────────────
async function confirmMatch(recordId, studentId, zoomName, zoomEmail, confirmed) {
    const row = document.getElementById(`reviewRow${recordId}`);

    try {
        const resp = await fetch(`/students/${studentId}/link`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                zoom_name: zoomName,
                zoom_email: zoomEmail,
                record_id: recordId,
                confirmed: confirmed,
            }),
        });
        const data = await resp.json();

        if (data.success && row) {
            row.style.transition = 'opacity 0.4s, transform 0.4s';
            row.style.opacity = '0';
            row.style.transform = 'translateX(20px)';
            setTimeout(() => row.remove(), 400);

            Swal.fire({
                toast: true,
                position: 'bottom-end',
                icon: confirmed ? 'success' : 'info',
                title: confirmed ? 'Match confirmed' : 'Match rejected',
                showConfirmButton: false,
                timer: 3000,
                background: '#121629',
                color: '#f8fafc',
                iconColor: confirmed ? '#00f5a0' : '#ff4d6d'
            });
        }
    } catch (e) {
        Swal.fire({
            toast: true,
            position: 'bottom-end',
            icon: 'error',
            title: 'Failed to save confirmation',
            showConfirmButton: false,
            timer: 3000,
            background: '#121629',
            color: '#f8fafc'
        });
    }
}

// ─── Student Warnings ─────────────────────────────────────────────
function warnStudent(studentId, name) {
    Swal.fire({
        title: 'Send Warning?',
        text: `Are you sure you want to send an attendance warning email to ${name}?`,
        icon: 'warning',
        showCancelButton: true,
        confirmButtonColor: 'var(--clr-warning)',
        cancelButtonColor: 'rgba(255,255,255,0.1)',
        confirmButtonText: 'Yes, Send Warning',
        background: '#070a13',
        color: '#fff'
    }).then((result) => {
        if (result.isConfirmed) {
            Swal.fire({
                title: 'Sending warning email...',
                allowOutsideClick: false,
                didOpen: () => {
                    Swal.showLoading();
                }
            });

            fetch(`/students/${studentId}/warn`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                }
            })
            .then(res => {
                if (res.ok) return res.json();
                throw new Error('Failed to send email.');
            })
            .then(data => {
                Swal.fire({
                    title: 'Sent!',
                    text: data.message,
                    icon: 'success',
                    timer: 2000,
                    showConfirmButton: false
                });

                const row = document.getElementById(`studentRow${studentId}`);
                if (row) {
                    row.style.background = 'rgba(245, 158, 11, 0.08)';
                }
            })
            .catch(err => {
                Swal.fire('Error', err.message || 'Failed to send warning email.', 'error');
            });
        }
    });
}

// ─── Toast Helper ─────────────────────────────────────────────────
function showToast(message, type = 'success') {
    Swal.fire({
        toast: true,
        position: 'bottom-end',
        icon: type === 'danger' ? 'error' : (type === 'warning' ? 'warning' : 'success'),
        title: message,
        showConfirmButton: false,
        timer: 3500,
        background: '#121629',
        color: '#f8fafc'
    });
}
