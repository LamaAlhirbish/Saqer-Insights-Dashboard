/* ════════════════════════════════════════════════════════════════
   Saqer AI – Vanilla JS SPA
   Hash-based routing: #login  #dashboard  #overview  #email/:id  #users
════════════════════════════════════════════════════════════════ */

'use strict';

// ─────────────────────────── SVG Icons ──────────────────────────
const ICONS = {
  barChart: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="12" width="4" height="9"/><rect x="10" y="7" width="4" height="14"/><rect x="17" y="3" width="4" height="18"/></svg>`,
  building: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="18" height="18" rx="2"/><path d="M9 3v18M15 3v18M3 9h18M3 15h18"/></svg>`,
  mail: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="4" width="20" height="16" rx="2"/><polyline points="2,4 12,13 22,4"/></svg>`,
  sparkles: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m12 3-1.5 4.5L6 9l4.5 1.5L12 15l1.5-4.5L18 9l-4.5-1.5L12 3zM5 17l-1 3 3-1-2-2zM19 17l-2 2 3 1-1-3z"/></svg>`,
  users: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75"/></svg>`,
  filter: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polygon points="22 3 2 3 10 12.46 10 19 14 21 14 12.46 22 3"/></svg>`,
  search: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/></svg>`,
  logout: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" y1="12" x2="9" y2="12"/></svg>`,
  arrowLeft: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m12 19-7-7 7-7M5 12h14"/></svg>`,
  arrowUp: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m18 15-6-6-6 6"/></svg>`,
  arrowDown: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m6 9 6 6 6-6"/></svg>`,
  check: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg>`,
  clock: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>`,
  alert: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><triangle><path d="m10.29 3.86-8.57 14.86A2 2 0 0 0 3.43 22h17.14a2 2 0 0 0 1.71-3.28L13.71 3.86a2 2 0 0 0-3.42 0z"/></triangle><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>`,
  alertTri: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>`,
  crosshair: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><line x1="22" y1="12" x2="18" y2="12"/><line x1="6" y1="12" x2="2" y2="12"/><line x1="12" y1="6" x2="12" y2="2"/><line x1="12" y1="22" x2="12" y2="18"/></svg>`,
  brain: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 5a3 3 0 1 0-5.997.125 4 4 0 0 0-2.526 5.77 4 4 0 0 0 .556 6.588A4 4 0 1 0 12 18Z"/><path d="M12 5a3 3 0 1 1 5.997.125 4 4 0 0 1 2.526 5.77 4 4 0 0 1-.556 6.588A4 4 0 1 1 12 18Z"/><path d="M15 13a4.5 4.5 0 0 1-3-4 4.5 4.5 0 0 1-3 4"/><path d="M17.599 6.5a3 3 0 0 0 .399-1.375"/><path d="M6.003 5.125A3 3 0 0 0 6.401 6.5"/><path d="M3.477 10.896a4 4 0 0 1 .585-.396"/><path d="M19.938 10.5a4 4 0 0 1 .585.396"/><path d="M6 18a4 4 0 0 1-1.967-.516"/><path d="M19.967 17.484A4 4 0 0 1 18 18"/></svg>`,
  bot: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 8V4H8"/><rect x="2" y="8" width="20" height="12" rx="2"/><path d="M6 8v12M18 8v12M10 16h4"/><circle cx="9" cy="13" r="1"/><circle cx="15" cy="13" r="1"/></svg>`,
  send: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="22" y1="2" x2="11" y2="13"/><polygon points="22 2 15 22 11 13 2 9 22 2"/></svg>`,
  plus: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>`,
  pencil: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M17 3a2.85 2.83 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5Z"/></svg>`,
  trash: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg>`,
  eye: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>`,
  eyeOff: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9.88 9.88a3 3 0 1 0 4.24 4.24M10.73 5.08A10.43 10.43 0 0 1 12 5c7 0 10 7 10 7a13.16 13.16 0 0 1-1.67 2.68M6.61 6.61A13.526 13.526 0 0 0 2 12s3 7 10 7a9.74 9.74 0 0 0 5.39-1.61M2 2l20 20"/></svg>`,
  x: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>`,
  shield: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg>`,
  star: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></svg>`,
  download: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>`,
  menu: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="3" y1="6" x2="21" y2="6"/><line x1="3" y1="12" x2="21" y2="12"/><line x1="3" y1="18" x2="21" y2="18"/></svg>`,
};

function icon(name, size = 18) {
  return `<span class="nav-icon" style="width:${size}px;height:${size}px;display:inline-flex;align-items:center;justify-content:center;flex-shrink:0">${ICONS[name] || ''}</span>`;
}

// ─────────────────────────── State ──────────────────────────────

const state = {
  user: null,
  filters: {
    dateRange: 'Today',
    department: 'CUSO',
    team: 'All Teams',
    category: 'All Categories',
    priority: 'All Priorities',
    status: 'All Statuses',
    sla: 'All SLAs',
    fromDatetime: '',
    toDatetime: '',
  },
  filterOptions: { categories: [], priorities: [], statuses: [], slaLevels: [], teams: [], sections: [] },
  lastUpdated: new Date(),
  refreshInterval: null,
};

// ─────────────────────────── Toast ──────────────────────────────

function showToast(msg, type = 'info') {
  const c = document.getElementById('toast-container');
  if (!c) return;
  const t = document.createElement('div');
  t.className = `toast ${type}`;
  t.textContent = msg;
  c.appendChild(t);
  setTimeout(() => t.remove(), 3500);
}

// ─────────────────────────── API ────────────────────────────────

async function api(path, opts = {}) {
  const r = await fetch('/api' + path, {
    credentials: 'include',
    headers: { 'Content-Type': 'application/json', ...(opts.headers || {}) },
    ...opts,
  });
  if (r.status === 401) { navigateTo('login'); throw new Error('Unauthorized'); }
  const data = await r.json().catch(() => ({}));
  if (!r.ok) throw Object.assign(new Error(data.error || 'Error'), { status: r.status });
  return data;
}

function buildQS(extra = {}) {
  const f = state.filters;
  const p = new URLSearchParams();
  if (f.dateRange) p.set('dateRange', f.dateRange);
  if (f.department && f.department !== 'All Sections') p.set('section', f.department);
  if (f.team && f.team !== 'All Teams') p.set('team', f.team);
  if (f.category && f.category !== 'All Categories') p.set('category', f.category);
  if (f.priority && f.priority !== 'All Priorities') p.set('priority', f.priority);
  if (f.status && f.status !== 'All Statuses') p.set('status', f.status);
  if (f.sla && f.sla !== 'All SLAs') p.set('slaStatus', f.sla);
  if (f.dateRange === 'Special Period') {
    if (f.fromDatetime) p.set('fromDatetime', f.fromDatetime);
    if (f.toDatetime) p.set('toDatetime', f.toDatetime);
  }
  Object.entries(extra).forEach(([k, v]) => v && p.set(k, v));
  return p.toString();
}

// ─────────────────────────── Auth ───────────────────────────────

async function checkAuth() {
  try {
    const me = await api('/auth/me');
    state.user = me;
    return true;
  } catch { return false; }
}

async function logout() {
  try { await api('/auth/logout', { method: 'POST' }); } catch {}
  state.user = null;
  navigateTo('login');
}

// ─────────────────────────── Router ─────────────────────────────

function navigateTo(route, replace = false) {
  const hash = '#' + route;
  if (replace) history.replaceState(null, '', hash);
  else history.pushState(null, '', hash);
  handleRoute();
}

function getRoute() {
  const h = location.hash.replace(/^#\/?/, '') || 'dashboard';
  return h;
}

async function handleRoute() {
  const route = getRoute();

  if (route === 'login' || route === 'forgot-password' || route === 'reset-password') {
    showLoginArea(route);
    return;
  }

  const authed = state.user || await checkAuth();
  if (!authed) { navigateTo('login', true); return; }

  showAppShell();
  await loadFilterOptions();
  renderFilterBar();
  updateSidebarActive(route);
  renderHeaderUser();

  if (route === 'dashboard' || route === '') {
    await renderDashboard();
  } else if (route === 'overview') {
    await renderOverview();
  } else if (route.startsWith('email/')) {
    const id = route.split('/').slice(1).join('/');
    await renderEmailDetail(id);
  } else if (route === 'users') {
    await renderUsers();
  } else {
    await renderDashboard();
  }
}

// ─────────────────────────── Layout ─────────────────────────────

function showLoginArea(subRoute) {
  document.getElementById('app-shell').classList.add('hidden');
  document.getElementById('page-login').classList.remove('hidden');
  if (subRoute === 'forgot-password') renderForgotPassword();
  else if (subRoute === 'reset-password') renderResetPassword();
  else renderLogin();
}

function showAppShell() {
  document.getElementById('page-login').classList.add('hidden');
  document.getElementById('app-shell').classList.remove('hidden');
}

function updateSidebarActive(route) {
  document.querySelectorAll('.sidebar-nav a').forEach(a => {
    a.classList.remove('active');
    const r = a.dataset.route;
    if (r && (route === r || (r === 'dashboard' && route === ''))) a.classList.add('active');
    else if (r === 'overview' && route === 'overview') a.classList.add('active');
    else if (r === 'users' && route === 'users') a.classList.add('active');
  });
}

function renderHeaderUser() {
  const u = state.user;
  if (!u) return;
  const el = document.getElementById('header-username');
  if (el) el.textContent = 'Hi ' + (u.fullName || u.email || 'User');
  const usersBtn = document.getElementById('nav-users-btn');
  if (usersBtn) usersBtn.style.display = (u.isAdmin || u.canManageUsers) ? '' : 'none';

  // Update last-updated time
  const lt = document.getElementById('last-updated');
  if (lt) lt.textContent = state.lastUpdated.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit', hour12: true });
}

// ─────────────────────────── Filter Options ─────────────────────

async function loadFilterOptions() {
  try {
    const opts = await api('/filter-options');
    state.filterOptions = opts;
  } catch {}
}

function renderFilterBar() {
  const bar = document.getElementById('filter-bar');
  if (!bar) return;
  const f = state.filters;
  const o = state.filterOptions;

  const teamOpts = ['All Teams', ...o.teams.map(t => t.name)];
  const catOpts  = ['All Categories', ...o.categories.map(c => c.name)];
  const prioOpts = ['All Priorities', ...o.priorities.map(p => p.name)];
  const statOpts = ['All Statuses', ...o.statuses.map(s => s.name)];
  const slaOpts  = ['All SLAs', ...o.slaLevels.map(s => s.name)];
  const secOpts  = o.sections.map(s => s.name);

  function sel(key, opts, locked = false) {
    const val = f[key] || opts[0];
    return `<select class="filter-select ${locked ? 'locked' : ''}" data-key="${key}" ${locked ? 'disabled' : ''}>
      ${opts.map(o => `<option ${o === val ? 'selected' : ''}>${o}</option>`).join('')}
    </select>`;
  }

  bar.innerHTML = `
    ${icon('filter', 16)}<span class="filter-label">Filters</span>
    ${sel('dateRange', ['Today','Last 7 Days','Last 30 Days','Special Period'])}
    ${sel('department', secOpts.length ? secOpts : ['CUSO'], true)}
    ${sel('team', teamOpts)}
    ${sel('category', catOpts)}
    ${sel('priority', prioOpts)}
    ${sel('status', statOpts)}
    ${sel('sla', slaOpts)}
    <div id="special-period-inputs" class="${f.dateRange === 'Special Period' ? '' : 'hidden'}" style="display:${f.dateRange === 'Special Period' ? 'flex' : 'none'};align-items:center;gap:8px">
      <span style="font-size:12px;color:var(--muted-fg)">From:</span>
      <input type="datetime-local" class="filter-datetime" id="from-dt" value="${f.fromDatetime}" step="3600">
      <span style="font-size:12px;color:var(--muted-fg)">To:</span>
      <input type="datetime-local" class="filter-datetime" id="to-dt" value="${f.toDatetime}" step="3600">
    </div>
  `;

  bar.querySelectorAll('.filter-select').forEach(sel => {
    sel.addEventListener('change', e => {
      const key = e.target.dataset.key;
      state.filters[key] = e.target.value;
      const sp = document.getElementById('special-period-inputs');
      if (sp) sp.style.display = state.filters.dateRange === 'Special Period' ? 'flex' : 'none';
      onFilterChange();
    });
  });
  const fromDt = document.getElementById('from-dt');
  const toDt = document.getElementById('to-dt');
  if (fromDt) fromDt.addEventListener('change', e => { state.filters.fromDatetime = e.target.value; onFilterChange(); });
  if (toDt) toDt.addEventListener('change', e => { state.filters.toDatetime = e.target.value; onFilterChange(); });
}

function onFilterChange() {
  const route = getRoute();
  if (route === 'dashboard' || route === '') renderDashboard();
  else if (route === 'overview') renderOverview();
}

// ─────────────────────────── Page Content ───────────────────────

function setPageContent(html) {
  const pc = document.getElementById('page-content');
  if (pc) pc.innerHTML = html;
}

// ═══════════════════════════════════════════════════════
//   DASHBOARD PAGE
// ═══════════════════════════════════════════════════════

async function renderDashboard() {
  setPageContent(`<div class="page-view"><div class="inner">
    <div class="kpi-grid" id="kpi-grid">
      ${Array(8).fill('<div class="kpi-card skeleton" style="height:100px"></div>').join('')}
    </div>
    <div class="chart-grid-2">
      <div class="chart-card" id="chart-volume" style="min-height:300px"><div class="animate-pulse" style="height:100%;background:var(--muted);border-radius:8px"></div></div>
      <div class="chart-card" id="chart-openres" style="min-height:300px"><div class="animate-pulse" style="height:100%;background:var(--muted);border-radius:8px"></div></div>
    </div>
    <div class="chart-grid-3">
      <div class="chart-card" id="chart-priority" style="min-height:280px"><div class="animate-pulse" style="height:100%;background:var(--muted);border-radius:8px"></div></div>
      <div class="chart-card" id="chart-sla" style="min-height:280px"><div class="animate-pulse" style="height:100%;background:var(--muted);border-radius:8px"></div></div>
      <div class="chart-card" id="chart-escalation" style="min-height:280px"><div class="animate-pulse" style="height:100%;background:var(--muted);border-radius:8px"></div></div>
    </div>
    <div class="chart-grid-2">
      <div class="chart-card" id="chart-delayed" style="min-height:280px"><div class="animate-pulse" style="height:100%;background:var(--muted);border-radius:8px"></div></div>
      <div class="chart-card" id="chart-team" style="min-height:280px"><div class="animate-pulse" style="height:100%;background:var(--muted);border-radius:8px"></div></div>
    </div>
    <div id="ai-insights-wrap"></div>
    <div id="ops-table-wrap"></div>
  </div></div>`);

  const qs = buildQS();
  const [kpis, volume, openRes, priority, sla, escalation, delayed, team, insights, emails] = await Promise.all([
    api('/dashboard/kpis?' + qs),
    api('/dashboard/email-volume-trend?' + qs),
    api('/dashboard/open-vs-resolved?' + qs),
    api('/dashboard/emails-by-priority?' + qs),
    api('/dashboard/sla-distribution?' + qs),
    api('/dashboard/emails-by-escalation?' + qs),
    api('/dashboard/delayed-by-category?' + qs),
    api('/dashboard/emails-by-team?' + qs),
    api('/dashboard/ai-insights?' + qs),
    api('/dashboard/emails?' + qs),
  ]).catch(() => Array(10).fill(null));

  if (kpis)        renderKpis(kpis);
  if (volume)      renderVolumeChart(volume);
  if (openRes)     renderOpenResChart(openRes);
  if (priority)    renderPriorityChart(priority);
  if (sla)         renderSlaChart(sla);
  if (escalation)  renderEscalationChart(escalation);
  if (delayed)     renderDelayedChart(delayed);
  if (team)        renderTeamChart(team);
  if (insights)    renderAiInsights(insights);
  if (emails)      renderOpsTable(emails);
}

// ── KPI Cards ────────────────────────────────────────────────────

function renderKpis(d) {
  const grid = document.getElementById('kpi-grid');
  if (!grid) return;
  const kpis = [
    { label: 'Total Emails',       value: d.totalEmailsToday,     change: d.totalEmailsTodayChange,     invert: false },
    { label: 'Open Emails',        value: d.openEmails,           change: d.openEmailsChange,           invert: true  },
    { label: 'Delayed Emails',     value: d.delayedEmails,        change: d.delayedEmailsChange,        invert: true  },
    { label: 'High Priority',      value: d.highPriorityEmails,   change: d.highPriorityEmailsChange,   invert: true  },
    { label: 'At SLA Risk',        value: d.emailsAtSlaRisk,      change: d.emailsAtSlaRiskChange,      invert: true  },
    { label: 'Resolved',           value: d.resolvedToday,        change: d.resolvedTodayChange,        invert: false },
    { label: 'Escalated Cases',    value: d.escalatedCases,       change: d.escalatedCasesChange,       invert: true  },
    { label: 'Avg Response (hrs)', value: d.avgResponseTimeHours, change: d.avgResponseTimeChange,      invert: true  },
  ];
  grid.innerHTML = kpis.map(k => {
    const up = k.change > 0;
    const good = k.invert ? !up : up;
    const arrow = up ? '↑' : '↓';
    const cls = good ? 'good' : 'bad';
    const val = (typeof k.value === 'number' && k.value % 1 !== 0) ? k.value.toFixed(1) : k.value;
    return `<div class="kpi-card animate-fadein">
      <div class="kpi-label">${k.label}</div>
      <div class="kpi-row">
        <span class="kpi-value font-display">${val}</span>
        <span class="kpi-badge ${cls}">${arrow} ${Math.abs(k.change)}%</span>
      </div>
    </div>`;
  }).join('');
}

// ── Charts ───────────────────────────────────────────────────────

function chartCard(id, title, extra = '') {
  return `<div class="chart-card-header"><span class="chart-card-title">${title}</span>${extra}</div>
          <div class="chart-wrap"><canvas id="${id}"></canvas></div>`;
}

function destroyChart(id) {
  if (window.Chart && Chart.getChart(id)) Chart.getChart(id).destroy();
}

function renderVolumeChart(data) {
  const el = document.getElementById('chart-volume');
  if (!el) return;
  el.innerHTML = chartCard('cv', 'Email Volume Trend');
  destroyChart('cv');
  if (!data.length) return;
  new Chart(document.getElementById('cv'), {
    type: 'line',
    data: {
      labels: data.map(d => d.date),
      datasets: [
        { label: 'Total', data: data.map(d => d.total), borderColor: '#4f008c', backgroundColor: 'rgba(79,0,140,0.1)', fill: true, tension: 0.4, borderWidth: 2, pointRadius: 3 },
        { label: 'Open',  data: data.map(d => d.open || 0), borderColor: '#ff6a39', backgroundColor: 'transparent', tension: 0.4, borderWidth: 2, pointRadius: 2, borderDash: [4,3] },
        { label: 'Resolved', data: data.map(d => d.resolved || 0), borderColor: '#00c48c', backgroundColor: 'transparent', tension: 0.4, borderWidth: 2, pointRadius: 2, borderDash: [4,3] },
      ],
    },
    options: chartOpts('Email Volume'),
  });
}

function renderOpenResChart(data) {
  const el = document.getElementById('chart-openres');
  if (!el) return;
  el.innerHTML = chartCard('cor', 'Open vs Resolved');
  destroyChart('cor');
  if (!data.length) return;
  new Chart(document.getElementById('cor'), {
    type: 'line',
    data: {
      labels: data.map(d => d.date),
      datasets: [
        { label: 'Open',     data: data.map(d => d.open),     borderColor: '#ff6a39', backgroundColor: 'rgba(255,106,57,0.1)', fill: true, tension: 0.4, borderWidth: 2, pointRadius: 3 },
        { label: 'Resolved', data: data.map(d => d.resolved), borderColor: '#00c48c', backgroundColor: 'rgba(0,196,140,0.1)', fill: true, tension: 0.4, borderWidth: 2, pointRadius: 3 },
      ],
    },
    options: chartOpts('Count'),
  });
}

function renderPriorityChart(data) {
  const el = document.getElementById('chart-priority');
  if (!el) return;
  el.innerHTML = chartCard('cp', 'Emails by Priority');
  destroyChart('cp');
  if (!data.length) return;
  new Chart(document.getElementById('cp'), {
    type: 'doughnut',
    data: {
      labels: data.map(d => d.priority),
      datasets: [{ data: data.map(d => d.count), backgroundColor: data.map(d => d.color), borderWidth: 2, borderColor: '#fff', hoverOffset: 6 }],
    },
    options: doughnutOpts(),
  });
}

function renderSlaChart(data) {
  const el = document.getElementById('chart-sla');
  if (!el) return;
  el.innerHTML = chartCard('cs', 'SLA Distribution');
  destroyChart('cs');
  if (!data.length) return;
  new Chart(document.getElementById('cs'), {
    type: 'doughnut',
    data: {
      labels: data.map(d => d.status),
      datasets: [{ data: data.map(d => d.count), backgroundColor: data.map(d => d.color), borderWidth: 2, borderColor: '#fff', hoverOffset: 6 }],
    },
    options: doughnutOpts(),
  });
}

function renderEscalationChart(data) {
  const el = document.getElementById('chart-escalation');
  if (!el) return;
  el.innerHTML = chartCard('ce', 'Escalation Levels');
  destroyChart('ce');
  if (!data.length) return;
  new Chart(document.getElementById('ce'), {
    type: 'bar',
    data: {
      labels: data.map(d => d.name),
      datasets: [{ data: data.map(d => d.count), backgroundColor: data.map(d => d.color), borderRadius: 6, borderSkipped: false }],
    },
    options: barOpts('Count', false),
  });
}

function renderDelayedChart(data) {
  const el = document.getElementById('chart-delayed');
  if (!el) return;
  el.innerHTML = chartCard('cd', 'Delayed by Category');
  destroyChart('cd');
  if (!data.length) return;
  new Chart(document.getElementById('cd'), {
    type: 'bar',
    data: {
      labels: data.map(d => d.category),
      datasets: [{ label: 'Delayed', data: data.map(d => d.count), backgroundColor: '#ff375e', borderRadius: 6, borderSkipped: false }],
    },
    options: barOpts('Delayed'),
  });
}

function renderTeamChart(data) {
  const el = document.getElementById('chart-team');
  if (!el) return;
  el.innerHTML = chartCard('ct', 'Emails by Team');
  destroyChart('ct');
  if (!data.length) return;
  new Chart(document.getElementById('ct'), {
    type: 'bar',
    data: {
      labels: data.map(d => d.team),
      datasets: [
        { label: 'Total',    data: data.map(d => d.count),    backgroundColor: 'rgba(79,0,140,0.7)', borderRadius: 4 },
        { label: 'Resolved', data: data.map(d => d.resolved), backgroundColor: 'rgba(0,196,140,0.8)', borderRadius: 4 },
      ],
    },
    options: barOpts('Count'),
  });
}

function chartOpts(yLabel) {
  return {
    responsive: true, maintainAspectRatio: false,
    plugins: { legend: { position: 'bottom', labels: { boxWidth: 12, font: { size: 11 }, padding: 16 } }, tooltip: { cornerRadius: 8, padding: 10 } },
    scales: {
      x: { grid: { display: false }, ticks: { font: { size: 11 }, maxRotation: 0, color: '#6b7280' } },
      y: { grid: { color: '#f3f4f6' }, ticks: { font: { size: 11 }, color: '#6b7280' }, title: { display: !!yLabel, text: yLabel, font: { size: 11 }, color: '#6b7280' } },
    },
  };
}

function barOpts(yLabel, showLegend = true) {
  return {
    responsive: true, maintainAspectRatio: false,
    plugins: {
      legend: { display: showLegend, position: 'bottom', labels: { boxWidth: 12, font: { size: 11 }, padding: 16 } },
      tooltip: { cornerRadius: 8, padding: 10 },
    },
    scales: {
      x: { grid: { display: false }, ticks: { font: { size: 11 }, color: '#6b7280', maxRotation: 20 } },
      y: { grid: { color: '#f3f4f6' }, ticks: { font: { size: 11 }, color: '#6b7280' } },
    },
  };
}

function doughnutOpts() {
  return {
    responsive: true, maintainAspectRatio: false,
    cutout: '65%',
    plugins: {
      legend: { position: 'bottom', labels: { boxWidth: 12, font: { size: 11 }, padding: 16 } },
      tooltip: { cornerRadius: 8, padding: 10 },
    },
  };
}

// ── AI Insights ──────────────────────────────────────────────────

function renderAiInsights(d) {
  const wrap = document.getElementById('ai-insights-wrap');
  if (!wrap || !d) return;
  wrap.innerHTML = `
  <div class="section-title">${icon('sparkles')} AI Insights</div>
  <div class="ai-grid">
    <div class="ai-panel">
      <div class="ai-panel-header">
        <div class="ai-panel-icon" style="background:color-mix(in srgb,var(--brand-purple-light) 15%,transparent);color:var(--brand-purple-light)">${icon('brain')}</div>
        <span class="ai-panel-title font-display">Executive AI Summary</span>
      </div>
      <div class="ai-bottleneck">
        <span style="color:var(--destructive);flex-shrink:0;margin-top:2px">${icon('alertTri', 18)}</span>
        <div>
          <div style="font-size:13px;font-weight:600;margin-bottom:4px">Critical Bottleneck</div>
          <div style="font-size:13px;color:var(--muted-fg);line-height:1.6">${esc(d.mainBottleneck)}</div>
        </div>
      </div>
      <div class="ai-info-grid">
        <div class="ai-info-box">
          <div class="ai-info-box-title">High Delay Categories</div>
          ${(d.highDelayCategories||[]).map(c=>`<div class="ai-info-item"><div class="ai-info-dot" style="background:var(--brand-purple-light)"></div><span>${esc(c)}</span></div>`).join('')}
        </div>
        <div class="ai-info-box">
          <div class="ai-info-box-title">Likely to Escalate</div>
          ${(d.likelyToEscalate||[]).map(c=>`<div class="ai-info-item"><div class="ai-info-dot" style="background:var(--destructive)"></div><span style="font-size:11px">${esc(c)}</span></div>`).join('')}
        </div>
      </div>
      <div class="ai-focus">
        <span style="color:var(--primary);flex-shrink:0;margin-top:2px">${icon('crosshair', 18)}</span>
        <div>
          <div style="font-size:13px;font-weight:600;margin-bottom:6px">Suggested Focus Areas</div>
          <ul class="ai-focus-list">${(d.suggestedFocusAreas||[]).map(a=>`<li>${esc(a)}</li>`).join('')}</ul>
        </div>
      </div>
    </div>
    <div class="ai-panel">
      <div class="chat-panel">
        <div class="chat-header">
          <div class="ai-panel-icon" style="background:color-mix(in srgb,var(--primary) 15%,transparent);color:var(--primary)">${icon('sparkles')}</div>
          <span class="ai-panel-title font-display">Ask Saqer AI</span>
        </div>
        <div class="chat-messages" id="chat-messages">
          <div class="chat-empty">
            <div style="color:var(--muted-fg);opacity:.3;margin-bottom:12px">${icon('bot', 48)}</div>
            <div style="font-size:13px;color:var(--muted-fg);margin-bottom:12px">Ask natural language queries about operations, SLAs, or specific teams.</div>
            <div class="chat-chips">
              ${["How many CRM emails are delayed?","Which team has the highest backlog?","What are the top root causes this week?"]
                .map(q=>`<button class="chat-chip" onclick="setChatQuery('${q}')">${q}</button>`).join('')}
            </div>
          </div>
        </div>
        <div class="chat-input-wrap">
          <input type="text" id="chat-input" placeholder="Type your operational query…" onkeydown="if(event.key==='Enter')sendChat()">
          <button id="chat-send" onclick="sendChat()" disabled>${icon('send', 14)}</button>
        </div>
      </div>
    </div>
  </div>`;

  document.getElementById('chat-input').addEventListener('input', e => {
    document.getElementById('chat-send').disabled = !e.target.value.trim();
  });
}

window.setChatQuery = function(q) {
  const inp = document.getElementById('chat-input');
  if (inp) { inp.value = q; inp.dispatchEvent(new Event('input')); }
};

window.sendChat = function() {
  const inp = document.getElementById('chat-input');
  const msgs = document.getElementById('chat-messages');
  if (!inp || !msgs || !inp.value.trim()) return;
  const q = inp.value.trim();
  inp.value = '';
  document.getElementById('chat-send').disabled = true;

  const empty = msgs.querySelector('.chat-empty');
  if (empty) empty.remove();

  const userEl = document.createElement('div');
  userEl.className = 'chat-msg user';
  userEl.innerHTML = `<div class="chat-bubble">${esc(q)}</div>`;
  msgs.appendChild(userEl);

  const typingEl = document.createElement('div');
  typingEl.className = 'chat-msg ai';
  typingEl.innerHTML = `<div class="chat-bubble" style="padding:10px 16px"><div class="typing-dots"><div class="typing-dot"></div><div class="typing-dot"></div><div class="typing-dot"></div></div></div>`;
  msgs.appendChild(typingEl);
  msgs.scrollTop = msgs.scrollHeight;

  setTimeout(() => {
    typingEl.remove();
    const aiEl = document.createElement('div');
    aiEl.className = 'chat-msg ai';
    aiEl.innerHTML = `<div class="chat-bubble">Saqer AI has analyzed current operations. The primary driver of SLA breaches today is an undocumented API change causing failures in the L2 Support queue. Reassigning 2 agents from Billing to L2 could mitigate 40% of the risk.</div>`;
    msgs.appendChild(aiEl);
    msgs.scrollTop = msgs.scrollHeight;
    inp.dispatchEvent(new Event('input'));
  }, 1400);
};

// ── Operations Table ─────────────────────────────────────────────

let opsData = [], opsSorted = [], opsSort = { col: 'createdTime', dir: 'desc' };

function renderOpsTable(emails) {
  const wrap = document.getElementById('ops-table-wrap');
  if (!wrap) return;
  opsData = emails;
  opsSorted = [...emails];

  const ownerSet = [...new Set(emails.map(e => e.owner).filter(Boolean))].sort();
  const mailboxSet = [...new Set(emails.map(e => e.mailbox).filter(Boolean))].sort();

  // Initial sort: newest first
  opsSort = { col: 'createdTime', dir: 'desc' };
  opsSorted.sort((a, b) => String(b.createdTime || '').localeCompare(String(a.createdTime || '')));

  wrap.innerHTML = `
  <div class="section-title">${icon('mail')} Operations Table</div>
  <div class="ops-table-wrap">
    <div class="ops-table-header">
      <span class="title">Email Records <span id="ops-count" style="font-size:12px;color:var(--muted-fg);font-weight:400">(${emails.length})</span></span>
      <div class="ops-table-toolbar">
        <input class="ops-table-search" id="ops-search" placeholder="Search…" oninput="filterOpsTable()">
        <select class="ops-col-filter" id="ops-owner" onchange="filterOpsTable()">
          <option value="">All Owners</option>
          ${ownerSet.map(o=>`<option>${esc(o)}</option>`).join('')}
        </select>
        <select class="ops-col-filter" id="ops-mailbox" onchange="filterOpsTable()">
          <option value="">All Mailboxes</option>
          ${mailboxSet.map(m=>`<option>${esc(m)}</option>`).join('')}
        </select>
        <button class="btn btn-outline btn-sm" onclick="exportOpsCSV()" title="Export CSV">${icon('download', 14)} Export</button>
      </div>
    </div>
    <div class="table-scroll">
      <table>
        <thead><tr>
          ${th('id','Ref Code')}${th('subject','Subject')}${th('category','Category')}${th('priority','Priority')}${th('status','Status')}${th('slaStatus','SLA')}${th('team','Team')}${th('owner','Owner')}${th('delayHours','Delay (h)')}${th('escalationLevel','Escalation')}${th('createdTime','Created')}
        </tr></thead>
        <tbody id="ops-tbody"></tbody>
      </table>
    </div>
  </div>`;

  renderOpsTbody();
}

function th(col, label) {
  const dir = opsSort.col === col ? (opsSort.dir === 'asc' ? '↑' : '↓') : '↕';
  const cls = opsSort.col === col ? 'sorted' : '';
  return `<th class="${cls}" onclick="sortOpsTable('${col}')">${label} <span class="sort-icon">${dir}</span></th>`;
}

window.sortOpsTable = function(col) {
  if (opsSort.col === col) opsSort.dir = opsSort.dir === 'asc' ? 'desc' : 'asc';
  else { opsSort.col = col; opsSort.dir = 'asc'; }

  opsSorted.sort((a, b) => {
    let av = a[col] || '', bv = b[col] || '';
    if (typeof av === 'number') return opsSort.dir === 'asc' ? av - bv : bv - av;
    return opsSort.dir === 'asc' ? String(av).localeCompare(String(bv)) : String(bv).localeCompare(String(av));
  });

  // Re-render header
  const ths = document.querySelectorAll('#ops-table-wrap th');
  ths.forEach(t => {
    const c = t.getAttribute('onclick')?.match(/'([^']+)'/)?.[1];
    if (!c) return;
    const dir = opsSort.col === c ? (opsSort.dir === 'asc' ? '↑' : '↓') : '↕';
    t.classList.toggle('sorted', opsSort.col === c);
    const si = t.querySelector('.sort-icon');
    if (si) si.textContent = dir;
  });

  renderOpsTbody();
};

window.filterOpsTable = function() {
  const q = (document.getElementById('ops-search')?.value || '').toLowerCase();
  const owner = document.getElementById('ops-owner')?.value || '';
  const mailbox = document.getElementById('ops-mailbox')?.value || '';

  opsSorted = opsData.filter(e => {
    const matchQ = !q || Object.values(e).some(v => String(v).toLowerCase().includes(q));
    const matchO = !owner || e.owner === owner;
    const matchM = !mailbox || e.mailbox === mailbox;
    return matchQ && matchO && matchM;
  });

  sortOpsTable(opsSort.col);
  const cnt = document.getElementById('ops-count');
  if (cnt) cnt.textContent = `(${opsSorted.length})`;
};

function renderOpsTbody() {
  const tbody = document.getElementById('ops-tbody');
  if (!tbody) return;

  if (!opsSorted.length) {
    tbody.innerHTML = '<tr><td colspan="11" style="text-align:center;color:var(--muted-fg);padding:32px">No records found</td></tr>';
    return;
  }

  tbody.innerHTML = opsSorted.map(e => {
    const delay = Number(e.delayHours || 0);
    const delayCls = delay > 4 ? 'td-delay-crit' : delay > 1 ? 'td-delay-warn' : 'td-delay-ok';
    return `<tr>
      <td><span class="td-ref" onclick="navigateTo('email/${esc(e.id)}')">${esc(e.id)}</span></td>
      <td class="td-subject truncate" style="max-width:280px" title="${esc(e.subject)}" dir="auto">${esc(e.subject)}</td>
      <td>${esc(e.category)}</td>
      <td>${prioBadge(e.priority)}</td>
      <td>${statusBadge(e.status)}</td>
      <td>${slaBadge(e.slaStatus)}</td>
      <td>${esc(e.team)}</td>
      <td style="font-size:12px">${esc(e.owner)}</td>
      <td><span class="${delayCls}">${delay.toFixed(1)}</span></td>
      <td>${esc(e.escalationLevel)}</td>
      <td style="font-size:11px;white-space:nowrap">${fmtDate(e.createdTime)}</td>
    </tr>`;
  }).join('');
}

window.exportOpsCSV = function() {
  const cols = ['id','subject','category','priority','status','slaStatus','team','owner','delayHours','escalationLevel','createdTime'];
  const rows = [cols.join(','), ...opsSorted.map(e => cols.map(c => `"${String(e[c]||'').replace(/"/g,'""')}"`).join(','))];
  const blob = new Blob([rows.join('\n')], { type: 'text/csv' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = 'saqer-operations.csv';
  a.click();
};

// ═══════════════════════════════════════════════════════
//   OVERVIEW PAGE
// ═══════════════════════════════════════════════════════

async function renderOverview() {
  setPageContent(`<div class="page-view"><div class="inner">
    <div class="page-title font-display">Team Overview</div>
    <div class="page-subtitle">Per-team performance metrics across CUSO</div>
    <div class="team-grid" id="team-grid">
      ${Array(3).fill('<div class="team-card skeleton" style="height:240px"></div>').join('')}
    </div>
  </div></div>`);

  const f = state.filters;
  const p = new URLSearchParams();
  if (f.dateRange) p.set('dateRange', f.dateRange);
  if (f.department) p.set('section', f.department);
  if (f.team && f.team !== 'All Teams') p.set('team', f.team);
  if (f.dateRange === 'Special Period') {
    if (f.fromDatetime) p.set('fromDatetime', f.fromDatetime);
    if (f.toDatetime) p.set('toDatetime', f.toDatetime);
  }

  const teams = await api('/dashboard/team-overview?' + p.toString()).catch(() => []);
  const grid = document.getElementById('team-grid');
  if (!grid) return;

  if (!teams.length) {
    grid.innerHTML = '<div style="grid-column:1/-1;text-align:center;padding:40px;color:var(--muted-fg)">No team data for selected period</div>';
    return;
  }

  grid.innerHTML = teams.map(t => {
    const slaRiskRate = t.totalEmails > 0 ? t.emailsAtSlaRisk / t.totalEmails : 0;
    const barPct = Math.min(100, Math.round((1 - slaRiskRate) * 100));
    const barCls = t.slaHealth === 'Good' ? 'sla-good' : t.slaHealth === 'Warning' ? 'sla-warn' : 'sla-crit';
    const statusCls = t.overallStatus === 'Stable' ? 'team-status-stable' : t.overallStatus === 'Needs Attention' ? 'team-status-warning' : 'team-status-critical';
    return `<div class="team-card animate-fadein">
      <div class="team-card-header">
        <span class="team-name font-display">${esc(t.teamName)}</span>
        <span class="team-status-badge ${statusCls}">${esc(t.overallStatus)}</span>
      </div>
      <div class="team-sla-bar"><div class="team-sla-fill ${barCls}" style="width:${barPct}%"></div></div>
      <div class="team-stats">
        ${stat('Total',    t.totalEmails)}
        ${stat('Open',     t.openEmails)}
        ${stat('Delayed',  t.delayedEmails)}
        ${stat('Resolved', t.resolvedEmails)}
        ${stat('High Prio',t.highPriorityEmails)}
        ${stat('SLA Risk', t.emailsAtSlaRisk)}
        ${stat('Escalated',t.escalatedEmails)}
        ${stat('Avg Resp', t.avgResponseTimeHours.toFixed(1)+'h')}
      </div>
      <div style="display:flex;align-items:center;justify-content:space-between;margin-top:6px">
        <span style="font-size:11px;color:var(--muted-fg)">SLA Health</span>
        <span style="font-size:12px;font-weight:600;color:${t.slaHealth==='Good'?'var(--brand-green)':t.slaHealth==='Warning'?'var(--brand-orange)':'var(--destructive)'}">${t.slaHealth}</span>
      </div>
      ${t.highestEscalationLevel && t.highestEscalationLevel !== '-' ? `<div style="margin-top:6px;font-size:11px;color:var(--muted-fg)">Highest escalation: <strong>${esc(t.highestEscalationLevel)}</strong> (${t.highestEscalationCount})</div>` : ''}
    </div>`;
  }).join('');
}

function stat(label, value) {
  return `<div class="team-stat"><span class="team-stat-label">${label}</span><span class="team-stat-value">${value}</span></div>`;
}

// ═══════════════════════════════════════════════════════
//   EMAIL DETAIL PAGE
// ═══════════════════════════════════════════════════════

async function renderEmailDetail(id) {
  setPageContent(`<div class="page-view"><div class="inner">
    <div style="margin-bottom:16px">
      <button class="btn btn-outline btn-sm" onclick="history.back()">${icon('arrowLeft',14)} Back</button>
    </div>
    <div class="animate-pulse" style="height:300px;background:var(--muted);border-radius:12px"></div>
  </div></div>`);

  const emails = await api('/dashboard/emails/search?q=' + encodeURIComponent(id)).catch(() => []);
  const email = Array.isArray(emails) ? emails.find(e => e.id === id) || emails[0] : null;
  const journey = await api(`/dashboard/emails/${encodeURIComponent(id)}/journey`).catch(() => []);

  setPageContent(`<div class="page-view"><div class="inner">
    <div style="margin-bottom:16px">
      <button class="btn btn-outline btn-sm" onclick="history.back()">${icon('arrowLeft',14)} Back</button>
    </div>
    ${email ? emailDetailHTML(email, journey) : `<div class="card card-p text-center"><p class="text-muted">Email "${esc(id)}" not found.</p></div>`}
  </div></div>`);
}

function emailDetailHTML(e, journey) {
  return `<div class="email-detail-grid">
    <div class="email-meta-card">
      <div class="email-meta-title font-display" dir="auto">${esc(e.subject)}</div>
      <div class="email-meta-row">
        <span style="font-family:monospace;font-size:13px;color:var(--primary);font-weight:700">${esc(e.id)}</span>
        ${statusBadge(e.status)} ${prioBadge(e.priority)} ${slaBadge(e.slaStatus)}
      </div>
      <div class="email-props-grid">
        ${prop('Team', e.team)} ${prop('Owner', e.owner)}
        ${prop('Category', e.category)} ${prop('Type', e.type)}
        ${prop('Mailbox', e.mailbox)} ${prop('Root Cause', e.rootCause)}
        ${prop('Delay (hrs)', Number(e.delayHours||0).toFixed(1))} ${prop('Escalation', e.escalationLevel)}
        ${prop('Created', fmtDate(e.createdTime))} ${prop('Last Action', fmtDate(e.lastActionTime))}
      </div>
      ${e.aiSummary ? `<div class="email-summary">
        <div class="email-summary-title">✦ AI Summary</div>
        <div class="email-summary-text">${esc(e.aiSummary)}</div>
      </div>` : ''}
    </div>
    <div class="journey-card">
      <div class="journey-title">Email Journey</div>
      <div class="journey-list">
        ${journey.length ? journey.map((s,i) => journeyStep(s, i === journey.length-1)).join('') : '<div style="text-align:center;padding:24px;color:var(--muted-fg);font-size:13px">No journey steps recorded</div>'}
      </div>
    </div>
  </div>`;
}

function prop(label, value) {
  return `<div class="email-prop"><span class="email-prop-label">${label}</span><span class="email-prop-value">${esc(value||'—')}</span></div>`;
}

function journeyStep(s, isLast) {
  const statusStyles = {
    Completed:   { bg:'var(--brand-green)', border:'rgba(0,196,140,.3)', icon:'✓' },
    'In Progress':{ bg:'var(--brand-blue)', border:'rgba(27,206,216,.3)', icon:'◌' },
    Pending:     { bg:'var(--muted-fg)', border:'var(--border)', icon:'◷' },
    Delayed:     { bg:'var(--destructive)', border:'rgba(255,55,94,.3)', icon:'!' },
  };
  const st = statusStyles[s.status] || statusStyles.Pending;
  return `<div class="journey-item">
    <div class="journey-line">
      <div class="journey-dot" style="background:color-mix(in srgb,${st.bg} 15%,transparent);border-color:${st.border};color:${st.bg};font-size:12px;font-weight:700">${st.icon}</div>
      ${!isLast ? '<div class="journey-connector"></div>' : ''}
    </div>
    <div class="journey-content">
      <div class="journey-action">${esc(s.action)}</div>
      ${s.performedBy ? `<div class="journey-by">By ${esc(s.performedBy)}</div>` : ''}
      <div class="journey-time">${s.timestamp ? fmtDate(s.timestamp) : ''}</div>
      ${s.notes ? `<div class="journey-notes">${esc(s.notes)}</div>` : ''}
    </div>
  </div>`;
}

// ═══════════════════════════════════════════════════════
//   USER MANAGEMENT PAGE
// ═══════════════════════════════════════════════════════

let usersData = [], allTeams = [];

async function renderUsers() {
  const u = state.user;
  if (!u || (!u.isAdmin && !u.canManageUsers)) {
    setPageContent('<div class="page-view"><div class="inner"><div class="card card-p"><p class="text-muted">Access denied.</p></div></div></div>');
    return;
  }

  setPageContent(`<div class="page-view"><div class="inner">
    <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:20px">
      <div>
        <div class="page-title font-display">User Management</div>
        <div class="page-subtitle">Manage access and team permissions</div>
      </div>
      <button class="btn btn-primary" onclick="openUserModal()">${icon('plus',14)} Add User</button>
    </div>
    <div style="margin-bottom:12px;display:flex;gap:8px">
      <input class="form-input" id="user-search" placeholder="Search users…" style="max-width:260px" oninput="filterUsers()">
    </div>
    <div class="user-table-wrap">
      <div class="table-scroll"><table>
        <thead><tr>
          <th>User</th><th>Email</th><th>Roles</th><th>Teams</th><th>Status</th><th>Created</th><th>Actions</th>
        </tr></thead>
        <tbody id="users-tbody"><tr><td colspan="7" style="text-align:center;padding:32px"><div class="animate-pulse" style="height:20px;background:var(--muted);border-radius:4px"></div></td></tr></tbody>
      </table></div>
    </div>
    <div id="user-modal-wrap"></div>
  </div></div>`);

  const [users, teams] = await Promise.all([
    api('/users').catch(() => []),
    api('/filter-options').then(o => o.teams || []).catch(() => []),
  ]);
  usersData = users;
  allTeams = teams;
  renderUsersTbody(users);
}

function renderUsersTbody(users) {
  const tbody = document.getElementById('users-tbody');
  if (!tbody) return;
  if (!users.length) {
    tbody.innerHTML = '<tr><td colspan="7" style="text-align:center;padding:24px;color:var(--muted-fg)">No users found</td></tr>';
    return;
  }
  tbody.innerHTML = users.map(u => `<tr>
    <td>
      <div style="display:flex;align-items:center;gap:10px">
        <div class="user-avatar">${(u.fullName||u.email||'?')[0].toUpperCase()}</div>
        <span style="font-weight:500">${esc(u.fullName||u.username)}</span>
      </div>
    </td>
    <td style="font-size:12px;color:var(--muted-fg)">${esc(u.email)}</td>
    <td>
      ${u.isAdmin ? `<span class="user-badge-admin">${icon('shield',10)} Admin</span> ` : ''}
      ${u.canManageUsers && !u.isAdmin ? `<span class="user-badge-manager">${icon('star',10)} Manager</span>` : ''}
      ${!u.isAdmin && !u.canManageUsers ? '<span style="font-size:12px;color:var(--muted-fg)">User</span>' : ''}
    </td>
    <td style="font-size:12px">
      ${(u.teams||[]).map(t=>`<span class="badge ${t.teamRole==='manager'?'bg-primary-10 text-primary':'bg-muted'}" style="margin:1px;color:${t.teamRole==='manager'?'var(--primary)':'var(--muted-fg)'}">${esc(t.teamName)}</span>`).join(' ') || '<span style="color:var(--muted-fg)">None</span>'}
    </td>
    <td><span class="badge ${u.isActive ? 'status-resolved' : 'status-delayed'}">${u.isActive ? 'Active' : 'Inactive'}</span></td>
    <td style="font-size:12px;color:var(--muted-fg)">${fmtDate(u.createdAt)}</td>
    <td>
      <button class="btn btn-sm btn-outline btn-icon" onclick="openUserModal(${u.id})" title="Edit">${icon('pencil',13)}</button>
      ${u.id !== state.user?.id ? `<button class="btn btn-sm btn-danger btn-icon" onclick="deleteUser(${u.id},'${esc(u.fullName||u.email)}')" title="Delete" style="margin-left:4px">${icon('trash',13)}</button>` : ''}
    </td>
  </tr>`).join('');
}

window.filterUsers = function() {
  const q = (document.getElementById('user-search')?.value || '').toLowerCase();
  const filtered = q ? usersData.filter(u =>
    (u.fullName||'').toLowerCase().includes(q) ||
    u.email.toLowerCase().includes(q) ||
    (u.username||'').toLowerCase().includes(q)
  ) : usersData;
  renderUsersTbody(filtered);
};

window.openUserModal = function(uid) {
  const user = uid ? usersData.find(u => u.id === uid) : null;
  const isEdit = !!user;
  const wrap = document.getElementById('user-modal-wrap');
  if (!wrap) return;

  const teamAccessMap = {};
  (user?.teams || []).forEach(t => { teamAccessMap[t.teamId] = t.teamRole; });

  wrap.innerHTML = `<div class="modal-overlay" onclick="if(event.target===this)closeUserModal()">
    <div class="modal" onclick="event.stopPropagation()">
      <div class="modal-header">
        <span class="modal-title">${isEdit ? 'Edit User' : 'Add New User'}</span>
        <button class="modal-close" onclick="closeUserModal()">${icon('x',16)}</button>
      </div>
      <div class="modal-body">
        <div id="modal-error" class="login-error hidden"></div>
        <div class="form-group">
          <label class="form-label">Full Name</label>
          <input class="form-input" id="m-fullname" value="${esc(user?.fullName||'')}" placeholder="Full name">
        </div>
        ${!isEdit ? `<div class="form-group">
          <label class="form-label">Email <span style="color:var(--destructive)">*</span></label>
          <input class="form-input" id="m-email" type="email" placeholder="user@company.com">
        </div>` : `<div class="form-group">
          <label class="form-label">Email</label>
          <div style="font-size:13px;color:var(--muted-fg);padding:8px 0">${esc(user.email)}</div>
        </div>`}
        <div class="form-group">
          <label class="form-label">${isEdit ? 'New Password (leave blank to keep)' : 'Password *'}</label>
          <div class="form-input-wrap">
            <input class="form-input" id="m-password" type="password" placeholder="${isEdit?'Leave blank to keep':'Minimum 6 characters'}">
            <button class="toggle-pw" type="button" onclick="togglePw('m-password',this)">${icon('eye',15)}</button>
          </div>
        </div>
        <div class="form-group">
          <label class="form-label">Permissions</label>
          <div style="display:flex;gap:16px;flex-wrap:wrap;margin-top:4px">
            <label class="checkbox-label"><input type="checkbox" id="m-admin" ${user?.isAdmin?'checked':''}> Admin</label>
            <label class="checkbox-label"><input type="checkbox" id="m-manager" ${user?.canManageUsers?'checked':''}> Can Manage Users</label>
            ${isEdit?`<label class="checkbox-label"><input type="checkbox" id="m-active" ${user?.isActive!==false?'checked':''}> Active</label>`:''}
          </div>
        </div>
        <div class="form-group">
          <label class="form-label">Team Access</label>
          <table class="team-access-table">
            ${allTeams.map(t=>{
              const role = teamAccessMap[t.id] || 'none';
              return `<tr>
                <td style="width:120px;font-weight:500">${esc(t.name)}</td>
                <td><select data-teamid="${t.id}" class="team-role-sel">
                  <option value="none" ${role==='none'?'selected':''}>None</option>
                  <option value="member" ${role==='member'?'selected':''}>View</option>
                  <option value="manager" ${role==='manager'?'selected':''}>Manager</option>
                </select></td>
              </tr>`;
            }).join('')}
          </table>
          <div style="margin-top:8px;display:flex;gap:8px">
            <button class="btn btn-outline btn-sm" onclick="setAllTeamRoles('member')">Select All (View)</button>
            <button class="btn btn-outline btn-sm" onclick="setAllTeamRoles('none')">Deselect All</button>
          </div>
        </div>
      </div>
      <div class="modal-footer">
        <button class="btn btn-outline" onclick="closeUserModal()">Cancel</button>
        <button class="btn btn-primary" id="modal-save" onclick="saveUser(${uid||'null'})">${isEdit?'Save Changes':'Add User'}</button>
      </div>
    </div>
  </div>`;
};

window.setAllTeamRoles = function(role) {
  document.querySelectorAll('.team-role-sel').forEach(s => s.value = role);
};

window.togglePw = function(id, btn) {
  const inp = document.getElementById(id);
  if (!inp) return;
  inp.type = inp.type === 'password' ? 'text' : 'password';
  btn.innerHTML = icon(inp.type === 'text' ? 'eyeOff' : 'eye', 15);
};

window.closeUserModal = function() {
  const wrap = document.getElementById('user-modal-wrap');
  if (wrap) wrap.innerHTML = '';
};

window.saveUser = async function(uid) {
  const btn = document.getElementById('modal-save');
  const errEl = document.getElementById('modal-error');
  if (btn) btn.disabled = true;
  if (errEl) errEl.classList.add('hidden');

  const teamAccess = [...document.querySelectorAll('.team-role-sel')].map(s => ({
    teamId: parseInt(s.dataset.teamid), role: s.value,
  }));

  const body = {
    fullName: document.getElementById('m-fullname')?.value?.trim() || '',
    password: document.getElementById('m-password')?.value || '',
    isAdmin: document.getElementById('m-admin')?.checked || false,
    canManageUsers: document.getElementById('m-manager')?.checked || false,
    isActive: document.getElementById('m-active')?.checked !== false,
    teamAccess,
  };

  if (!uid) {
    body.email = document.getElementById('m-email')?.value?.trim() || '';
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(body.email)) {
      if (errEl) { errEl.textContent = 'Valid email is required'; errEl.classList.remove('hidden'); }
      if (btn) btn.disabled = false;
      return;
    }
    if (!body.password || body.password.length < 6) {
      if (errEl) { errEl.textContent = 'Password must be at least 6 characters'; errEl.classList.remove('hidden'); }
      if (btn) btn.disabled = false;
      return;
    }
  }

  try {
    if (uid) await api(`/users/${uid}`, { method: 'PUT', body: JSON.stringify(body) });
    else await api('/users', { method: 'POST', body: JSON.stringify(body) });
    closeUserModal();
    showToast(uid ? 'User updated' : 'User created', 'success');
    await renderUsers();
  } catch (e) {
    if (errEl) { errEl.textContent = e.message || 'Error saving user'; errEl.classList.remove('hidden'); }
    if (btn) btn.disabled = false;
  }
};

