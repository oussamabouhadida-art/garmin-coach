/* ============================================
   GarminCoach — Main Application
   Navigation, Charts, Dashboard, Event Handlers
   ============================================ */

// ── State ────────────────────────
let profile = loadProfile();
let activities = generateActivityHistory(profile);

// ── Navigation ────────────────────────
document.querySelectorAll('.nav-item').forEach(item => {
  item.addEventListener('click', () => {
    const page = item.dataset.page;
    navigateTo(page);
  });
});

function navigateTo(page) {
  document.querySelectorAll('.nav-item').forEach(n => n.classList.remove('active'));
  document.querySelector(`.nav-item[data-page="${page}"]`).classList.add('active');
  document.querySelectorAll('.page').forEach(p => p.classList.remove('active'));
  document.getElementById(`page-${page}`).classList.add('active');

  // Re-render page-specific content
  if (page === 'dashboard') renderDashboard();
  if (page === 'history') renderHistory();
  if (page === 'profile') renderProfile();
}

// ── Toast ────────────────────────
function showToast(message) {
  const toast = document.getElementById('toast');
  toast.textContent = message;
  toast.classList.add('show');
  setTimeout(() => toast.classList.remove('show'), 3000);
}

// ── Date Display ────────────────────────
document.getElementById('current-date').textContent = new Date().toLocaleDateString('en-US', {
  weekday: 'long', year: 'numeric', month: 'long', day: 'numeric'
});

// ============================================
// Dashboard
// ============================================
function renderDashboard() {
  // Stats
  const thisWeek = activities.filter(a => {
    const weekAgo = new Date();
    weekAgo.setDate(weekAgo.getDate() - 7);
    return a.date >= weekAgo;
  });

  document.getElementById('stat-activities').textContent = thisWeek.length;
  const totalMin = thisWeek.reduce((s, a) => s + a.duration, 0);
  document.getElementById('stat-duration').textContent = formatDuration(totalMin);
  document.getElementById('stat-calories').textContent = thisWeek.reduce((s, a) => s + a.calories, 0).toLocaleString();
  const avgHR = thisWeek.length ? Math.round(thisWeek.reduce((s, a) => s + a.avgHR, 0) / thisWeek.length) : 0;
  document.getElementById('stat-avg-hr').textContent = avgHR + ' bpm';

  // Recent activities
  const recentEl = document.getElementById('recent-activities');
  recentEl.innerHTML = activities.slice(0, 5).map(a => activityItemHTML(a)).join('');

  // Charts
  renderWeeklyVolumeChart();
  renderSportDistributionChart();
  renderHRZonesChart();
  renderTrainingLoadChart();
}

function activityItemHTML(a) {
  return `
    <div class="activity-item">
      <div class="activity-icon ${a.sport}">${a.icon}</div>
      <div>
        <div class="activity-name">${a.name}</div>
        <div class="activity-date">${formatDate(a.date)}</div>
      </div>
      <div class="activity-metric"><strong>${formatDuration(a.duration)}</strong></div>
      <div class="activity-metric">${a.distance ? a.distance.toFixed(1) + ' km' : '—'}</div>
      <div class="activity-metric"><strong>${a.avgHR}</strong> bpm</div>
      <div class="activity-metric">${a.calories} cal</div>
    </div>
  `;
}

// ── Charts ────────────────────────
let charts = {};

function destroyChart(id) {
  if (charts[id]) { charts[id].destroy(); delete charts[id]; }
}

const chartDefaults = {
  responsive: true,
  maintainAspectRatio: false,
  plugins: {
    legend: { labels: { color: '#8b8fa3', font: { family: 'Inter', size: 12 } } },
  },
  scales: {
    x: { ticks: { color: '#5c6078', font: { family: 'Inter', size: 11 } }, grid: { color: 'rgba(42,45,58,0.5)' } },
    y: { ticks: { color: '#5c6078', font: { family: 'Inter', size: 11 } }, grid: { color: 'rgba(42,45,58,0.5)' } },
  },
};

