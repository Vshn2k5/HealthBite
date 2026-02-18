/**
 * Module 5: Health Analytics Dashboard
 * HealthBite AI - JavaScript Controller
 * Handles charts, API calls, and real-time updates
 */

// Global state
let currentPeriod = 7;
let charts = {};
let analyticsData = {};

// API Endpoints
const API = {
    nutrition: '/api/analytics/nutrition',
    risk: '/api/analytics/risk',
    prediction: '/api/analytics/prediction',
    timeline: '/api/analytics/timeline',
    report: '/api/analytics/report'
};

// Initialize on DOM ready
document.addEventListener('DOMContentLoaded', () => {
    // Chart Defaults
    if (window.Chart) {
        Chart.defaults.color = '#94A3B8';
        Chart.defaults.borderColor = 'rgba(255,255,255,0.06)';
        Chart.defaults.font.family = 'Inter';
        Chart.defaults.font.size = 11;
    }

    // Sidebar User
    try {
        const user = JSON.parse(localStorage.getItem('user'));
        const userEl = document.getElementById('sidebar-user');
        if (user?.name && userEl) userEl.textContent = user.name;
    } catch (e) { }

    initDashboard();
});

async function initDashboard() {
    showSkeletons();
    await Promise.all([
        fetchNutritionData(),
        fetchRiskData(),
        fetchPredictions(),
        fetchTimeline()
    ]);
    lucide.createIcons();
}

// Period selector
function setPeriod(days) {
    currentPeriod = days;
    document.querySelectorAll('.time-period-tab').forEach(tab => {
        tab.classList.toggle('active', parseInt(tab.dataset.days) === days);
    });
    initDashboard();
}

// Skeleton loaders
function showSkeletons() {
    const skeletonHTML = '<div class="skeleton h-full w-full rounded-lg"></div>';
    document.querySelectorAll('canvas').forEach(c => {
        c.parentElement.innerHTML = skeletonHTML;
    });
}

// Fetch Nutrition Data
async function fetchNutritionData() {
    try {
        const res = await fetch(`${API.nutrition}?days=${currentPeriod}`);
        const data = await res.json();
        analyticsData.nutrition = data;
        renderNutritionCharts(data);
        updateStatCards(data);
    } catch (e) {
        console.error('Nutrition fetch error:', e);
    }
}

// Render Charts
function renderNutritionCharts(data) {
    renderCalorieTrendChart(data.daily_data);
    renderIntakeVsLimitChart(data);
    renderMacroDonutChart(data.macro_distribution);
    renderNutrientBars(data);
}