window.deleteUser = async function(uid, name) {
  if (!confirm(`Delete user "${name}"? This cannot be undone.`)) return;
  try {
    await api(`/users/${uid}`, { method: 'DELETE' });
    showToast('User deleted', 'success');
    usersData = usersData.filter(u => u.id !== uid);
    renderUsersTbody(usersData);
  } catch (e) {
    showToast(e.message || 'Error deleting user', 'error');
  }
};

// ═══════════════════════════════════════════════════════
//   LOGIN / AUTH PAGES
// ═══════════════════════════════════════════════════════

function renderLogin() {
  const box = document.getElementById('login-box');
  if (!box) return;
  box.innerHTML = `
    <img src="images/logo.png" class="login-logo" alt="Saqer AI" onerror="this.src='data:image/svg+xml,<svg xmlns=%22http://www.w3.org/2000/svg%22 viewBox=%220 0 64 64%22><rect fill=%22%234f008c%22 rx=%2212%22 width=%2264%22 height=%2264%22/><text x=%2250%%25%22 y=%2255%%25%22 dominant-baseline=%22middle%22 text-anchor=%22middle%22 font-size=%2236%22 fill=%22white%22>S</text></svg>'">
    <h1 class="login-title font-display">Saqer AI Dashboard</h1>
    <p class="login-sub">Sign in to your account</p>
    <div class="login-card">
      <div id="login-error" class="login-error hidden"></div>
      <div class="form-group">
        <label class="form-label">Email</label>
        <input class="form-input" id="login-email" type="email" placeholder="you@company.com" autocomplete="email">
      </div>
      <div class="form-group">
        <label class="form-label">Password</label>
        <div class="form-input-wrap">
          <input class="form-input" id="login-password" type="password" autocomplete="current-password" onkeydown="if(event.key==='Enter')doLogin()">
          <button class="toggle-pw" type="button" onclick="togglePwLogin(this)">${icon('eye',15)}</button>
        </div>
      </div>
      <button class="btn btn-primary btn-full" id="login-btn" onclick="doLogin()">Sign In</button>
      <a class="login-forgot" onclick="navigateTo('forgot-password')">Forgot password?</a>
    </div>`;
}