function renderWeeklyVolumeChart() {
  destroyChart('weekly-volume');
  const ctx = document.getElementById('chart-weekly-volume').getContext('2d');

  // Group by week
  const weeks = [[], [], [], []];
  const now = new Date();
  activities.forEach(a => {
    const diffDays = Math.floor((now - a.date) / (1000 * 60 * 60 * 24));
    const weekIdx = Math.min(3, Math.floor(diffDays / 7));
    weeks[3 - weekIdx].push(a);
  });

  const labels = ['3 weeks ago', '2 weeks ago', 'Last week', 'This week'];
  const cfData = weeks.map(w => w.filter(a => a.sport === 'crossfit').reduce((s, a) => s + a.duration, 0));
  const runData = weeks.map(w => w.filter(a => a.sport === 'running').reduce((s, a) => s + a.duration, 0));
  const bikeData = weeks.map(w => w.filter(a => a.sport === 'cycling').reduce((s, a) => s + a.duration, 0));
  const swimData = weeks.map(w => w.filter(a => a.sport === 'swimming').reduce((s, a) => s + a.duration, 0));

  charts['weekly-volume'] = new Chart(ctx, {
    type: 'bar',
    data: {
      labels,
      datasets: [
        { label: 'CrossFit', data: cfData, backgroundColor: '#EF4444', borderRadius: 4 },
        { label: 'Running', data: runData, backgroundColor: '#3B82F6', borderRadius: 4 },
        { label: 'Cycling', data: bikeData, backgroundColor: '#F59E0B', borderRadius: 4 },
        { label: 'Swimming', data: swimData, backgroundColor: '#10B981', borderRadius: 4 },
      ],
    },
    options: {
      ...chartDefaults,
      plugins: { ...chartDefaults.plugins, tooltip: { mode: 'index', intersect: false } },
      scales: {
        ...chartDefaults.scales,
        x: { ...chartDefaults.scales.x, stacked: true },
        y: { ...chartDefaults.scales.y, stacked: true, title: { display: true, text: 'Minutes', color: '#5c6078' } },
      },
    },
  });
}

function renderSportDistributionChart() {
  destroyChart('sport-distribution');
  const ctx = document.getElementById('chart-sport-distribution').getContext('2d');

  const counts = { crossfit: 0, running: 0, cycling: 0, swimming: 0 };
  activities.forEach(a => { if (counts[a.sport] !== undefined) counts[a.sport]++; });

  charts['sport-distribution'] = new Chart(ctx, {
    type: 'doughnut',
    data: {
      labels: ['CrossFit', 'Running', 'Cycling', 'Swimming'],
      datasets: [{
        data: Object.values(counts),
        backgroundColor: ['#EF4444', '#3B82F6', '#F59E0B', '#10B981'],
        borderWidth: 0,
        spacing: 4,
      }],
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      cutout: '65%',
      plugins: {
        legend: { position: 'bottom', labels: { color: '#8b8fa3', font: { family: 'Inter', size: 12 }, padding: 16 } },
      },
    },
  });
}

function renderHRZonesChart() {
  destroyChart('hr-zones');
  const ctx = document.getElementById('chart-hr-zones').getContext('2d');

  const thisWeek = activities.filter(a => {
    const weekAgo = new Date();
    weekAgo.setDate(weekAgo.getDate() - 7);
    return a.date >= weekAgo;
  });

  const totals = { zone1: 0, zone2: 0, zone3: 0, zone4: 0, zone5: 0 };
  thisWeek.forEach(a => {
    if (a.hrZones) {
      Object.keys(totals).forEach(z => totals[z] += a.hrZones[z] || 0);
    }
  });

  const zones = getHRZones(profile);
  charts['hr-zones'] = new Chart(ctx, {
    type: 'bar',
    data: {
      labels: [zones.zone1.name, zones.zone2.name, zones.zone3.name, zones.zone4.name, zones.zone5.name],
      datasets: [{
        data: Object.values(totals),
        backgroundColor: [zones.zone1.color, zones.zone2.color, zones.zone3.color, zones.zone4.color, zones.zone5.color],
        borderRadius: 6,
        barThickness: 40,
      }],
    },
    options: {
      ...chartDefaults,
      indexAxis: 'y',
      plugins: { ...chartDefaults.plugins, legend: { display: false } },
      scales: {
        ...chartDefaults.scales,
        x: { ...chartDefaults.scales.x, title: { display: true, text: 'Minutes', color: '#5c6078' } },
      },
    },
  });
}