function renderCalorieTrendChart(dailyData) {
    const ctx = document.getElementById('calorieTrendChart');
    if (!ctx) return;

    const labels = dailyData.map(d => d.day_name);
    const calories = dailyData.map(d => d.calories);

    if (charts.calorieTrend) charts.calorieTrend.destroy();

    charts.calorieTrend = new Chart(ctx, {
        type: 'line',
        data: {
            labels,
            datasets: [{
                label: 'Calories',
                data: calories,
                borderColor: '#3b82f6',
                backgroundColor: 'rgba(59, 130, 246, 0.1)',
                fill: true,
                tension: 0.4,
                pointBackgroundColor: '#3b82f6',
                pointBorderColor: '#fff',
                pointBorderWidth: 2,
                pointRadius: 4,
                pointHoverRadius: 6
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: { display: false },
                tooltip: {
                    backgroundColor: 'rgba(15, 23, 42, 0.95)',
                    titleColor: '#fff',
                    bodyColor: '#94a3b8',
                    borderColor: 'rgba(255,255,255,0.1)',
                    borderWidth: 1,
                    padding: 12,
                    displayColors: false,
                    callbacks: {
                        label: ctx => `${ctx.raw.toLocaleString()} kcal`
                    }
                }
            },
            scales: {
                x: {
                    grid: { color: 'rgba(255,255,255,0.05)' },
                    ticks: { color: '#64748b', font: { size: 11 } }
                },
                y: {
                    grid: { color: 'rgba(255,255,255,0.05)' },
                    ticks: { color: '#64748b', font: { size: 11 } },
                    suggestedMin: 1500,
                    suggestedMax: 2800
                }
            }
        }
    });
}

function renderIntakeVsLimitChart(data) {
    const ctx = document.getElementById('intakeVsLimitChart');
    if (!ctx) return;

    const nutrients = ['Calories', 'Sugar', 'Sodium', 'Protein'];
    const intake = [
        data.averages.calories / 22,
        data.averages.sugar,
        data.averages.sodium / 23,
        data.averages.protein
    ];
    const limits = [100, 50, 100, 60];

    if (charts.intakeLimit) charts.intakeLimit.destroy();

    charts.intakeLimit = new Chart(ctx, {
        type: 'bar',
        data: {
            labels: nutrients,
            datasets: [
                {
                    label: 'Intake',
                    data: intake,
                    backgroundColor: intake.map((v, i) => v > limits[i] ? 'rgba(239, 68, 68, 0.8)' : 'rgba(59, 130, 246, 0.8)'),
                    borderRadius: 6,
                    barPercentage: 0.6
                },
                {
                    label: 'Limit',
                    data: limits,
                    backgroundColor: 'rgba(100, 116, 139, 0.3)',
                    borderRadius: 6,
                    barPercentage: 0.6
                }
            ]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: { legend: { display: false } },
            scales: {
                x: { grid: { display: false }, ticks: { color: '#64748b' } },
                y: { grid: { color: 'rgba(255,255,255,0.05)' }, ticks: { color: '#64748b' } }
            }
        }
    });
}

function renderMacroDonutChart(macros) {
    const ctx = document.getElementById('macroDonutChart');
    if (!ctx) return;

    if (charts.macroDonut) charts.macroDonut.destroy();

    charts.macroDonut = new Chart(ctx, {
        type: 'doughnut',
        data: {
            labels: ['Protein', 'Carbs', 'Fats'],
            datasets: [{
                data: [macros.protein, macros.carbs, macros.fats],
                backgroundColor: ['#10b981', '#3b82f6', '#f59e0b'],
                borderWidth: 0,
                cutout: '70%'
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: true,
            plugins: { legend: { display: false } }
        }
    });

    // Render legend
    const legend = document.getElementById('macro-legend');
    if (legend) {
        legend.innerHTML = `
            <div class="flex items-center justify-between">
                <span class="flex items-center gap-2 text-sm text-slate-300"><span class="w-3 h-3 rounded-full bg-emerald-500"></span>Protein</span>
                <span class="font-bold text-white">${macros.protein}%</span>
            </div>
            <div class="flex items-center justify-between">
                <span class="flex items-center gap-2 text-sm text-slate-300"><span class="w-3 h-3 rounded-full bg-brand-blue"></span>Carbs</span>
                <span class="font-bold text-white">${macros.carbs}%</span>
            </div>
            <div class="flex items-center justify-between">
                <span class="flex items-center gap-2 text-sm text-slate-300"><span class="w-3 h-3 rounded-full bg-amber-500"></span>Fats</span>
                <span class="font-bold text-white">${macros.fats}%</span>
            </div>
        `;
    }
}

function renderNutrientBars(data) {
    const container = document.getElementById('nutrient-bars');
    if (!container) return;

    const nutrients = [
        { name: 'Calories', current: data.averages.calories, limit: data.recommendations.calories, unit: 'kcal', color: 'blue' },
        { name: 'Sugar', current: data.averages.sugar, limit: data.recommendations.sugar, unit: 'g', color: 'amber' },
        { name: 'Sodium', current: data.averages.sodium, limit: data.recommendations.sodium, unit: 'mg', color: 'rose' },
        { name: 'Protein', current: data.averages.protein, limit: data.recommendations.protein, unit: 'g', color: 'emerald' }
    ];

    container.innerHTML = nutrients.map(n => {
        const pct = Math.min((n.current / n.limit) * 100, 100);
        const status = pct > 90 ? 'danger' : pct > 70 ? 'warning' : 'safe';
        const barColor = status === 'danger' ? 'bg-red-500' : status === 'warning' ? 'bg-amber-500' : `bg-${n.color}-500`;

        return `
            <div>
                <div class="flex justify-between text-sm mb-1.5">
                    <span class="text-slate-300">${n.name}</span>
                    <span class="font-semibold text-white">${n.current.toLocaleString()}${n.unit} / ${n.limit.toLocaleString()}${n.unit}</span>
                </div>
                <div class="h-2 bg-white/10 rounded-full overflow-hidden">
                    <div class="h-full ${barColor} rounded-full transition-all duration-500" style="width: ${pct}%"></div>
                </div>
            </div>
        `;
    }).join('');
}

function updateStatCards(data) {
    document.getElementById('avg-calories').textContent = data.averages.calories.toLocaleString();
    document.getElementById('avg-sugar').textContent = `${data.averages.sugar}g`;
    document.getElementById('total-meals').textContent = currentPeriod * 3;
}

// Fetch Risk Data
async function fetchRiskData() {
    try {
        const res = await fetch(API.risk);
        const data = await res.json();
        analyticsData.risk = data;
        document.getElementById('health-score').textContent = data.health_score;
        renderDiseaseRiskCards(data.risks);
    } catch (e) {
        console.error('Risk fetch error:', e);
    }
}

function renderDiseaseRiskCards(risks) {
    const container = document.getElementById('disease-risk-grid');
    if (!container) return;

    const icons = { diabetes: 'droplet', bp: 'heart', kidney: 'circle-dot', cholesterol: 'egg' };
    const colors = { optimal: 'emerald', stable: 'blue', elevated: 'amber', high: 'red' };

    container.innerHTML = risks.map(r => {
        const color = colors[r.status] || 'slate';
        const trendIcon = r.trend_direction === 'improving' ? 'trending-down' : r.trend_direction === 'worsening' ? 'trending-up' : 'minus';
        const trendColor = r.trend_direction === 'improving' ? 'text-emerald-400' : r.trend_direction === 'worsening' ? 'text-red-400' : 'text-slate-400';

        return `
            <div class="glass-card rounded-2xl p-5 disease-risk-card fade-in-up" data-disease="${r.disease}" tabindex="0" role="button" aria-label="${r.display_name} risk card">
                <div class="flex items-center justify-between mb-4">
                    <div class="flex items-center gap-3">
                        <div class="w-10 h-10 rounded-xl bg-${color}-500/20 flex items-center justify-center">
                            <i data-lucide="${icons[r.disease] || 'activity'}" class="w-5 h-5 text-${color}-500"></i>
                        </div>
                        <div>
                            <h4 class="font-semibold text-white">${r.display_name}</h4>
                            <span class="risk-badge ${r.status}">${r.status.toUpperCase()}</span>
                        </div>
                    </div>
                    <div class="text-right">
                        <p class="text-2xl font-bold text-white">${r.risk_score}</p>
                        <span class="text-xs ${trendColor} flex items-center justify-end gap-1">
                            <i data-lucide="${trendIcon}" class="w-3 h-3"></i>${r.trend_direction}
                        </span>
                    </div>
                </div>
                <div class="bg-white/5 rounded-lg p-3 mb-3">
                    <div class="flex justify-between text-xs mb-1">
                        <span class="text-slate-400">${r.primary_metric.name}</span>
                        <span class="font-semibold text-white">${r.primary_metric.value}</span>
                    </div>
                    <div class="text-[10px] text-slate-500">Target: ${r.primary_metric.target}</div>
                </div>
                <div class="flex justify-between text-xs text-slate-400">
                    <span>7D: ${r.forecast_7d}</span>
                    <span>30D: ${r.forecast_30d}</span>
                    <span class="text-brand-blue">Conf: ${Math.round(r.ml_confidence * 100)}%</span>
                </div>
            </div>
        `;
    }).join('');

    lucide.createIcons();
}

// Fetch Predictions
async function fetchPredictions() {
    try {
        const res = await fetch(API.prediction);
        const data = await res.json();
        analyticsData.predictions = data;
        renderAIAlerts(data.insights);
    } catch (e) {
        console.error('Predictions fetch error:', e);
    }
}

function renderAIAlerts(insights) {
    const container = document.getElementById('ai-alerts-container');
    if (!container) return;

    const severityConfig = {
        danger: { bg: 'bg-red-500/10', border: 'border-red-500/30', icon: 'alert-triangle', color: 'text-red-400' },
        warning: { bg: 'bg-amber-500/10', border: 'border-amber-500/30', icon: 'alert-circle', color: 'text-amber-400' },
        success: { bg: 'bg-emerald-500/10', border: 'border-emerald-500/30', icon: 'check-circle', color: 'text-emerald-400' }
    };

    container.innerHTML = insights.map(insight => {
        const cfg = severityConfig[insight.severity] || severityConfig.warning;
        return `
            <div class="insight-card ${insight.type} ${cfg.bg} border ${cfg.border} rounded-xl p-4 fade-in-up" role="alert">
                <div class="flex items-start gap-4">
                    <div class="w-10 h-10 rounded-xl ${cfg.bg} flex items-center justify-center flex-shrink-0">
                        <i data-lucide="${cfg.icon}" class="w-5 h-5 ${cfg.color}"></i>
                    </div>
                    <div class="flex-1 min-w-0">
                        <div class="flex items-center gap-2 mb-1">
                            <span class="insight-label ${insight.severity}">${insight.label}</span>
                            <span class="text-xs text-slate-500">${insight.time_ago}</span>
                        </div>
                        <p class="text-sm text-white mb-2">${insight.message}</p>
                        <div class="flex flex-wrap items-center gap-3 text-xs">
                            <span class="text-slate-400">Rule: <span class="text-slate-300">${insight.rule_trigger}</span></span>
                            <span class="text-slate-400">ML Prob: <span class="text-brand-blue font-semibold">${Math.round(insight.ml_probability * 100)}%</span></span>
                            ${insight.action ? `<button onclick="showExplanation('${insight.id}')" class="insight-action">${insight.action} <i data-lucide="arrow-right" class="w-3 h-3"></i></button>` : ''}
                        </div>
                    </div>
                </div>
            </div>
        `;
    }).join('');

    lucide.createIcons();
}

function showExplanation(insightId) {
    const insight = analyticsData.predictions?.insights?.find(i => i.id === insightId);
    if (!insight) return;
    alert(`Explanation:\n${insight.explanation}\n\nPrevention:\n${insight.prevention_suggestion}`);
}

// Fetch Timeline
async function fetchTimeline() {
    try {
        const res = await fetch(`${API.timeline}?days=${currentPeriod}`);
        const data = await res.json();
        analyticsData.timeline = data;
        renderTimeline(data.timeline);
    } catch (e) {
        console.error('Timeline fetch error:', e);
    }
}

function renderTimeline(timeline) {
    const container = document.getElementById('health-timeline');
    if (!container) return;

    container.innerHTML = `
        <div class="relative flex items-center justify-between py-8 px-4 min-w-[500px]">
            <div class="absolute left-8 right-8 top-1/2 h-0.5 bg-white/10 -translate-y-1/2"></div>
            ${timeline.map(day => `
                <div class="timeline-point ${day.is_today ? 'today' : ''} relative flex flex-col items-center cursor-pointer group" data-date="${day.date}" tabindex="0">
                    <span class="timeline-score absolute -top-8 text-sm font-bold ${day.is_today ? 'text-brand-blue' : 'text-white'} opacity-0 group-hover:opacity-100 transition">${day.health_score}</span>
                    <div class="timeline-dot w-4 h-4 rounded-full ${day.is_today ? 'bg-brand-blue ring-4 ring-brand-blue/30' : 'bg-white/20 border-2 border-white/30'} group-hover:scale-125 transition z-10"></div>
                    <span class="timeline-label mt-3 text-xs ${day.is_today ? 'text-brand-blue font-bold' : 'text-slate-500'}">${day.is_today ? 'Today' : day.day_name}</span>
                </div>
            `).join('')}
        </div>
    `;
}

// Download Report
async function downloadReport(type = 'full') {
    try {
        const res = await fetch(`${API.report}?type=${type}&days=${currentPeriod}`);
        const data = await res.json();

        // In production, this would trigger PDF download
        // For demo, show alert with report summary
        alert(`Health Report Generated!\n\nReport ID: ${data.report.report_id}\nHealth Score: ${data.report.summary.overall_health_score}\nPeriod: ${data.report.period_days} days\n\nRecommendations:\n${data.report.recommendations.join('\n')}`);
    } catch (e) {
        console.error('Report generation error:', e);
    }
}