window.togglePwLogin = function(btn) {
  const inp = document.getElementById('login-password');
  if (!inp) return;
  inp.type = inp.type === 'password' ? 'text' : 'password';
  btn.innerHTML = icon(inp.type === 'text' ? 'eyeOff' : 'eye', 15);
};

window.doLogin = async function() {
  const email = document.getElementById('login-email')?.value?.trim();
  const password = document.getElementById('login-password')?.value;
  const errEl = document.getElementById('login-error');
  const btn = document.getElementById('login-btn');
  if (errEl) errEl.classList.add('hidden');
  if (btn) btn.disabled = true;

  try {
    const res = await api('/auth/login', { method: 'POST', body: JSON.stringify({ email, password }) });
    state.user = res.user;
    navigateTo('dashboard', true);
  } catch (e) {
    if (errEl) { errEl.textContent = e.message || 'Invalid credentials'; errEl.classList.remove('hidden'); }
  } finally {
    if (btn) btn.disabled = false;
  }
};

function renderForgotPassword() {
  const box = document.getElementById('login-box');
  if (!box) return;
  box.innerHTML = `
    <img src="images/logo.png" class="login-logo" alt="Saqer AI" onerror="this.style.display='none'">
    <h1 class="login-title font-display">Reset Password</h1>
    <p class="login-sub">Enter your email to receive reset instructions</p>
    <div class="login-card">
      <div id="fp-msg" class="hidden" style="background:color-mix(in srgb,var(--brand-green) 10%,transparent);border:1px solid color-mix(in srgb,var(--brand-green) 25%,transparent);color:var(--brand-green);border-radius:8px;padding:10px 14px;font-size:13px;margin-bottom:12px"></div>
      <div class="form-group">
        <label class="form-label">Email Address</label>
        <input class="form-input" id="fp-email" type="email" placeholder="you@company.com">
      </div>
      <button class="btn btn-primary btn-full" onclick="doForgotPassword()">Send Reset Link</button>
      <a class="login-forgot" onclick="navigateTo('login')">Back to login</a>
    </div>`;
}