function renderTrainingLoadChart() {
  destroyChart('training-load');
  const ctx = document.getElementById('chart-training-load').getContext('2d');

  // Daily training load for last 28 days
  const now = new Date();
  const dailyLoad = [];
  const labels = [];

  for (let i = 27; i >= 0; i--) {
    const date = new Date(now);
    date.setDate(now.getDate() - i);
    const dayStr = date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
    labels.push(dayStr);

    const dayActivities = activities.filter(a =>
      a.date.toDateString() === date.toDateString()
    );
    const load = dayActivities.reduce((sum, a) => {
      const factor = a.avgHR ? (a.avgHR / 160) : 1;
      return sum + (a.duration * factor * factor);
    }, 0);
    dailyLoad.push(Math.round(load));
  }

  // 7-day rolling average
  const rolling = dailyLoad.map((_, i) => {
    const start = Math.max(0, i - 6);
    const slice = dailyLoad.slice(start, i + 1);
    return Math.round(slice.reduce((s, v) => s + v, 0) / slice.length);
  });

  charts['training-load'] = new Chart(ctx, {
    type: 'line',
    data: {
      labels,
      datasets: [
        {
          label: 'Daily Load',
          data: dailyLoad,
          borderColor: 'rgba(99,102,241,0.4)',
          backgroundColor: 'rgba(99,102,241,0.1)',
          fill: true,
          tension: 0.3,
          pointRadius: 2,
        },
        {
          label: '7-Day Avg',
          data: rolling,
          borderColor: '#00D4AA',
          borderWidth: 2,
          tension: 0.4,
          pointRadius: 0,
        },
      ],
    },
    options: {
      ...chartDefaults,
      plugins: { ...chartDefaults.plugins, tooltip: { mode: 'index', intersect: false } },
      scales: {
        ...chartDefaults.scales,
        x: { ...chartDefaults.scales.x, ticks: { ...chartDefaults.scales.x.ticks, maxTicksLimit: 10 } },
        y: { ...chartDefaults.scales.y, title: { display: true, text: 'Load (TSS-like)', color: '#5c6078' } },
      },
    },
  });
}

// ============================================
// Activity History
// ============================================
function renderHistory(filter = 'all') {
  const listEl = document.getElementById('full-activity-list');
  const filtered = filter === 'all' ? activities : activities.filter(a => a.sport === filter);

  listEl.innerHTML = filtered.map(a => activityItemHTML(a)).join('');
}

document.getElementById('history-filter').addEventListener('change', (e) => {
  renderHistory(e.target.value);
});

// ============================================
// Profile
// ============================================
function renderProfile() {
  document.getElementById('profile-name').value = profile.name;
  document.getElementById('profile-age').value = profile.age;
  document.getElementById('profile-weight').value = profile.weight;
  document.getElementById('profile-height').value = profile.height;
  document.getElementById('profile-rhr').value = profile.restingHR;
  document.getElementById('profile-max-hr').value = profile.maxHR;
  document.getElementById('profile-ftp').value = profile.ftp;
  document.getElementById('profile-run-pace').value = profile.easyRunPace;
  document.getElementById('profile-goal').value = profile.goal;
  document.getElementById('profile-experience').value = profile.experience;
  document.getElementById('profile-weekly-hours').value = profile.weeklyHours;

  // Checkboxes
  document.querySelectorAll('#profile-sports input[type="checkbox"]').forEach(cb => {
    cb.checked = profile.sports.includes(cb.value);
  });

  // Display name
  document.getElementById('profile-display-name').textContent = profile.name;
  const goalLabels = {
    'general': 'General Fitness',
    'half-marathon': 'Half-Marathon Prep',
    'triathlon': 'Triathlon Prep',
    'swimrun': 'SwimRun Prep',
    'crossfit-comp': 'CrossFit Competition',
    'weight-loss': 'Weight Management',
  };
  document.getElementById('profile-display-sport').textContent = goalLabels[profile.goal] || 'Multi-sport athlete';

  // Garmin metrics
  document.getElementById('metric-vo2max').textContent = profile.vo2max;
  document.getElementById('metric-training-status').textContent = profile.trainingStatus;
  document.getElementById('metric-body-battery').textContent = profile.bodyBattery;
  document.getElementById('metric-stress').textContent = profile.stressLevel;
}

