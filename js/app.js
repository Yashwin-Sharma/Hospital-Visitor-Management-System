/* app.js — readable browser script; shares exports through window.HVMS. */
(function (HVMS) {
  'use strict';

// Imported from config.js
const { APP_NAME, NAV_ITEMS } = HVMS;
// Imported from storage.js
const { initializeStorage, getAccounts, saveAccounts, getHospitalData, saveHospitalData,
  getCurrentHospitalId, getRememberedHospitalId, rememberHospitalId, makeId } = HVMS;
// Imported from auth.js
const { login, registerHospital, getCurrentHospital, logout } = HVMS;
// Imported from patients.js
const { savePatient, archivePatient } = HVMS;
// Imported from visitors.js
const { registerVisitor, checkInVisitor, checkOutVisitor, cancelVisitor, getVisitor } = HVMS;
// Imported from dashboard.js
const { getDashboardStats, getRecentVisitors, getActiveVisitors } = HVMS;
// Imported from utils.js
const { escapeHTML, formatDate, formatDateTime, formatTime, formatDuration, localDate, localTime,
  combineLocalDateTime, statusForVisitor, statusLabel } = HVMS;
// Imported from ui.js
const { showToast, confirmAction } = HVMS;

const state = {
  hospital: null,
  section: 'dashboard',
  allVisitorQuery: '',
  globalQuery: '',
  visitorStatusFilter: 'all',
  visitorDateFilter: '',
  visitorWardFilter: 'all',
  visitorSort: 'recent'
};

const $ = (selector, root = document) => root.querySelector(selector);
const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];
const getData = () => getHospitalData(state.hospital?.id);

function setAuthMode(mode = 'login', message = '') {
  $('#authShell').classList.remove('hidden');
  $('#appShell').classList.add('hidden');
  const root = $('#authView');
  if (mode === 'register') {
    root.innerHTML = `
      <div class="auth-heading"><span class="eyebrow">NEW HOSPITAL ACCOUNT</span><h2>Create your<br><em>hospital profile.</em></h2><p>Set up a separate workspace for your visitor records.</p></div>
      <form id="hospitalRegisterForm" class="auth-form" novalidate>
        <label>Hospital name<input name="name" type="text" placeholder="e.g. Northside Medical Centre" maxlength="70" required></label>
        <label>Hospital ID<input name="id" type="text" placeholder="e.g. NORTH001" maxlength="20" autocomplete="username" required></label>
        <label>Contact number <span class="optional-label">OPTIONAL</span><input name="contact" type="tel" placeholder="Hospital contact number"></label>
        <label>Password<div class="password-wrap"><input name="password" type="password" placeholder="Create a password" minlength="8" required><button type="button" class="password-toggle" data-action="toggle-password">Show</button></div></label>
        <label>Confirm password<input name="confirmPassword" type="password" placeholder="Enter password again" minlength="8" required></label>
        <div class="auth-notice ${message ? 'is-visible' : ''}" id="authNotice">${escapeHTML(message)}</div>
        <button class="button button-gold button-full" type="submit">Create hospital account <span>↗</span></button>
      </form>
      <p class="auth-switch">Already registered? <button type="button" data-action="auth-login">Back to sign in</button></p>
      <p class="auth-legal">Academic demonstration only. Do not enter real patient data.</p>`;
    return;
  }

  root.innerHTML = `
    <div class="auth-heading"><span class="eyebrow">SECURE HOSPITAL ACCESS PORTAL</span><h2>Welcome<br><em>back.</em></h2><p>Sign in to manage and monitor hospital visits.</p></div>
    <form id="loginForm" class="auth-form" novalidate>
      <label>Hospital ID<input id="loginHospitalId" name="hospitalId" type="text" placeholder="Enter your hospital ID" autocomplete="username" value="${escapeHTML(getRememberedHospitalId())}" required></label>
      <label>Password<div class="password-wrap"><input name="password" type="password" placeholder="Enter your password" autocomplete="current-password" required><button type="button" class="password-toggle" data-action="toggle-password">Show</button></div></label>
      <div class="form-line"><label class="checkbox-label"><input type="checkbox" name="remember" ${getRememberedHospitalId() ? 'checked' : ''}> <span>Remember hospital ID</span></label><span class="secure-note">✦ Demo access</span></div>
      <div class="auth-notice ${message ? 'is-visible' : ''}" id="authNotice">${escapeHTML(message)}</div>
      <button class="button button-gold button-full" type="submit">Sign in to dashboard <span>↗</span></button>
    </form>
    <div class="demo-access"><div class="demo-heading"><span>DEMO CREDENTIALS</span><i>FOR TESTING</i></div>
      <div class="demo-account"><div><strong>CityCare Hospital</strong><small>HOSP001 · Hospital@123</small></div><button type="button" data-action="fill-demo" data-id="HOSP001">Use</button></div>
      <div class="demo-account"><div><strong>MedLife Hospital</strong><small>HOSP002 · Hospital@123</small></div><button type="button" data-action="fill-demo" data-id="HOSP002">Use</button></div>
      <div class="demo-account"><div><strong>Royal Health Hospital</strong><small>HOSP003 · Hospital@123</small></div><button type="button" data-action="fill-demo" data-id="HOSP003">Use</button></div>
    </div>
    <p class="auth-switch">New hospital? <button type="button" data-action="auth-register">Create a hospital account</button></p>
    <p class="auth-legal">Prototype authentication uses browser storage. Not for real patient information.</p>`;
}

function showApplication() {
  const hospital = getCurrentHospital();
  if (!hospital) {
    state.hospital = null;
    setAuthMode('login');
    return;
  }
  state.hospital = hospital;
  $('#authShell').classList.add('hidden');
  $('#appShell').classList.remove('hidden');
  const data = getData();
  $('#sidebarHospitalName').textContent = data.hospital.name;
  $('#topbarHospitalName').textContent = data.hospital.name;
  $('#profileName').textContent = data.hospital.name;
  $('#profileInitials').textContent = data.hospital.name.split(/\s+/).slice(0, 2).map((part) => part[0]).join('').toUpperCase();
  renderNavigation();
  renderPage();
  updateClock();
}

function renderNavigation() {
  const groups = [...new Set(NAV_ITEMS.map((item) => item.group))];
  $('#sidebarNav').innerHTML = groups.map((group) => `
    <div class="nav-group"><span class="nav-group-label">${escapeHTML(group)}</span>
      ${NAV_ITEMS.filter((item) => item.group === group).map((item) => `
        <button class="nav-link ${state.section === item.id ? 'active' : ''}" data-nav="${item.id}">
          <span class="nav-icon">${item.icon}</span><span>${escapeHTML(item.label)}</span>${item.id === 'active' ? `<b class="nav-count">${getActiveVisitors(getData()).length}</b>` : ''}
        </button>`).join('')}
    </div>`).join('');
}

function pageHeading(eyebrow, title, description, action = '') {
  return `<div class="page-heading"><div><span class="eyebrow">${escapeHTML(eyebrow)}</span><h1>${title}</h1><p>${escapeHTML(description)}</p></div>${action ? `<div class="heading-action">${action}</div>` : ''}</div>`;
}

function statusPill(visitor) {
  const status = statusForVisitor(visitor);
  return `<span class="status-pill status-${escapeHTML(status)}"><i></i>${escapeHTML(statusLabel(status))}</span>`;
}

function actionButton(action, label, id, variant = 'ghost', icon = '') {
  return `<button type="button" class="table-action ${variant}" data-action="${action}" data-id="${escapeHTML(id)}" title="${escapeHTML(label)}">${icon ? `<span>${icon}</span>` : ''}${escapeHTML(label)}</button>`;
}

function visitorActions(visitor) {
  const status = statusForVisitor(visitor);
  let buttons = actionButton('view-visitor', 'View', visitor.id, 'ghost', '↗');
  if (status === 'scheduled') buttons += actionButton('checkin-visitor', 'Check in', visitor.id, 'soft-gold', '＋');
  if (['checked-in', 'overdue'].includes(status)) buttons += actionButton('checkout-visitor', 'Check out', visitor.id, 'soft-green', '↘');
  if (status === 'scheduled') buttons += actionButton('cancel-visitor', 'Cancel', visitor.id, 'ghost danger-text');
  return `<div class="table-actions">${buttons}</div>`;
}

function renderDashboard() {
  const data = getData();
  const stats = getDashboardStats(data);
  const recent = getRecentVisitors(data, 6);
  const active = getActiveVisitors(data).slice(0, 4);
  const activity = (data.activity || []).slice(0, 5);
  const cards = [
    { label: 'Total visitors today', value: stats.totalToday, icon: '♙', note: 'Registered for today', accent: 'gold' },
    { label: 'Currently inside', value: stats.inside, icon: '◉', note: 'Visitors on premises', accent: 'green' },
    { label: 'Checked out today', value: stats.checkedOutToday, icon: '↘', note: 'Completed visits', accent: 'neutral' },
    { label: 'Scheduled today', value: stats.scheduledToday, icon: '◷', note: 'Awaiting arrival', accent: 'maroon' }
  ];
  return `${pageHeading('OVERVIEW', `Good ${getGreeting()}, <em>${escapeHTML(data.hospital.name.split(' ')[0])}.</em>`, 'Here is your visitor activity at a glance.', `<button class="button button-gold" data-nav="register">＋ Register visitor</button>`)}
    <section class="stats-grid">${cards.map((card) => `<article class="stat-card"><div class="stat-top"><span>${escapeHTML(card.label)}</span><span class="stat-icon ${card.accent}">${card.icon}</span></div><strong class="stat-value">${card.value}</strong><small>${escapeHTML(card.note)}</small><div class="stat-rule"></div></article>`).join('')}</section>
    <div class="dashboard-grid">
      <section class="panel recent-panel"><div class="panel-heading"><div><span class="eyebrow">LATEST RECORDS</span><h2>Recent visitors</h2></div><button class="text-link" data-nav="visitors">View all <span>↗</span></button></div>
        ${recent.length ? `<div class="table-wrap"><table><thead><tr><th>VISITOR</th><th>PATIENT</th><th>VISIT DATE</th><th>STATUS</th><th></th></tr></thead><tbody>${recent.map((visitor) => `<tr><td><div class="person-cell"><span class="table-avatar">${escapeHTML(initials(visitor.visitorName))}</span><div><strong>${escapeHTML(visitor.visitorName)}</strong><small>${escapeHTML(visitor.id)}</small></div></div></td><td><strong>${escapeHTML(visitor.patientName)}</strong><small class="sub-cell">${escapeHTML(visitor.ward)} · Room ${escapeHTML(visitor.room)}</small></td><td>${formatDate(visitor.visitDate)}<small class="sub-cell">${formatTime(visitor.arrivalTime)}</small></td><td>${statusPill(visitor)}</td><td>${actionButton('view-visitor', 'Open', visitor.id, 'ghost', '↗')}</td></tr>`).join('')}</tbody></table></div>` : emptyState('♙', 'No visitor records yet', 'Register your first visitor to begin tracking activity.')}
      </section>
      <section class="panel active-panel"><div class="panel-heading"><div><span class="eyebrow">LIVE PRESENCE</span><h2>Currently inside</h2></div><span class="live-indicator"><i></i> LIVE</span></div>
        ${active.length ? `<div class="active-list">${active.map((visitor) => `<div class="active-item"><span class="active-avatar">${escapeHTML(initials(visitor.visitorName))}</span><div class="active-info"><strong>${escapeHTML(visitor.visitorName)}</strong><small>For ${escapeHTML(visitor.patientName)} · ${escapeHTML(visitor.room)}</small><small class="active-time">Since ${formatDateTime(visitor.checkInAt)}</small></div><span class="active-status ${statusForVisitor(visitor) === 'overdue' ? 'is-overdue' : ''}">${statusForVisitor(visitor) === 'overdue' ? 'OVERDUE' : 'INSIDE'}</span></div>`).join('')}</div><button class="button button-outline button-full" data-nav="active">View active visitors</button>` : emptyState('◉', 'No one inside right now', 'Checked-in visitors will appear here.')}
      </section>
      <section class="panel activity-panel"><div class="panel-heading"><div><span class="eyebrow">AUDIT TRAIL</span><h2>Recent activity</h2></div><button class="text-link" data-action="notifications">See activity <span>↗</span></button></div>
        ${activity.length ? `<div class="activity-list">${activity.map((item) => `<div class="activity-item"><span class="activity-dot activity-${escapeHTML(item.type)}"></span><div><strong>${escapeHTML(item.message)}</strong><small>${formatDateTime(item.at)}</small></div></div>`).join('')}</div>` : emptyState('◷', 'No activity recorded', 'Actions performed in this workspace will appear here.')}
      </section>
      <section class="panel welcome-panel"><span class="welcome-spark">✦</span><span class="eyebrow">A CLEARER WAY TO CARE</span><h2>Every visit,<br><em>accounted for.</em></h2><p>Keep patient associations, visitor presence, and exit records in one considered workflow.</p><button class="text-link" data-nav="register">Start a new registration <span>↗</span></button></section>
    </div>`;
}

function getGreeting() {
  const hour = new Date().getHours();
  if (hour < 12) return 'morning';
  if (hour < 17) return 'afternoon';
  return 'evening';
}

function initials(name = '') { return name.trim().split(/\s+/).slice(0, 2).map((word) => word[0] || '').join('').toUpperCase() || 'V'; }

function emptyState(icon, title, description) {
  return `<div class="empty-state"><span class="empty-icon">${icon}</span><strong>${escapeHTML(title)}</strong><p>${escapeHTML(description)}</p></div>`;
}

function defaultSchedule(data) {
  const now = new Date();
  const settings = data.hospital.settings;
  let start = localTime(now);
  if (start < settings.visitingStart) start = settings.visitingStart;
  if (start >= settings.visitingEnd) start = settings.visitingStart;
  const [hour, minute] = start.split(':').map(Number);
  const endDate = new Date();
  endDate.setHours(hour, minute + Number(settings.defaultVisitDuration), 0, 0);
  let end = localTime(endDate);
  if (end > settings.visitingEnd || end <= start) end = settings.visitingEnd;
  return { date: localDate(), start, end };
}

function renderRegister() {
  const data = getData();
  const schedule = defaultSchedule(data);
  const patients = data.patients || [];
  return `${pageHeading('VISITOR MANAGEMENT', 'Register a <em>visitor.</em>', 'Capture visitor details, associate a patient, and issue a visit pass.')}
    <form id="visitorForm" class="form-layout" novalidate>
      <section class="panel form-panel"><div class="form-section-title"><span class="section-number">01</span><div><h2>Visitor information</h2><p>Enter the person’s contact and visit details.</p></div></div>
        <div class="form-grid two-col">
          <label class="field">Full name <b>*</b><input name="visitorName" type="text" placeholder="Enter visitor's full name" maxlength="70" required></label>
          <label class="field">Mobile number <b>*</b><input name="phone" type="tel" inputmode="numeric" maxlength="10" placeholder="10-digit mobile number" required></label>
          <label class="field">Gender <span class="optional-label">OPTIONAL</span><select name="gender"><option value="">Select gender</option><option>Female</option><option>Male</option><option>Other</option><option>Prefer not to say</option></select></label>
          <label class="field">Relationship with patient <b>*</b><select name="relationship" required><option value="">Select relationship</option><option>Parent</option><option>Spouse</option><option>Son</option><option>Daughter</option><option>Sibling</option><option>Relative</option><option>Friend</option><option>Caregiver</option><option>Other</option></select></label>
          <label class="field">Identification type <span class="optional-label">OPTIONAL</span><select name="idType"><option value="Not provided">Not provided</option><option>Aadhaar card</option><option>Driving Licence</option><option>Voter ID</option><option>Passport</option><option>Other</option></select></label>
          <label class="field">Purpose of visit <b>*</b><select name="purpose" required><option value="">Select purpose</option><option>Patient visit</option><option>Caregiver support</option><option>Medical consultation</option><option>Deliver belongings</option><option>Other</option></select></label>
        </div>
        <p class="privacy-hint">For this demonstration, identification numbers are not collected or stored. Avoid entering real personal or patient information.</p>
      </section>
      <section class="panel form-panel"><div class="form-section-title"><span class="section-number">02</span><div><h2>Patient association</h2><p>Every visit must be linked to a patient in this hospital.</p></div></div>
        ${patients.length ? `<div class="form-grid two-col"><label class="field">Select patient <b>*</b><select name="patientId" id="patientSelect" required><option value="">Choose a patient</option>${patients.map((patient) => `<option value="${escapeHTML(patient.id)}">${escapeHTML(patient.name)} · ${escapeHTML(patient.id)}</option>`).join('')}</select></label><div id="patientSummary" class="patient-summary empty-summary"><span>✚</span><div><strong>Patient details</strong><small>Select a patient to view ward and room information.</small></div></div></div><button type="button" class="text-link add-inline" data-action="add-patient">＋ Add a patient to directory</button>` : `${emptyState('✚', 'No patients in this directory', 'Add a patient before registering a visitor.')}<button type="button" class="button button-outline" data-action="add-patient">＋ Add first patient</button>`}
      </section>
      <section class="panel form-panel"><div class="form-section-title"><span class="section-number">03</span><div><h2>Visiting schedule</h2><p>Set the authorized arrival and departure window.</p></div><span class="hours-chip">HOURS ${escapeHTML(data.hospital.settings.visitingStart)} – ${escapeHTML(data.hospital.settings.visitingEnd)}</span></div>
        <div class="form-grid three-col">
          <label class="field">Visit date <b>*</b><input name="visitDate" type="date" min="${localDate()}" value="${schedule.date}" required></label>
          <label class="field">Scheduled arrival <b>*</b><input name="arrivalTime" type="time" value="${schedule.start}" required></label>
          <label class="field">Permitted departure <b>*</b><input name="departureTime" type="time" value="${schedule.end}" required></label>
          <label class="field">Visitor count (including this visitor)<input name="visitorCount" type="number" min="1" max="${Number(data.hospital.settings.maxVisitorsPerPatient)}" value="1"><small>Maximum ${Number(data.hospital.settings.maxVisitorsPerPatient)} simultaneous visitor(s) per patient.</small></label>
        </div>
        <div id="restrictedBox" class="restricted-box hidden"><strong>⚠ Restricted patient</strong><p>Authorization is required before registering this visit.</p><label class="field">Authorization note <b>*</b><textarea name="authorizationNote" rows="2" placeholder="Enter who authorized this visit and the reason"></textarea></label><label class="checkbox-label"><input name="restrictedConfirmed" type="checkbox"><span>I confirm that this visit has been authorized.</span></label></div>
      </section>
      <div class="form-submit-row"><button type="button" class="button button-outline" data-action="clear-visitor-form">Clear form</button><span class="submit-spacer"></span><button type="submit" class="button button-outline" name="submitMode" value="scheduled">Register visitor</button><button type="submit" class="button button-gold" name="submitMode" value="checkin">Register & check in <span>↗</span></button></div>
    </form>`;
}

function renderVisitorsTable(visitors, showPatient = true) {
  if (!visitors.length) return emptyState('♙', 'No matching visitors', 'Try changing your search or filters, or register a new visitor.');
  return `<div class="table-wrap"><table class="data-table"><thead><tr><th>PASS / VISITOR</th>${showPatient ? '<th>PATIENT</th>' : ''}<th>VISIT DATE</th><th>SCHEDULE</th><th>CHECK-IN / OUT</th><th>STATUS</th><th>ACTIONS</th></tr></thead><tbody>${visitors.map((visitor) => `<tr>
    <td><div class="person-cell"><span class="table-avatar">${escapeHTML(initials(visitor.visitorName))}</span><div><strong>${escapeHTML(visitor.visitorName)}</strong><small>${escapeHTML(visitor.id)}</small></div></div></td>
    ${showPatient ? `<td><strong>${escapeHTML(visitor.patientName)}</strong><small class="sub-cell">${escapeHTML(visitor.ward)} · Room ${escapeHTML(visitor.room)}</small></td>` : ''}
    <td>${formatDate(visitor.visitDate)}</td><td>${formatTime(visitor.arrivalTime)} – ${formatTime(visitor.departureTime)}</td>
    <td><span class="time-cell">${visitor.checkInAt ? formatDateTime(visitor.checkInAt) : '—'}</span><small class="sub-cell">Out: ${visitor.checkOutAt ? formatDateTime(visitor.checkOutAt) : '—'}</small></td>
    <td>${statusPill(visitor)}</td><td>${visitorActions(visitor)}</td></tr>`).join('')}</tbody></table></div>`;
}

function filteredVisitors({ section = 'visitors', query = '' } = {}) {
  const data = getData();
  let visitors = [...data.visitors];
  if (section === 'active') visitors = visitors.filter((visitor) => ['checked-in', 'overdue'].includes(statusForVisitor(visitor)));
  if (section === 'history') visitors = visitors.filter((visitor) => ['checked-out', 'cancelled', 'expired'].includes(statusForVisitor(visitor)));
  const search = query.trim().toLowerCase();
  if (search) visitors = visitors.filter((visitor) => [visitor.visitorName, visitor.patientName, visitor.phone, visitor.id, visitor.patientId, visitor.ward, visitor.room].some((value) => String(value || '').toLowerCase().includes(search)));
  if (state.visitorStatusFilter !== 'all' && section === 'visitors') visitors = visitors.filter((visitor) => statusForVisitor(visitor) === state.visitorStatusFilter);
  if (state.visitorDateFilter) visitors = visitors.filter((visitor) => visitor.visitDate === state.visitorDateFilter);
  if (state.visitorWardFilter !== 'all') visitors = visitors.filter((visitor) => visitor.ward === state.visitorWardFilter);
  visitors.sort((a, b) => state.visitorSort === 'name' ? a.visitorName.localeCompare(b.visitorName) : new Date(b.createdAt) - new Date(a.createdAt));
  return visitors;
}

function renderVisitorList(section) {
  const data = getData();
  const isActive = section === 'active';
  const isHistory = section === 'history';
  const heading = isActive ? pageHeading('LIVE PRESENCE', 'Active <em>visitors.</em>', 'Monitor visitors currently inside the hospital and record their exit.') : isHistory ? pageHeading('VISIT ARCHIVE', 'Visitor <em>history.</em>', 'Review completed, cancelled, and expired visit records.') : pageHeading('VISITOR MANAGEMENT', 'All <em>visitors.</em>', 'Search, review, and manage every visitor registration.', `<button class="button button-gold" data-nav="register">＋ Register visitor</button>`);
  const visitors = filteredVisitors({ section, query: section === 'visitors' ? state.allVisitorQuery : '' });
  const wards = [...new Set(data.patients.map((patient) => patient.ward))].sort();
  return `${heading}
    <section class="panel list-panel"><div class="list-toolbar"><div class="toolbar-search"><span>⌕</span><input id="sectionSearch" type="search" value="${escapeHTML(section === 'visitors' ? state.allVisitorQuery : '')}" placeholder="Search by visitor, patient, phone or pass ID…"></div>
      <div class="toolbar-filters">${!isActive && !isHistory ? `<select id="statusFilter" aria-label="Filter by status"><option value="all">All statuses</option>${['scheduled','checked-in','overdue','checked-out','cancelled','expired'].map((status) => `<option value="${status}" ${state.visitorStatusFilter === status ? 'selected' : ''}>${statusLabel(status)}</option>`).join('')}</select>` : ''}<input id="dateFilter" type="date" aria-label="Filter by visit date" value="${escapeHTML(state.visitorDateFilter)}"><select id="wardFilter" aria-label="Filter by ward"><option value="all">All wards</option>${wards.map((ward) => `<option value="${escapeHTML(ward)}" ${state.visitorWardFilter === ward ? 'selected' : ''}>${escapeHTML(ward)}</option>`).join('')}</select><select id="sortFilter" aria-label="Sort visitors"><option value="recent" ${state.visitorSort === 'recent' ? 'selected' : ''}>Most recent</option><option value="name" ${state.visitorSort === 'name' ? 'selected' : ''}>Name A–Z</option></select><button class="button button-small button-outline" data-action="clear-filters">Clear</button></div>
    </div><div class="table-summary"><span><strong>${visitors.length}</strong> ${visitors.length === 1 ? 'record' : 'records'} found</span>${isActive ? `<span class="live-indicator"><i></i> UPDATING LIVE</span>` : ''}</div>
    ${isActive && visitors.length ? `<div class="active-summary-strip"><span>◉</span><div><strong>${visitors.length} visitor${visitors.length === 1 ? '' : 's'} currently on premises</strong><small>Elapsed visit time is calculated from each check-in timestamp.</small></div></div>` : ''}
    ${renderVisitorTableForSection(visitors, isHistory)}
    </section>`;
}

function renderVisitorTableForSection(visitors, history) {
  if (!visitors.length) return emptyState(history ? '◷' : '◉', history ? 'No visit history found' : 'No visitors match these filters', history ? 'Completed and cancelled visits will be recorded here.' : 'Visitors will appear here when they are registered or checked in.');
  return `<div class="table-wrap"><table class="data-table"><thead><tr><th>VISITOR / PASS</th><th>PATIENT & ROOM</th><th>VISIT DATE</th><th>SCHEDULED</th><th>VISIT TIMING</th><th>STATUS</th><th>ACTIONS</th></tr></thead><tbody>${visitors.map((visitor) => {
    const duration = visitor.checkInAt ? formatDuration(new Date(visitor.checkOutAt || Date.now()) - new Date(visitor.checkInAt)) : '—';
    return `<tr><td><div class="person-cell"><span class="table-avatar">${escapeHTML(initials(visitor.visitorName))}</span><div><strong>${escapeHTML(visitor.visitorName)}</strong><small>${escapeHTML(visitor.id)}</small><small class="sub-cell">${escapeHTML(visitor.phone)}</small></div></div></td><td><strong>${escapeHTML(visitor.patientName)}</strong><small class="sub-cell">${escapeHTML(visitor.ward)} · Room ${escapeHTML(visitor.room)}</small></td><td>${formatDate(visitor.visitDate)}</td><td>${formatTime(visitor.arrivalTime)} – ${formatTime(visitor.departureTime)}</td><td><strong>${duration}</strong><small class="sub-cell">In: ${visitor.checkInAt ? formatDateTime(visitor.checkInAt) : 'Not checked in'}</small><small class="sub-cell">Out: ${visitor.checkOutAt ? formatDateTime(visitor.checkOutAt) : '—'}</small></td><td>${statusPill(visitor)}</td><td>${visitorActions(visitor)}</td></tr>`;
  }).join('')}</tbody></table></div>`;
}

function renderPatients() {
  const data = getData();
  const patients = [...data.patients].sort((a, b) => a.name.localeCompare(b.name));
  return `${pageHeading('HOSPITAL RECORDS', 'Patient <em>directory.</em>', 'Maintain the patient records used to associate and authorize visitor registrations.', `<button class="button button-gold" data-action="add-patient">＋ Add patient</button>`)}
    <section class="panel list-panel"><div class="list-toolbar"><div class="toolbar-search"><span>⌕</span><input id="patientSearch" type="search" placeholder="Search patient name, ID, ward or room…"></div><div class="toolbar-filters"><span class="table-summary-text">${patients.length} patient record${patients.length === 1 ? '' : 's'}</span></div></div>
      <div id="patientTableContent">${renderPatientTable(patients)}</div>
    </section>`;
}

function renderPatientTable(patients) {
  if (!patients.length) return emptyState('✚', 'No patient records yet', 'Add a patient before registering visitors.');
  return `<div class="table-wrap"><table class="data-table"><thead><tr><th>PATIENT</th><th>WARD / ROOM</th><th>BED</th><th>VISITING PERMISSION</th><th>VISITS</th><th>ACTIONS</th></tr></thead><tbody>${patients.map((patient) => {
    const visits = getData().visitors.filter((visitor) => visitor.patientId === patient.id).length;
    const permissionLabel = patient.permission === 'no-visitors' ? 'No Visitors' : patient.permission === 'restricted' ? 'Restricted' : 'Normal';
    return `<tr><td><div class="person-cell"><span class="table-avatar patient-avatar">✚</span><div><strong>${escapeHTML(patient.name)}</strong><small>${escapeHTML(patient.id)}</small></div></div></td><td><strong>${escapeHTML(patient.ward)}</strong><small class="sub-cell">Room ${escapeHTML(patient.room)}</small></td><td>${escapeHTML(patient.bed || '—')}</td><td><span class="permission-pill permission-${escapeHTML(patient.permission)}">${permissionLabel}</span></td><td>${visits}</td><td><div class="table-actions">${actionButton('view-patient', 'View', patient.id, 'ghost', '↗')}${actionButton('edit-patient', 'Edit', patient.id, 'ghost', '✎')}</div></td></tr>`;
  }).join('')}</tbody></table></div>`;
}

function renderSettings() {
  const data = getData();
  const hospital = data.hospital;
  const settings = hospital.settings;
  return `${pageHeading('HOSPITAL CONFIGURATION', 'Workspace <em>settings.</em>', 'Manage hospital details and the visiting rules applied during registration and check-in.')}
    <form id="settingsForm" class="settings-grid">
      <section class="panel settings-panel"><div class="panel-heading"><div><span class="eyebrow">PROFILE</span><h2>Hospital information</h2></div><span class="settings-symbol">✚</span></div>
        <label class="field">Hospital name<input name="name" type="text" value="${escapeHTML(hospital.name)}" maxlength="70" required></label>
        <label class="field">Hospital ID<input type="text" value="${escapeHTML(hospital.id)}" disabled><small>Hospital IDs cannot be changed after account creation.</small></label>
        <label class="field">Contact number<input name="contact" type="tel" value="${escapeHTML(hospital.contact || '')}" placeholder="Hospital contact number"></label>
      </section>
      <section class="panel settings-panel"><div class="panel-heading"><div><span class="eyebrow">VISITOR POLICY</span><h2>Visiting rules</h2></div><span class="settings-symbol">◷</span></div>
        <div class="form-grid two-col"><label class="field">Visiting starts<input name="visitingStart" type="time" value="${escapeHTML(settings.visitingStart)}" required></label><label class="field">Visiting ends<input name="visitingEnd" type="time" value="${escapeHTML(settings.visitingEnd)}" required></label><label class="field">Max simultaneous visitors<input name="maxVisitorsPerPatient" type="number" min="1" max="20" value="${Number(settings.maxVisitorsPerPatient)}" required></label><label class="field">Default visit duration (minutes)<input name="defaultVisitDuration" type="number" min="15" max="720" step="15" value="${Number(settings.defaultVisitDuration)}" required></label></div>
        <div class="settings-explainer"><span>ⓘ</span><p>These rules are checked when a visitor is registered and when a scheduled visit is checked in. Existing records are preserved if settings change.</p></div>
      </section>
      <div class="settings-actions"><button class="button button-outline" type="button" data-action="reset-demo">Reset demo data</button><span class="submit-spacer"></span><button class="button button-gold" type="submit">Save settings <span>↗</span></button></div>
    </form>
    <section class="security-note"><span>⚑</span><div><strong>Academic prototype notice</strong><p>Data and credentials are stored in this browser. This is not secure authentication or a production hospital record system. Use fictional demonstration data only.</p></div></section>`;
}

function renderPage() {
  if (!state.hospital) return;
  const pages = {
    dashboard: renderDashboard,
    register: renderRegister,
    visitors: () => renderVisitorList('visitors'),
    active: () => renderVisitorList('active'),
    history: () => renderVisitorList('history'),
    patients: renderPatients,
    settings: renderSettings
  };
  $('#pageContent').innerHTML = (pages[state.section] || renderDashboard)();
  $$('#sidebarNav [data-nav]').forEach((button) => button.classList.toggle('active', button.dataset.nav === state.section));
  if (state.section === 'register') updatePatientSummary();
}

function navigate(section) {
  if (!NAV_ITEMS.some((item) => item.id === section)) return;
  state.section = section;
  state.allVisitorQuery = section === 'visitors' ? state.allVisitorQuery : '';
  state.visitorStatusFilter = 'all';
  state.visitorDateFilter = '';
  state.visitorWardFilter = 'all';
  $('#sidebar').classList.remove('sidebar-open');
  $('#globalSearch').value = '';
  $('#globalSearchResults').classList.add('hidden');
  renderNavigation();
  renderPage();
  $('#pageContent').focus({ preventScroll: true });
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

function updatePatientSummary() {
  const select = $('#patientSelect');
  const summary = $('#patientSummary');
  if (!select || !summary) return;
  const patient = getData().patients.find((item) => item.id === select.value);
  if (!patient) {
    summary.className = 'patient-summary empty-summary';
    summary.innerHTML = '<span>✚</span><div><strong>Patient details</strong><small>Select a patient to view ward and room information.</small></div>';
    $('#restrictedBox')?.classList.add('hidden');
    return;
  }
  summary.className = 'patient-summary';
  const permission = patient.permission === 'no-visitors' ? 'No Visitors' : patient.permission === 'restricted' ? 'Restricted' : 'Normal';
  summary.innerHTML = `<span>✚</span><div><strong>${escapeHTML(patient.name)} <small>${escapeHTML(patient.id)}</small></strong><small>${escapeHTML(patient.ward)} · Room ${escapeHTML(patient.room)} · Bed ${escapeHTML(patient.bed || '—')}</small><small class="patient-permission permission-text-${escapeHTML(patient.permission)}">${permission} visiting permission</small></div>`;
  const restrictedBox = $('#restrictedBox');
  if (restrictedBox) restrictedBox.classList.toggle('hidden', patient.permission !== 'restricted');
}

function openModal(content, size = '') {
  $('#modalHost').innerHTML = `<div class="modal-backdrop" data-action="backdrop-close"><section class="modal-card ${size}" role="dialog" aria-modal="true">${content}</section></div>`;
  const firstInput = $('input, select, button', $('#modalHost'));
  firstInput?.focus({ preventScroll: true });
}

function closeModal() { $('#modalHost').innerHTML = ''; }

function patientModal(patient = null) {
  const editing = Boolean(patient);
  openModal(`<div class="modal-header"><div><span class="eyebrow">PATIENT DIRECTORY</span><h2>${editing ? 'Edit patient' : 'Add a patient'}</h2><p>Patient details remain within this hospital workspace.</p></div><button class="modal-close" data-action="close-modal" aria-label="Close">×</button></div>
    <form id="patientForm" class="modal-form" data-existing-id="${editing ? escapeHTML(patient.id) : ''}">
      <div class="form-grid two-col"><label class="field">Patient ID <span class="optional-label">OPTIONAL</span><input name="id" value="${escapeHTML(patient?.id || '')}" ${editing ? 'disabled' : ''} placeholder="Auto-generated if blank"></label><label class="field">Patient name <b>*</b><input name="name" value="${escapeHTML(patient?.name || '')}" required></label><label class="field">Age<input name="age" type="number" min="0" max="120" value="${escapeHTML(patient?.age ?? '')}"></label><label class="field">Gender<select name="gender"><option value="">Not specified</option>${['Female','Male','Other'].map((value) => `<option ${patient?.gender === value ? 'selected' : ''}>${value}</option>`).join('')}</select></label><label class="field">Department / ward <b>*</b><input name="ward" value="${escapeHTML(patient?.ward || '')}" required placeholder="e.g. Cardiology"></label><label class="field">Room number <b>*</b><input name="room" value="${escapeHTML(patient?.room || '')}" required></label><label class="field">Bed number<input name="bed" value="${escapeHTML(patient?.bed || '')}"></label><label class="field">Visiting permission<select name="permission"><option value="normal" ${patient?.permission === 'normal' || !patient ? 'selected' : ''}>Normal</option><option value="restricted" ${patient?.permission === 'restricted' ? 'selected' : ''}>Restricted</option><option value="no-visitors" ${patient?.permission === 'no-visitors' ? 'selected' : ''}>No Visitors</option></select></label></div>
      <label class="field">Notes <span class="optional-label">OPTIONAL</span><textarea name="notes" rows="2" placeholder="Internal note">${escapeHTML(patient?.notes || '')}</textarea></label>
      <div class="modal-actions"><button type="button" class="button button-outline" data-action="close-modal">Cancel</button><button type="submit" class="button button-gold">${editing ? 'Save changes' : 'Add patient'} <span>↗</span></button></div>
    </form>`, 'modal-wide');
}

function viewPatientModal(patientId) {
  const patient = getData().patients.find((item) => item.id === patientId);
  if (!patient) return showToast('Patient record not found.', 'error');
  const visits = getData().visitors.filter((visitor) => visitor.patientId === patient.id);
  const permission = patient.permission === 'no-visitors' ? 'No Visitors' : patient.permission === 'restricted' ? 'Restricted' : 'Normal';
  openModal(`<div class="modal-header"><div><span class="eyebrow">PATIENT PROFILE</span><h2>${escapeHTML(patient.name)}</h2><p>${escapeHTML(patient.id)} · ${escapeHTML(patient.ward)} · Room ${escapeHTML(patient.room)}</p></div><button class="modal-close" data-action="close-modal">×</button></div>
    <div class="detail-grid"><div><span>AGE / GENDER</span><strong>${escapeHTML(patient.age || '—')} / ${escapeHTML(patient.gender || '—')}</strong></div><div><span>BED</span><strong>${escapeHTML(patient.bed || '—')}</strong></div><div><span>VISITING PERMISSION</span><strong>${permission}</strong></div><div><span>VISITOR RECORDS</span><strong>${visits.length}</strong></div></div>
    ${patient.notes ? `<div class="detail-note"><strong>Notes</strong><p>${escapeHTML(patient.notes)}</p></div>` : ''}
    <div class="modal-actions"><button class="button button-outline" data-action="close-modal">Close</button><button class="button button-gold" data-action="edit-patient" data-id="${escapeHTML(patient.id)}">Edit patient</button></div>`);
}

function phoneMasked(phone = '') { return phone.length >= 4 ? `XXXXXX${phone.slice(-4)}` : '—'; }

function passMarkup(visitor, print = false) {
  const data = getData();
  const status = statusForVisitor(visitor);
  return `<article class="visitor-pass ${print ? 'print-pass-card' : ''}">
    <div class="pass-top"><div class="pass-brand"><span class="pass-mark">✚</span><div><strong>${escapeHTML(data.hospital.name)}</strong><small>VISITOR MANAGEMENT</small></div></div><span class="pass-label">VISITOR PASS</span></div>
    <div class="pass-gold-rule"></div><div class="pass-id-line"><span>PASS IDENTIFICATION</span><strong>${escapeHTML(visitor.id)}</strong></div>
    <div class="pass-visitor-name"><span>AUTHORIZED VISITOR</span><h2>${escapeHTML(visitor.visitorName)}</h2><p>${escapeHTML(visitor.relationship)} · ${escapeHTML(visitor.purpose)}</p></div>
    <div class="pass-details"><div><span>CONTACT</span><strong>${phoneMasked(visitor.phone)}</strong></div><div><span>ASSOCIATED PATIENT</span><strong>${escapeHTML(visitor.patientName)}</strong></div><div><span>PATIENT ID</span><strong>${escapeHTML(visitor.patientId)}</strong></div><div><span>WARD / ROOM</span><strong>${escapeHTML(visitor.ward)} / ${escapeHTML(visitor.room)}</strong></div><div><span>VISIT DATE</span><strong>${formatDate(visitor.visitDate)}</strong></div><div><span>PERMITTED TIME</span><strong>${formatTime(visitor.arrivalTime)} – ${formatTime(visitor.departureTime)}</strong></div></div>
    <div class="pass-bottom"><div><span>VISIT STATUS</span>${statusPill(visitor)}</div><div class="pass-stamp">${status === 'checked-out' ? 'VISIT COMPLETED' : 'DISPLAY AT ENTRY'}</div></div>
    <p class="pass-footnote">This pass is valid only for the date and time shown. Please return it at the exit desk.</p>
  </article>`;
}

function viewVisitorModal(visitorId) {
  const visitor = getVisitor(state.hospital.id, visitorId);
  if (!visitor) return showToast('Visitor record not found.', 'error');
  openModal(`<div class="modal-header"><div><span class="eyebrow">VISITOR RECORD</span><h2>Visit details</h2><p>${escapeHTML(visitor.id)}</p></div><button class="modal-close" data-action="close-modal">×</button></div>
    ${passMarkup(visitor)}
    <div class="modal-actions"><button class="button button-outline" data-action="close-modal">Close</button><button class="button button-outline" data-action="print-pass" data-id="${escapeHTML(visitor.id)}">Print pass</button>${statusForVisitor(visitor) === 'checked-in' || statusForVisitor(visitor) === 'overdue' ? `<button class="button button-gold" data-action="checkout-visitor" data-id="${escapeHTML(visitor.id)}">Check out</button>` : ''}</div>`, 'modal-wide');
}

function printPass(visitorId) {
  const visitor = getVisitor(state.hospital.id, visitorId);
  if (!visitor) return showToast('Visitor pass could not be found.', 'error');
  $('#printArea').innerHTML = passMarkup(visitor, true);
  document.body.classList.add('printing-pass');
  window.setTimeout(() => window.print(), 80);
  window.addEventListener('afterprint', () => {
    document.body.classList.remove('printing-pass');
    $('#printArea').innerHTML = '';
  }, { once: true });
}

function showActivityModal() {
  const activity = getData().activity || [];
  openModal(`<div class="modal-header"><div><span class="eyebrow">AUDIT TRAIL</span><h2>Recent activity</h2><p>Latest actions in ${escapeHTML(getData().hospital.name)}.</p></div><button class="modal-close" data-action="close-modal">×</button></div>
    ${activity.length ? `<div class="activity-list modal-activity-list">${activity.slice(0, 30).map((item) => `<div class="activity-item"><span class="activity-dot activity-${escapeHTML(item.type)}"></span><div><strong>${escapeHTML(item.message)}</strong><small>${formatDateTime(item.at)}</small></div></div>`).join('')}</div>` : emptyState('◷', 'No activity recorded', 'New actions will appear here.')}
    <div class="modal-actions"><button class="button button-outline" data-action="close-modal">Close</button></div>`, 'modal-wide');
}

function showProfileModal() {
  const data = getData();
  openModal(`<div class="modal-header"><div><span class="eyebrow">CURRENT WORKSPACE</span><h2>${escapeHTML(data.hospital.name)}</h2><p>Hospital administrator</p></div><button class="modal-close" data-action="close-modal">×</button></div><div class="detail-grid"><div><span>HOSPITAL ID</span><strong>${escapeHTML(data.hospital.id)}</strong></div><div><span>CONTACT</span><strong>${escapeHTML(data.hospital.contact || 'Not added')}</strong></div><div><span>PATIENT RECORDS</span><strong>${data.patients.length}</strong></div><div><span>VISITOR RECORDS</span><strong>${data.visitors.length}</strong></div></div><div class="modal-actions"><button class="button button-outline" data-action="close-modal">Close</button><button class="button button-gold" data-nav="settings">Workspace settings</button></div>`);
}

function showGlobalResults(query) {
  const box = $('#globalSearchResults');
  if (!query.trim()) { box.classList.add('hidden'); return; }
  const lower = query.trim().toLowerCase();
  const matches = getData().visitors.filter((visitor) => [visitor.visitorName, visitor.patientName, visitor.phone, visitor.id, visitor.patientId].some((value) => String(value || '').toLowerCase().includes(lower))).slice(0, 6);
  box.innerHTML = matches.length ? `<span class="search-results-label">MATCHING VISITORS</span>${matches.map((visitor) => `<button class="search-result" data-action="view-visitor" data-id="${escapeHTML(visitor.id)}"><span class="result-avatar">${escapeHTML(initials(visitor.visitorName))}</span><span><strong>${escapeHTML(visitor.visitorName)}</strong><small>${escapeHTML(visitor.patientName)} · ${escapeHTML(visitor.id)}</small></span>${statusPill(visitor)}</button>`).join('')}<button class="search-all" data-action="global-search-all" data-query="${escapeHTML(query)}">View all matching records ↗</button>` : `<div class="search-no-results">No visitor records match “${escapeHTML(query)}”.</div>`;
  box.classList.remove('hidden');
}

function updateClock() {
  const now = new Date();
  const dateEl = $('#currentDate');
  const timeEl = $('#currentTime');
  if (dateEl) dateEl.textContent = new Intl.DateTimeFormat('en-IN', { weekday: 'short', day: '2-digit', month: 'short' }).format(now);
  if (timeEl) timeEl.textContent = new Intl.DateTimeFormat('en-IN', { hour: '2-digit', minute: '2-digit', second: '2-digit' }).format(now);
}

function refreshCurrentPage() {
  renderNavigation();
  renderPage();
}

function handleAuthSubmit(event) {
  event.preventDefault();
  const form = event.target;
  const formData = new FormData(form);
  const result = login(String(formData.get('hospitalId') || ''), String(formData.get('password') || ''));
  if (!result.success) { setAuthMode('login', result.message); return; }
  rememberHospitalId(formData.get('remember') ? String(formData.get('hospitalId')).trim().toUpperCase() : '');
  state.section = 'dashboard';
  showApplication();
  showToast(`Welcome to ${result.hospital.name}.`);
}

function handleHospitalRegister(event) {
  event.preventDefault();
  const form = event.target;
  const formData = new FormData(form);
  const password = String(formData.get('password') || '');
  const confirmPassword = String(formData.get('confirmPassword') || '');
  if (password.length < 8) return setAuthMode('register', 'Password must contain at least 8 characters.');
  if (password !== confirmPassword) return setAuthMode('register', 'The passwords do not match.');
  const result = registerHospital({ name: String(formData.get('name') || ''), id: String(formData.get('id') || ''), password, contact: String(formData.get('contact') || '') });
  if (!result.success) return setAuthMode('register', result.message);
  setAuthMode('login', `Hospital account created. Sign in using ${result.hospital.id}.`);
  $('#loginHospitalId').value = result.hospital.id;
  showToast('Hospital account created successfully.');
}

function handleVisitorSubmit(event) {
  event.preventDefault();
  const form = event.target;
  const formData = new FormData(form);
  const submitter = event.submitter;
  const checkInImmediately = submitter?.value === 'checkin';
  const input = Object.fromEntries(formData.entries());
  input.restrictedConfirmed = formData.get('restrictedConfirmed') === 'on';
  const result = registerVisitor(state.hospital.id, input, checkInImmediately);
  if (!result.success) return showToast(result.message, 'error');
  showToast(checkInImmediately ? 'Visitor registered and checked in.' : 'Visitor registered. Pass generated.');
  renderNavigation();
  if (result.visitor) viewVisitorModal(result.visitor.id);
}

function handlePatientSubmit(event) {
  event.preventDefault();
  const form = event.target;
  const data = Object.fromEntries(new FormData(form).entries());
  const existingId = form.dataset.existingId || '';
  if (data.age === '') data.age = '';
  else data.age = Number(data.age);
  const result = savePatient(state.hospital.id, data, existingId);
  if (!result.success) return showToast(result.message, 'error');
  closeModal();
  showToast(existingId ? 'Patient details updated.' : 'Patient added to directory.');
  refreshCurrentPage();
}

function handleSettingsSubmit(event) {
  event.preventDefault();
  const formData = new FormData(event.target);
  const name = String(formData.get('name') || '').trim();
  const visitingStart = String(formData.get('visitingStart') || '');
  const visitingEnd = String(formData.get('visitingEnd') || '');
  const maxVisitorsPerPatient = Number(formData.get('maxVisitorsPerPatient'));
  const defaultVisitDuration = Number(formData.get('defaultVisitDuration'));
  if (!name) return showToast('Hospital name is required.', 'error');
  if (visitingStart >= visitingEnd) return showToast('Visiting end time must be later than start time.', 'error');
  if (maxVisitorsPerPatient < 1 || maxVisitorsPerPatient > 20 || defaultVisitDuration < 15 || defaultVisitDuration > 720) return showToast('Enter valid visiting limits.', 'error');
  const data = getData();
  data.hospital.name = name;
  data.hospital.contact = String(formData.get('contact') || '').trim();
  data.hospital.settings = { visitingStart, visitingEnd, maxVisitorsPerPatient, defaultVisitDuration };
  saveHospitalData(state.hospital.id, data);
  const accounts = getAccounts();
  const account = accounts.find((item) => item.id === state.hospital.id);
  if (account) { account.name = name; account.contact = data.hospital.contact; saveAccounts(accounts); }
  state.hospital = account || state.hospital;
  $('#sidebarHospitalName').textContent = name;
  $('#topbarHospitalName').textContent = name;
  $('#profileName').textContent = name;
  $('#profileInitials').textContent = initials(name);
  showToast('Hospital settings saved.');
  renderPage();
}

function handleClick(event) {
  const nav = event.target.closest('[data-nav]');
  if (nav) {
    closeModal();
    navigate(nav.dataset.nav);
    return;
  }
  const button = event.target.closest('[data-action]');
  if (!button) {
    if (!event.target.closest('.global-search-wrap')) $('#globalSearchResults')?.classList.add('hidden');
    return;
  }
  const action = button.dataset.action;
  const id = button.dataset.id;
  if (action === 'auth-register') return setAuthMode('register');
  if (action === 'auth-login') return setAuthMode('login');
  if (action === 'toggle-password') {
    const input = button.parentElement.querySelector('input');
    input.type = input.type === 'password' ? 'text' : 'password';
    button.textContent = input.type === 'password' ? 'Show' : 'Hide';
    return;
  }
  if (action === 'fill-demo') {
    const accounts = getAccounts();
    const account = accounts.find((item) => item.id === button.dataset.id);
    if (account) {
      $('#loginHospitalId').value = account.id;
      $('#loginForm [name="password"]').value = 'Hospital@123';
      $('#loginForm [name="remember"]').checked = false;
    }
    return;
  }
  if (action === 'logout') {
    if (!confirmAction('Log out of this hospital workspace?')) return;
    logout(); state.hospital = null; state.section = 'dashboard'; setAuthMode('login'); showToast('You have been logged out.'); return;
  }
  if (action === 'toggle-sidebar') return $('#sidebar').classList.toggle('sidebar-open');
  if (action === 'notifications') return showActivityModal();
  if (action === 'profile') return showProfileModal();
  if (action === 'close-modal') return closeModal();
  if (action === 'backdrop-close' && event.target === button) return closeModal();
  if (action === 'add-patient') return patientModal();
  if (action === 'edit-patient') {
    const patient = getData().patients.find((item) => item.id === id);
    if (patient) patientModal(patient);
    return;
  }
  if (action === 'view-patient') return viewPatientModal(id);
  if (action === 'view-visitor') { $('#globalSearchResults')?.classList.add('hidden'); return viewVisitorModal(id); }
  if (action === 'print-pass') { closeModal(); return printPass(id); }
  if (action === 'checkin-visitor') {
    const result = checkInVisitor(state.hospital.id, id);
    showToast(result.message, result.success ? 'success' : 'error');
    if (result.success) closeModal();
    refreshCurrentPage(); return;
  }
  if (action === 'checkout-visitor') {
    if (!confirmAction('Record the visitor’s exit now?')) return;
    const result = checkOutVisitor(state.hospital.id, id);
    showToast(result.message, result.success ? 'success' : 'error');
    closeModal(); refreshCurrentPage(); return;
  }
  if (action === 'cancel-visitor') {
    if (!confirmAction('Cancel this scheduled visit?')) return;
    const result = cancelVisitor(state.hospital.id, id);
    showToast(result.message, result.success ? 'success' : 'error');
    refreshCurrentPage(); return;
  }
  if (action === 'clear-visitor-form') { $('#visitorForm')?.reset(); updatePatientSummary(); return; }
  if (action === 'clear-filters') {
    state.allVisitorQuery = ''; state.visitorStatusFilter = 'all'; state.visitorDateFilter = ''; state.visitorWardFilter = 'all'; state.visitorSort = 'recent'; renderPage(); return;
  }
  if (action === 'global-search-all') {
    state.allVisitorQuery = button.dataset.query || '';
    state.section = 'visitors';
    renderNavigation(); renderPage();
    $('#globalSearchResults').classList.add('hidden');
    $('#globalSearch').value = '';
    return;
  }
  if (action === 'reset-demo') {
    if (!confirmAction('Reset this hospital’s local demonstration records? This will replace its patients, visitor history, and settings with the original sample data.')) return;
    const account = getAccounts().find((item) => item.id === state.hospital.id);
    // Re-run the page's demo reset by restoring a fresh isolated sample dataset.
    const patients = [
      { id: 'PT-1001', name: 'Aarav Mehta', age: 54, gender: 'Male', ward: 'Cardiology', room: '204', bed: 'A', permission: 'normal', notes: '' },
      { id: 'PT-1002', name: 'Ananya Kapoor', age: 32, gender: 'Female', ward: 'Orthopaedics', room: '118', bed: 'B', permission: 'restricted', notes: '' },
      { id: 'PT-1003', name: 'Rohan Verma', age: 67, gender: 'Male', ward: 'General Medicine', room: '312', bed: 'A', permission: 'normal', notes: '' },
      { id: 'PT-1004', name: 'Meera Nair', age: 45, gender: 'Female', ward: 'Neurology', room: '406', bed: 'C', permission: 'no-visitors', notes: 'Clinical rest advised.' }
    ];
    const now = new Date(); const start = new Date(now.getTime() - 30 * 60000); const end = new Date(now.getTime() + 90 * 60000);
    const pad = (n) => String(n).padStart(2, '0');
    const time = (date) => `${pad(date.getHours())}:${pad(date.getMinutes())}`;
    const fresh = { hospital: { id: state.hospital.id, name: account?.name || state.hospital.name, contact: account?.contact || '', settings: { visitingStart: '08:00', visitingEnd: '20:00', maxVisitorsPerPatient: 2, defaultVisitDuration: 120 } }, patients, visitors: [{ id: makeId('PASS'), visitorName: 'Kabir Mehta', phone: '9876543210', gender: 'Male', idType: 'Not provided', idNumber: '', relationship: 'Son', purpose: 'Patient visit', patientId: patients[0].id, patientName: patients[0].name, ward: patients[0].ward, room: patients[0].room, visitDate: localDate(), arrivalTime: time(start), departureTime: time(end), visitorCount: 1, authorizationNote: '', status: 'checked-in', checkInAt: start.toISOString(), checkOutAt: null, createdAt: start.toISOString() }], activity: [], initialized: true };
    saveHospitalData(state.hospital.id, fresh);
    showToast('Demo records restored.'); refreshCurrentPage(); return;
  }
}

function handleInput(event) {
  if (event.target.id === 'globalSearch') showGlobalResults(event.target.value);
  if (event.target.id === 'sectionSearch') {
    state.allVisitorQuery = event.target.value;
    const content = $('#pageContent');
    const caret = event.target.selectionStart;
    renderPage();
    const input = $('#sectionSearch');
    input?.focus(); input?.setSelectionRange(caret, caret);
  }
  if (event.target.id === 'patientSearch') {
    const query = event.target.value.toLowerCase();
    const matches = getData().patients.filter((patient) => [patient.name, patient.id, patient.ward, patient.room].some((value) => String(value).toLowerCase().includes(query)));
    $('#patientTableContent').innerHTML = renderPatientTable(matches);
  }
}

function handleChange(event) {
  if (event.target.id === 'patientSelect') updatePatientSummary();
  if (event.target.id === 'statusFilter') { state.visitorStatusFilter = event.target.value; renderPage(); }
  if (event.target.id === 'dateFilter') { state.visitorDateFilter = event.target.value; renderPage(); }
  if (event.target.id === 'wardFilter') { state.visitorWardFilter = event.target.value; renderPage(); }
  if (event.target.id === 'sortFilter') { state.visitorSort = event.target.value; renderPage(); }
}

function handleSubmit(event) {
  if (event.target.id === 'loginForm') return handleAuthSubmit(event);
  if (event.target.id === 'hospitalRegisterForm') return handleHospitalRegister(event);
  if (event.target.id === 'visitorForm') return handleVisitorSubmit(event);
  if (event.target.id === 'patientForm') return handlePatientSubmit(event);
  if (event.target.id === 'settingsForm') return handleSettingsSubmit(event);
}

function startApp() {
  initializeStorage();
  document.addEventListener('click', handleClick);
  document.addEventListener('input', handleInput);
  document.addEventListener('change', handleChange);
  document.addEventListener('submit', handleSubmit);
  $('#globalSearch').addEventListener('keydown', (event) => {
    if (event.key === 'Enter' && event.target.value.trim()) {
      state.allVisitorQuery = event.target.value.trim();
      state.section = 'visitors';
      renderNavigation(); renderPage();
      $('#globalSearchResults').classList.add('hidden');
      event.target.value = '';
    }
    if (event.key === 'Escape') $('#globalSearchResults').classList.add('hidden');
  });
  window.addEventListener('storage', () => {
    if (state.hospital) refreshCurrentPage();
  });
  window.setInterval(() => {
    updateClock();
    if (state.hospital && state.section === 'active') renderPage();
  }, 1000);
  if (getCurrentHospitalId()) showApplication();
  else setAuthMode('login');
}

startApp();

})(window.HVMS = window.HVMS || {});