window.doForgotPassword = function() {
  const el = document.getElementById('fp-msg');
  if (el) { el.textContent = 'If this email is registered, reset instructions have been sent.'; el.classList.remove('hidden'); }
};

function renderResetPassword() {
  const box = document.getElementById('login-box');
  if (!box) return;
  box.innerHTML = `
    <img src="images/logo.png" class="login-logo" alt="Saqer AI" onerror="this.style.display='none'">
    <h1 class="login-title font-display">New Password</h1>
    <p class="login-sub">Enter your new password below</p>
    <div class="login-card">
      <div class="form-group">
        <label class="form-label">New Password</label>
        <input class="form-input" id="rp-pw" type="password" placeholder="Min 6 characters">
      </div>
      <div class="form-group">
        <label class="form-label">Confirm Password</label>
        <input class="form-input" id="rp-pw2" type="password" placeholder="Repeat password">
      </div>
      <button class="btn btn-primary btn-full" onclick="doResetPassword()">Set New Password</button>
      <a class="login-forgot" onclick="navigateTo('login')">Back to login</a>
    </div>`;
}

window.doResetPassword = function() {
  const pw = document.getElementById('rp-pw')?.value;
  const pw2 = document.getElementById('rp-pw2')?.value;
  if (!pw || pw.length < 6) { showToast('Password must be at least 6 characters', 'error'); return; }
  if (pw !== pw2) { showToast('Passwords do not match', 'error'); return; }
  showToast('Password reset is a backend feature – implement token flow in app.py', 'info');
};