document.getElementById('profile-form').addEventListener('submit', (e) => {
  e.preventDefault();

  profile.name = document.getElementById('profile-name').value;
  profile.age = parseInt(document.getElementById('profile-age').value);
  profile.weight = parseFloat(document.getElementById('profile-weight').value);
  profile.height = parseInt(document.getElementById('profile-height').value);
  profile.restingHR = parseInt(document.getElementById('profile-rhr').value);
  profile.maxHR = parseInt(document.getElementById('profile-max-hr').value);
  profile.ftp = parseInt(document.getElementById('profile-ftp').value);
  profile.easyRunPace = document.getElementById('profile-run-pace').value;
  profile.goal = document.getElementById('profile-goal').value;
  profile.experience = document.getElementById('profile-experience').value;
  profile.weeklyHours = parseInt(document.getElementById('profile-weekly-hours').value);

  const sports = [];
  document.querySelectorAll('#profile-sports input[type="checkbox"]:checked').forEach(cb => {
    sports.push(cb.value);
  });
  profile.sports = sports;

  saveProfile(profile);
  activities = generateActivityHistory(profile);
  renderProfile();
  showToast('Profile saved successfully!');
});

document.getElementById('btn-reset-profile').addEventListener('click', () => {
  profile = { ...DEFAULT_PROFILE };
  saveProfile(profile);
  activities = generateActivityHistory(profile);
  renderProfile();
  showToast('Profile reset to default.');
});

// ============================================
// Workout of the Day Generator
// ============================================
document.getElementById('btn-generate-wod').addEventListener('click', () => {
  const config = {
    type: document.getElementById('wod-type').value,
    duration: parseInt(document.getElementById('wod-duration').value),
    intensity: document.getElementById('wod-intensity').value,
    equipment: document.getElementById('wod-equipment').value,
    focus: document.getElementById('wod-focus').value,
  };

  const workout = WorkoutGenerator.generate(config, profile);
  renderWorkout(workout);
});

function renderWorkout(workout) {
  const container = document.getElementById('wod-result');
  container.style.display = 'block';

  let html = `
    <div class="wod-header">
      <div>
        <div class="wod-title">${workout.title}</div>
        <div class="wod-meta">
          <span class="wod-meta-item"><strong>${workout.duration} min</strong> total</span>
          <span class="wod-meta-item">Intensity: <strong>${capitalize(workout.intensity)}</strong></span>
          <span class="wod-meta-item">HR Target: <strong>${workout.targetHR.min}-${workout.targetHR.max} bpm</strong></span>
        </div>
      </div>
      <span class="wod-badge ${workout.type}">${workout.type}</span>
    </div>
  `;

  workout.sections.forEach(section => {
    html += `<div class="wod-section"><h4>${section.name} — ${section.time}</h4>`;
    section.blocks.forEach(block => {
      html += `
        <div class="wod-block">
          <h5>${block.title}</h5>
          <ul>${block.items.map(item => `<li>${item}</li>`).join('')}</ul>
        </div>
      `;
    });
    html += `</div>`;
  });

  if (workout.notes && workout.notes.length) {
    html += `<div class="wod-notes">${workout.notes.join('<br><br>')}</div>`;
  }

  container.innerHTML = html;
  container.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

function capitalize(str) {
  return str.charAt(0).toUpperCase() + str.slice(1);
}

// ============================================
// Training Plans
// ============================================
document.querySelectorAll('.btn-view-plan').forEach(btn => {
  btn.addEventListener('click', () => {
    const planKey = btn.dataset.plan;
    const plan = TrainingPlans[planKey];
    if (!plan) return;

    const detailEl = document.getElementById('plan-detail');
    document.getElementById('plan-detail-title').textContent = plan.title;

    let html = '';
    plan.weeks.forEach(week => {
      html += `<div class="plan-week"><h4>${week.name}</h4>`;
      week.sessions.forEach(s => {
        html += `
          <div class="plan-session">
            <span class="plan-session-day">${s.day}</span>
            <span class="plan-session-type">${s.type}</span>
            <span class="plan-session-duration">${s.duration}</span>
          </div>
        `;
      });
      html += `</div>`;
    });

    html += `<p style="color: var(--text-muted); font-size: 13px; margin-top: 16px; font-style: italic;">Showing sample weeks. Full plan includes all ${plan.title.match(/\d+/)?.[0] || 'N'} weeks with progressive overload and taper phases.</p>`;

    document.getElementById('plan-detail-content').innerHTML = html;
    detailEl.style.display = 'block';
    detailEl.scrollIntoView({ behavior: 'smooth' });
  });
});

document.getElementById('btn-close-plan').addEventListener('click', () => {
  document.getElementById('plan-detail').style.display = 'none';
});

// ============================================
// Initial Render
// ============================================
renderDashboard();
renderProfile();