// ═══════════════════════════════════════════════════════
//   SEARCH
// ═══════════════════════════════════════════════════════

let searchTimer;

function initSearch() {
  const inp = document.getElementById('search-input');
  const dd  = document.getElementById('search-dropdown');
  if (!inp || !dd) return;

  inp.addEventListener('input', () => {
    clearTimeout(searchTimer);
    if (!inp.value.trim()) { dd.innerHTML = ''; dd.classList.add('hidden'); return; }
    searchTimer = setTimeout(async () => {
      const results = await api('/dashboard/emails/search?q=' + encodeURIComponent(inp.value.trim())).catch(() => []);
      if (!results.length) { dd.innerHTML = ''; dd.classList.add('hidden'); return; }
      dd.innerHTML = results.map(e => `
        <div class="search-item" onclick="navigateTo('email/${esc(e.id)}');document.getElementById('search-input').value='';document.getElementById('search-dropdown').classList.add('hidden')">
          <div style="display:flex;justify-content:space-between;margin-bottom:2px">
            <span class="search-item-id">${esc(e.id)}</span>
            ${statusBadge(e.status)}
          </div>
          <div class="search-item-subject truncate" dir="auto">${esc(e.subject)}</div>
          <div class="search-item-meta">${esc(e.mailbox)}</div>
        </div>`).join('');
      dd.classList.remove('hidden');
    }, 300);
  });

  document.addEventListener('click', e => {
    if (!inp.contains(e.target) && !dd.contains(e.target)) dd.classList.add('hidden');
  });
}

// ═══════════════════════════════════════════════════════
//   HELPERS
// ═══════════════════════════════════════════════════════

function esc(s) { return String(s || '').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;'); }

function fmtDate(iso) {
  if (!iso) return '—';
  try {
    const d = new Date(iso);
    return d.toLocaleString('en-GB', { day:'2-digit', month:'short', hour:'2-digit', minute:'2-digit', hour12: false });
  } catch { return iso; }
}

function statusBadge(s) {
  const cls = { Open:'status-open', 'In Progress':'status-inprogress', Delayed:'status-delayed', Resolved:'status-resolved', Escalated:'status-escalated' }[s] || 'bg-muted';
  return `<span class="badge ${cls}">${esc(s)}</span>`;
}
function prioBadge(p) {
  const cls = { Critical:'prio-critical', High:'prio-high', Medium:'prio-medium', Low:'prio-low' }[p] || 'bg-muted';
  return `<span class="badge ${cls}">${esc(p)}</span>`;
}
function slaBadge(s) {
  const cls = { 'On Track':'sla-ontrack', Warning:'sla-warning', 'At Risk':'sla-atrisk', Breached:'sla-breached' }[s] || 'bg-muted';
  return `<span class="badge ${cls}">${esc(s)}</span>`;
}

// ═══════════════════════════════════════════════════════
//   INIT
// ═══════════════════════════════════════════════════════

window.navigateTo = navigateTo;

window.addEventListener('popstate', handleRoute);

document.addEventListener('DOMContentLoaded', () => {
  // Auto-refresh every 5 minutes
  if (state.refreshInterval) clearInterval(state.refreshInterval);
  state.refreshInterval = setInterval(() => {
    state.lastUpdated = new Date();
    const lt = document.getElementById('last-updated');
    if (lt) lt.textContent = state.lastUpdated.toLocaleTimeString('en-US',{hour:'numeric',minute:'2-digit',hour12:true});
    const route = getRoute();
    if (route === 'dashboard' || route === '') renderDashboard();
    else if (route === 'overview') renderOverview();
  }, 5 * 60 * 1000);

  initSearch();
  handleRoute();
});
