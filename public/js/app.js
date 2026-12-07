// ===== Online Assignment Submission Portal — SPA Frontend =====

// State
let currentUser = null;
let currentView = 'home';
let teacherNavState = {};

// ===== INITIALIZATION =====
document.addEventListener('DOMContentLoaded', () => {
  createParticles();
  checkSession();
});

function createParticles() {
  const container = document.getElementById('particles');
  if (!container) return;
  for (let i = 0; i < 30; i++) {
    const p = document.createElement('div');
    p.className = 'particle';
    p.style.left = Math.random() * 100 + '%';
    p.style.animationDelay = Math.random() * 6 + 's';
    p.style.animationDuration = (4 + Math.random() * 4) + 's';
    container.appendChild(p);
  }
}

async function checkSession() {
  try {
    const res = await api('/api/auth/me');
    if (res.user) { currentUser = res.user; showDashboard(); }
  } catch { /* not logged in */ }
}

// ===== API HELPER =====
async function api(url, options = {}) {
  const res = await fetch(url, {
    headers: { 'Content-Type': 'application/json', ...options.headers },
    ...options
  });
  const data = await res.json();
  if (!res.ok) throw data;
  return data;
}

// ===== AUTH =====
function selectRole(role) {
  document.getElementById('role-selector').classList.toggle('hidden', !!role);
  document.getElementById('form-student').classList.toggle('hidden', role !== 'student');
  document.getElementById('form-teacher').classList.toggle('hidden', role !== 'teacher');
  document.getElementById('form-admin').classList.toggle('hidden', role !== 'admin');
  // Reset teacher steps
  document.getElementById('teacher-step1').classList.remove('hidden');
  document.getElementById('teacher-step2').classList.add('hidden');
}

async function loginStudent(e) {
  e.preventDefault();
  const btn = document.getElementById('student-login-btn');
  btn.disabled = true; btn.textContent = 'Signing in...';
  try {
    const data = await api('/api/auth/student/login', {
      method: 'POST',
      body: JSON.stringify({
        student_id: document.getElementById('student-id').value,
        password: document.getElementById('student-pass').value
      })
    });
    currentUser = data.user;
    showDashboard();
    toast('Welcome back, ' + currentUser.name + '!', 'success');
  } catch (err) {
    toast(err.error || 'Login failed', 'error');
  }
  btn.disabled = false; btn.textContent = 'Sign In';
}

let teacherOtpDemo = '';
async function handleTeacherAuth(e) {
  e.preventDefault();
  const step1 = document.getElementById('teacher-step1');
  const step2 = document.getElementById('teacher-step2');

  if (!step1.classList.contains('hidden')) {
    // Request OTP
    try {
      const data = await api('/api/auth/teacher/request-otp', {
        method: 'POST',
        body: JSON.stringify({ teacher_id: document.getElementById('teacher-id').value })
      });
      step1.classList.add('hidden');
      step2.classList.remove('hidden');
      teacherOtpDemo = data.otp_demo;
      document.getElementById('otp-msg').innerHTML = data.message + '<br><small style="color:var(--amber)">Demo OTP: <strong>' + data.otp_demo + '</strong></small>';
      toast('OTP sent successfully', 'success');
    } catch (err) {
      toast(err.error || 'Failed to send OTP', 'error');
    }
  } else {
    // Verify OTP
    try {
      const data = await api('/api/auth/teacher/verify-otp', {
        method: 'POST',
        body: JSON.stringify({
          teacher_id: document.getElementById('teacher-id').value,
          otp: document.getElementById('teacher-otp').value
        })
      });
      currentUser = data.user;
      showDashboard();
      toast('Welcome, ' + currentUser.name + '!', 'success');
    } catch (err) {
      toast(err.error || 'OTP verification failed', 'error');
    }
  }
}

async function loginAdmin(e) {
  e.preventDefault();
  try {
    const data = await api('/api/auth/admin/login', {
      method: 'POST',
      body: JSON.stringify({
        username: document.getElementById('admin-user').value,
        password: document.getElementById('admin-pass').value
      })
    });
    currentUser = data.user;
    showDashboard();
    toast('Admin access granted', 'success');
  } catch (err) {
    toast(err.error || 'Login failed', 'error');
  }
}

async function logout() {
  await api('/api/auth/logout', { method: 'POST' });
  currentUser = null;
  document.getElementById('login-screen').classList.remove('hidden');
  document.getElementById('dashboard').classList.add('hidden');
  document.getElementById('topbar').classList.add('hidden');
  document.getElementById('sidebar').classList.remove('open');
  document.getElementById('sidebar-overlay').classList.remove('show');
  selectRole(null);
  toast('Logged out successfully', 'info');
}

// ===== DASHBOARD =====
function showDashboard() {
  document.getElementById('login-screen').classList.add('hidden');
  document.getElementById('dashboard').classList.remove('hidden');
  document.getElementById('topbar').classList.remove('hidden');

  // Set topbar user info
  const initials = currentUser.name.split(' ').map(w => w[0]).join('').substring(0, 2);
  document.getElementById('topbar-user').innerHTML = `
    <span>${currentUser.name}</span>
    <div class="user-avatar">${initials}</div>
  `;

  // Build sidebar navigation
  buildSidebar();
  navigateTo('home');
}

function buildSidebar() {
  const nav = document.getElementById('sidebar-nav');
  let items = [
    { icon: '🏠', label: 'Home', view: 'home' },
    { icon: 'ℹ️', label: 'About', view: 'about' }
  ];

  nav.innerHTML = items.map(i => `
    <button class="nav-item ${currentView === i.view ? 'active' : ''}" onclick="navigateTo('${i.view}')">
      <span class="nav-icon">${i.icon}</span> ${i.label}
    </button>
  `).join('');
}

function toggleSidebar() {
  document.getElementById('sidebar').classList.toggle('open');
  document.getElementById('sidebar-overlay').classList.toggle('show');
}

function navigateTo(view) {
  currentView = view;
  buildSidebar();
  toggleSidebar(); // Close sidebar

  const pageNames = { home: 'Dashboard', about: 'About' };
  document.getElementById('topbar-title').textContent = pageNames[view] || 'Dashboard';

  if (view === 'about') renderAbout();
  else if (view === 'home') {
    if (currentUser.role === 'student') renderStudentDashboard();
    else if (currentUser.role === 'teacher') renderTeacherDashboard();
    else if (currentUser.role === 'admin') renderAdminDashboard();
  }
}

// ===== ABOUT PAGE =====
async function renderAbout() {
  const dash = document.getElementById('dashboard');
  dash.innerHTML = '<div class="loading-overlay"><div class="spinner"></div> Loading...</div>';
  try {
    const data = await api('/api/system/about');
    dash.innerHTML = `
      <div class="about-hero">
        <h1>ABOUT</h1>
        <p class="subtitle">${data.portalName}</p>
      </div>
      <div class="about-users-box">
        <div class="about-users-count">${data.totalUsers}</div>
        <div class="about-users-label">Total Registered Users</div>
      </div>
      <div class="about-section">
        <h2>📘 System Description</h2>
        <p style="color: var(--text-secondary); margin-bottom: 20px;">
          The Online Assignment Submission Portal is a secure web-based academic management system that enables 
          digital submission, validation, monitoring, and administrative control of student assignments. 
          The system supports role-based access for students, teachers, and administrators, ensuring structured 
          academic workflow and secure data handling.
        </p>
        <div class="about-features">
          <div class="about-feature">
            <h3>📄 Digital Submission</h3>
            <p>Students submit assignments in PDF format with automated validation checks including duplicate detection and roll number verification.</p>
          </div>
          <div class="about-feature">
            <h3>🔐 Secure Authentication</h3>
            <p>Role-based access with OTP-based teacher login, secure admin credentials, and student identity verification.</p>
          </div>
          <div class="about-feature">
            <h3>🔍 Assignment Validation</h3>
            <p>Automated checks for duplicate content, handwriting similarity, and roll number presence on every page of uploaded documents.</p>
          </div>
          <div class="about-feature">
            <h3>👩‍🏫 Academic Monitoring</h3>
            <p>Teachers navigate Branch → Year → Section hierarchy to monitor submissions and evaluate student work.</p>
          </div>
          <div class="about-feature">
            <h3>⚙️ Administrative Control</h3>
            <p>Centralized management of student records, subjects, semester structures, branch configuration, and academic promotion.</p>
          </div>
          <div class="about-feature">
            <h3>📊 Analytics</h3>
            <p>System-wide analytics including total users, submissions, active branches, and detailed branch-level statistics.</p>
          </div>
        </div>
      </div>
      <div style="text-align:center; margin-top:24px; color:var(--text-muted); font-size:0.8rem">
        ${data.institution} &bull; Version ${data.version}
      </div>
    `;
  } catch (err) {
    dash.innerHTML = '<div class="empty-state"><div class="empty-state-icon">⚠️</div><div>Failed to load information</div></div>';
  }
}

// ===== STUDENT DASHBOARD =====
async function renderStudentDashboard() {
  const dash = document.getElementById('dashboard');
  dash.innerHTML = '<div class="loading-overlay"><div class="spinner"></div> Loading dashboard...</div>';

  try {
    const [profile, subjects, assignments] = await Promise.all([
      api('/api/student/profile'),
      api('/api/student/subjects'),
      api('/api/student/assignments')
    ]);

    const initials = profile.name.split(' ').map(w => w[0]).join('').substring(0, 2);
    dash.innerHTML = `
      <!-- Profile Card -->
      <div class="profile-card">
        <div class="profile-header">
          <div class="profile-avatar">${initials}</div>
          <div class="profile-info">
            <h2>${profile.name}</h2>
            <p>${profile.branch_name} — Semester ${profile.semester}</p>
          </div>
        </div>
        <div class="profile-details">
          <div class="profile-detail"><div class="profile-detail-label">Student ID</div><div class="profile-detail-value">${profile.student_id}</div></div>
          <div class="profile-detail"><div class="profile-detail-label">Roll Number</div><div class="profile-detail-value">${profile.roll_number}</div></div>
          <div class="profile-detail"><div class="profile-detail-label">Branch</div><div class="profile-detail-value">${profile.branch_code}</div></div>
          <div class="profile-detail"><div class="profile-detail-label">Semester</div><div class="profile-detail-value">${profile.semester}</div></div>
          <div class="profile-detail"><div class="profile-detail-label">Year</div><div class="profile-detail-value">${profile.year}</div></div>
          <div class="profile-detail"><div class="profile-detail-label">Section</div><div class="profile-detail-value">${profile.section}</div></div>
        </div>
      </div>

      <!-- Stats -->
      <div class="stats-grid">
        <div class="stat-card accent">
          <div class="stat-icon">📚</div>
          <div class="stat-value">${subjects.length}</div>
          <div class="stat-label">Semester Subjects</div>
        </div>
        <div class="stat-card green">
          <div class="stat-icon">✅</div>
          <div class="stat-value">${assignments.length}</div>
          <div class="stat-label">Submitted</div>
        </div>
        <div class="stat-card amber">
          <div class="stat-icon">⏳</div>
          <div class="stat-value">${subjects.length - assignments.length}</div>
          <div class="stat-label">Pending</div>
        </div>
      </div>

      <!-- Submit Assignment -->
      <div class="card mb-24">
        <div class="card-header">
          <div class="card-title"><span class="card-icon">📤</span> Submit Assignment</div>
        </div>
        <form id="submit-form" onsubmit="submitAssignment(event)">
          <div class="form-grid">
            <div class="form-group">
              <label>Select Subject</label>
              <select id="sub-select" required>
                <option value="">Choose a subject...</option>
                ${subjects.map(s => {
      const submitted = assignments.find(a => a.subject_id === s.id);
      return `<option value="${s.id}" ${submitted ? 'disabled' : ''}>${s.code} — ${s.name} ${submitted ? '(Submitted ✓)' : ''}</option>`;
    }).join('')}
              </select>
            </div>
          </div>
          <div class="file-upload" id="file-upload-area">
            <div class="file-upload-icon">📄</div>
            <div class="file-upload-text">Click or drag to upload PDF file</div>
            <div class="file-upload-name" id="file-name"></div>
            <input type="file" id="assignment-file" accept="application/pdf" onchange="showFileName(this)">
          </div>
          <div style="margin-top: 16px;">
            <button type="submit" class="btn btn-primary" id="submit-btn">
              <span class="btn-icon">📤</span> Submit Assignment
            </button>
          </div>
        </form>
      </div>

      <!-- Submission History -->
      <div class="card">
        <div class="card-header">
          <div class="card-title"><span class="card-icon">📋</span> Submission History</div>
        </div>
        ${assignments.length > 0 ? `
          <div class="table-wrapper">
            <table>
              <thead><tr><th>Subject</th><th>Status</th><th>Similarity</th><th>Submitted</th><th>Notes</th></tr></thead>
              <tbody>
                ${assignments.map(a => `
                  <tr>
                    <td><strong>${a.subject_code}</strong> — ${a.subject_name}</td>
                    <td><span class="badge badge-submitted">✓ ${a.status}</span></td>
                    <td>${a.similarity_score > 0 ? (a.similarity_score * 100).toFixed(1) + '%' : '—'}</td>
                    <td>${new Date(a.submitted_at).toLocaleDateString()}</td>
                    <td style="font-size:0.8rem;color:var(--text-muted)">${a.validation_notes || '—'}</td>
                  </tr>
                `).join('')}
              </tbody>
            </table>
          </div>
        ` : '<div class="empty-state"><div class="empty-state-icon">📭</div><div class="empty-state-text">No assignments submitted yet</div></div>'}
      </div>
    `;

    // Drag and drop
    const area = document.getElementById('file-upload-area');
    if (area) {
      area.addEventListener('dragover', e => { e.preventDefault(); area.classList.add('dragover'); });
      area.addEventListener('dragleave', () => area.classList.remove('dragover'));
      area.addEventListener('drop', e => {
        e.preventDefault(); area.classList.remove('dragover');
        const file = e.dataTransfer.files[0];
        if (file && file.type === 'application/pdf') {
          document.getElementById('assignment-file').files = e.dataTransfer.files;
          showFileName(document.getElementById('assignment-file'));
        } else toast('Only PDF files are allowed', 'error');
      });
    }
  } catch (err) {
    dash.innerHTML = '<div class="empty-state"><div class="empty-state-icon">⚠️</div><div>Failed to load dashboard</div></div>';
  }
}

function showFileName(input) {
  const name = document.getElementById('file-name');
  if (input.files.length) name.textContent = '📎 ' + input.files[0].name;
  else name.textContent = '';
}

async function submitAssignment(e) {
  e.preventDefault();
  const btn = document.getElementById('submit-btn');
  const subjectId = document.getElementById('sub-select').value;
  const fileInput = document.getElementById('assignment-file');

  if (!subjectId || !fileInput.files.length) {
    toast('Please select a subject and upload a PDF file', 'error');
    return;
  }

  btn.disabled = true; btn.innerHTML = '<div class="spinner"></div> Validating & Submitting...';

  const formData = new FormData();
  formData.append('subject_id', subjectId);
  formData.append('assignment', fileInput.files[0]);

  try {
    const res = await fetch('/api/student/submit-assignment', { method: 'POST', body: formData });
    const data = await res.json();
    if (!res.ok) throw data;
    toast(data.message, 'success');
    if (data.validation_notes && data.validation_notes.length) {
      data.validation_notes.forEach(n => toast(n, 'info'));
    }
    renderStudentDashboard();
  } catch (err) {
    toast(err.error || 'Submission failed', 'error');
  }
  btn.disabled = false; btn.innerHTML = '<span class="btn-icon">📤</span> Submit Assignment';
}

// ===== TEACHER DASHBOARD =====
async function renderTeacherDashboard() {
  teacherNavState = {};
  const dash = document.getElementById('dashboard');
  dash.innerHTML = '<div class="loading-overlay"><div class="spinner"></div> Loading...</div>';

  try {
    const branches = await api('/api/teacher/branches');
    dash.innerHTML = `
      <div class="section-header">
        <div class="section-title">👩‍🏫 Teacher Dashboard</div>
      </div>
      <p style="color:var(--text-secondary);margin-bottom:24px;">Welcome, ${currentUser.name}. Select a branch to begin reviewing assignments.</p>

      <div id="teacher-breadcrumb"></div>
      <div id="teacher-content">
        <div class="section-header"><div class="section-title"><span>🏛️</span> Your Branches</div></div>
        <div class="selection-grid">
          ${branches.map(b => `
            <div class="selection-card" onclick="teacherSelectBranch(${b.id}, '${b.name}')">
              <div class="sel-icon">🏛️</div>
              <div class="sel-title">${b.code}</div>
              <div class="sel-desc">${b.name}</div>
            </div>
          `).join('')}
        </div>
      </div>
    `;
  } catch (err) {
    dash.innerHTML = '<div class="empty-state"><div class="empty-state-icon">⚠️</div><div>Failed to load teacher dashboard</div></div>';
  }
}

function renderTeacherBreadcrumb() {
  const bc = document.getElementById('teacher-breadcrumb');
  if (!bc) return;
  const items = [{ label: 'Branches', action: 'renderTeacherDashboard()' }];
  if (teacherNavState.branch) items.push({ label: teacherNavState.branchName, action: `teacherSelectBranch(${teacherNavState.branch},'${teacherNavState.branchName}')` });
  if (teacherNavState.year) items.push({ label: `Year ${teacherNavState.year}`, action: `teacherSelectYear(${teacherNavState.year})` });
  if (teacherNavState.section) items.push({ label: `Section ${teacherNavState.section}`, action: `teacherSelectSection('${teacherNavState.section}')` });
  if (teacherNavState.studentName) items.push({ label: teacherNavState.studentName });

  bc.innerHTML = `<div class="breadcrumb">${items.map((it, i) => {
    const isLast = i === items.length - 1;
    return `${i > 0 ? '<span class="breadcrumb-sep">›</span>' : ''}
      <span class="breadcrumb-item ${isLast ? 'active' : ''}" ${!isLast && it.action ? `onclick="${it.action}"` : ''}>${it.label}</span>`;
  }).join('')}</div>`;
}

async function teacherSelectBranch(branchId, branchName) {
  teacherNavState = { branch: branchId, branchName };
  const content = document.getElementById('teacher-content');
  content.innerHTML = '<div class="loading-overlay"><div class="spinner"></div> Loading years...</div>';
  renderTeacherBreadcrumb();

  const years = await api(`/api/teacher/branches/${branchId}/years`);
  content.innerHTML = `
    <div class="section-header"><div class="section-title"><span>📅</span> Academic Years — ${branchName}</div></div>
    ${years.length ? `<div class="selection-grid">
      ${years.map(y => `
        <div class="selection-card" onclick="teacherSelectYear(${y})">
          <div class="sel-icon">📅</div>
          <div class="sel-title">Year ${y}</div>
          <div class="sel-desc">${getYearLabel(y)}</div>
        </div>
      `).join('')}
    </div>` : '<div class="empty-state"><div class="empty-state-icon">📭</div><div class="empty-state-text">No active students in this branch</div></div>'}
  `;
}

function getYearLabel(y) {
  const labels = { 1: '1st Year', 2: '2nd Year', 3: '3rd Year', 4: '4th Year' };
  return labels[y] || `Year ${y}`;
}

async function teacherSelectYear(year) {
  teacherNavState.year = year;
  delete teacherNavState.section;
  delete teacherNavState.studentName;
  const content = document.getElementById('teacher-content');
  content.innerHTML = '<div class="loading-overlay"><div class="spinner"></div> Loading sections...</div>';
  renderTeacherBreadcrumb();

  const sections = await api(`/api/teacher/branches/${teacherNavState.branch}/year/${year}/sections`);
  content.innerHTML = `
    <div class="section-header"><div class="section-title"><span>🏷️</span> Sections — Year ${year}</div></div>
    ${sections.length ? `<div class="selection-grid">
      ${sections.map(s => `
        <div class="selection-card" onclick="teacherSelectSection('${s}')">
          <div class="sel-icon">🏷️</div>
          <div class="sel-title">Section ${s}</div>
        </div>
      `).join('')}
    </div>` : '<div class="empty-state"><div class="empty-state-icon">📭</div><div class="empty-state-text">No sections found</div></div>'}
  `;
}

async function teacherSelectSection(section) {
  teacherNavState.section = section;
  delete teacherNavState.studentName;
  const content = document.getElementById('teacher-content');
  content.innerHTML = '<div class="loading-overlay"><div class="spinner"></div> Loading students...</div>';
  renderTeacherBreadcrumb();

  const students = await api(`/api/teacher/branches/${teacherNavState.branch}/year/${teacherNavState.year}/section/${section}/students`);
  content.innerHTML = `
    <div class="section-header"><div class="section-title"><span>👥</span> Students — Section ${section}</div></div>
    ${students.length ? `
      <div class="table-wrapper">
        <table>
          <thead><tr><th>Roll No.</th><th>Name</th><th>Semester</th><th>Submissions</th><th>Action</th></tr></thead>
          <tbody>
            ${students.map(s => `
              <tr>
                <td><strong>${s.roll_number}</strong></td>
                <td>${s.name}</td>
                <td>${s.semester}</td>
                <td><span class="badge badge-submitted">${s.total_submissions} submitted</span></td>
                <td><button class="btn btn-sm btn-secondary" onclick="teacherViewStudent(${s.id}, '${s.name}')">View Assignments</button></td>
              </tr>
            `).join('')}
          </tbody>
        </table>
      </div>
    ` : '<div class="empty-state"><div class="empty-state-icon">📭</div><div class="empty-state-text">No students in this section</div></div>'}
  `;
}

async function teacherViewStudent(studentId, studentName) {
  teacherNavState.studentName = studentName;
  const content = document.getElementById('teacher-content');
  content.innerHTML = '<div class="loading-overlay"><div class="spinner"></div> Loading assignments...</div>';
  renderTeacherBreadcrumb();

  const assignments = await api(`/api/teacher/students/${studentId}/assignments`);
  content.innerHTML = `
    <div class="section-header"><div class="section-title"><span>📄</span> Assignments — ${studentName}</div></div>
    ${assignments.length ? `
      <div class="table-wrapper">
        <table>
          <thead><tr><th>Subject</th><th>Status</th><th>Similarity</th><th>Submitted</th><th>Notes</th><th>Action</th></tr></thead>
          <tbody>
            ${assignments.map(a => `
              <tr>
                <td><strong>${a.subject_code}</strong> — ${a.subject_name}</td>
                <td><span class="badge badge-submitted">${a.status}</span></td>
                <td>${a.similarity_score > 0 ? `<span class="${a.similarity_score > 0.5 ? 'badge badge-flagged' : ''}">${(a.similarity_score * 100).toFixed(1)}%</span>` : '—'}</td>
                <td>${new Date(a.submitted_at).toLocaleDateString()}</td>
                <td style="font-size:0.8rem;color:var(--text-muted)">${a.validation_notes || '—'}</td>
                <td><a href="/api/teacher/assignments/${a.id}/download" class="btn btn-sm btn-primary" target="_blank">📥 Download</a></td>
              </tr>
            `).join('')}
          </tbody>
        </table>
      </div>
    ` : '<div class="empty-state"><div class="empty-state-icon">📭</div><div class="empty-state-text">No assignments submitted</div></div>'}
  `;
}

// ===== ADMIN DASHBOARD =====
let adminActiveTab = 'overview';
async function renderAdminDashboard() {
  const dash = document.getElementById('dashboard');
  dash.innerHTML = `
    <div class="section-header">
      <div class="section-title">⚙️ Admin Control Panel</div>
    </div>
    <div class="admin-tabs">
      <button class="admin-tab ${adminActiveTab === 'overview' ? 'active' : ''}" onclick="switchAdminTab('overview')">📊 Overview</button>
      <button class="admin-tab ${adminActiveTab === 'students' ? 'active' : ''}" onclick="switchAdminTab('students')">🎓 Students</button>
      <button class="admin-tab ${adminActiveTab === 'subjects' ? 'active' : ''}" onclick="switchAdminTab('subjects')">📚 Subjects</button>
      <button class="admin-tab ${adminActiveTab === 'branches' ? 'active' : ''}" onclick="switchAdminTab('branches')">🏛️ Branches</button>
      <button class="admin-tab ${adminActiveTab === 'teachers' ? 'active' : ''}" onclick="switchAdminTab('teachers')">👩‍🏫 Teachers</button>
      <button class="admin-tab ${adminActiveTab === 'promotion' ? 'active' : ''}" onclick="switchAdminTab('promotion')">🎓 Promotion</button>
      <button class="admin-tab ${adminActiveTab === 'assignments' ? 'active' : ''}" onclick="switchAdminTab('assignments')">📄 Assignments</button>
    </div>
    <div id="admin-content"><div class="loading-overlay"><div class="spinner"></div> Loading...</div></div>
  `;
  loadAdminTab();
}

function switchAdminTab(tab) {
  adminActiveTab = tab;
  document.querySelectorAll('.admin-tab').forEach(t => t.classList.remove('active'));
  document.querySelector(`.admin-tab:nth-child(${['overview', 'students', 'subjects', 'branches', 'teachers', 'promotion', 'assignments'].indexOf(tab) + 1})`).classList.add('active');
  loadAdminTab();
}

async function loadAdminTab() {
  const content = document.getElementById('admin-content');
  content.innerHTML = '<div class="loading-overlay"><div class="spinner"></div> Loading...</div>';

  try {
    switch (adminActiveTab) {
      case 'overview': await adminOverview(content); break;
      case 'students': await adminStudents(content); break;
      case 'subjects': await adminSubjects(content); break;
      case 'branches': await adminBranches(content); break;
      case 'teachers': await adminTeachers(content); break;
      case 'promotion': await adminPromotion(content); break;
      case 'assignments': await adminAssignments(content); break;
    }
  } catch (err) {
    content.innerHTML = '<div class="empty-state"><div class="empty-state-icon">⚠️</div><div>Error loading data</div></div>';
  }
}

async function adminOverview(el) {
  const data = await api('/api/admin/analytics');
  el.innerHTML = `
    <div class="stats-grid">
      <div class="stat-card accent"><div class="stat-icon">🎓</div><div class="stat-value">${data.totalStudents}</div><div class="stat-label">Active Students</div></div>
      <div class="stat-card cyan"><div class="stat-icon">👩‍🏫</div><div class="stat-value">${data.totalTeachers}</div><div class="stat-label">Teachers</div></div>
      <div class="stat-card green"><div class="stat-icon">🏛️</div><div class="stat-value">${data.totalBranches}</div><div class="stat-label">Branches</div></div>
      <div class="stat-card amber"><div class="stat-icon">📚</div><div class="stat-value">${data.totalSubjects}</div><div class="stat-label">Subjects</div></div>
      <div class="stat-card purple"><div class="stat-icon">📄</div><div class="stat-value">${data.totalAssignments}</div><div class="stat-label">Submissions</div></div>
      <div class="stat-card rose"><div class="stat-icon">🎓</div><div class="stat-value">${data.totalArchived}</div><div class="stat-label">Archived</div></div>
    </div>
    <div class="card">
      <div class="card-header"><div class="card-title"><span class="card-icon">📊</span> Branch Statistics</div></div>
      <div class="table-wrapper">
        <table>
          <thead><tr><th>Branch</th><th>Code</th><th>Students</th><th>Subjects</th><th>Submissions</th></tr></thead>
          <tbody>${data.branchStats.map(b => `
            <tr>
              <td><strong>${b.name}</strong></td>
              <td><span class="badge badge-active">${b.code}</span></td>
              <td>${b.students}</td>
              <td>${b.subjects}</td>
              <td>${b.submissions}</td>
            </tr>
          `).join('')}</tbody>
        </table>
      </div>
    </div>
  `;
}

// ===== ADMIN HIERARCHICAL STUDENT NAVIGATION =====
let adminStudentNav = {};

async function adminStudents(el) {
  adminStudentNav = {};
  const branches = await api('/api/branches');
  window._branches = branches;
  el.innerHTML = `
    <div id="admin-student-breadcrumb"></div>
    <div class="section-header"><div class="section-title"><span>🏛️</span> Select Branch</div></div>
    <p style="color:var(--text-secondary);margin-bottom:20px;">Choose a branch to view students.</p>
    <div class="selection-grid">
      ${branches.map(b => `
        <div class="selection-card" onclick="adminStudentSelectBranch(${b.id}, '${b.name.replace(/'/g, "\\'")}', '${b.code}')">
          <div class="sel-icon">🏛️</div>
          <div class="sel-title">${b.code}</div>
          <div class="sel-desc">${b.name}</div>
        </div>
      `).join('')}
    </div>
  `;
}

function renderAdminStudentBreadcrumb() {
  const bc = document.getElementById('admin-student-breadcrumb');
  if (!bc) return;
  const items = [{ label: '🎓 Students', action: "switchAdminTab('students')" }];
  if (adminStudentNav.branchName) items.push({ label: adminStudentNav.branchCode, action: `adminStudentSelectBranch(${adminStudentNav.branchId},'${adminStudentNav.branchName.replace(/'/g, "\\'")}','${adminStudentNav.branchCode}')` });
  if (adminStudentNav.year) items.push({ label: `Year ${adminStudentNav.year}`, action: `adminStudentSelectYear(${adminStudentNav.year})` });
  if (adminStudentNav.section) items.push({ label: `Section ${adminStudentNav.section}` });
  bc.innerHTML = `<div class="breadcrumb">${items.map((it, i) => {
    const isLast = i === items.length - 1;
    return `${i > 0 ? '<span class="breadcrumb-sep">›</span>' : ''}
      <span class="breadcrumb-item ${isLast ? 'active' : ''}" ${!isLast && it.action ? `onclick="${it.action}"` : ''}>${it.label}</span>`;
  }).join('')}</div>`;
}

async function adminStudentSelectBranch(branchId, branchName, branchCode) {
  adminStudentNav = { branchId, branchName, branchCode };
  const el = document.getElementById('admin-content');
  el.innerHTML = '<div class="loading-overlay"><div class="spinner"></div> Loading years...</div>';

  const years = await api(`/api/admin/branches/${branchId}/years`);
  el.innerHTML = `
    <div id="admin-student-breadcrumb"></div>
    <div class="section-header"><div class="section-title"><span>📅</span> Select Year — ${branchName}</div></div>
    ${years.length ? `<div class="selection-grid">
      ${years.map(y => `
        <div class="selection-card" onclick="adminStudentSelectYear(${y})">
          <div class="sel-icon">📅</div>
          <div class="sel-title">Year ${y}</div>
          <div class="sel-desc">${getYearLabel(y)}</div>
        </div>
      `).join('')}
    </div>` : '<div class="empty-state"><div class="empty-state-icon">📭</div><div class="empty-state-text">No students in this branch</div></div>'}
  `;
  renderAdminStudentBreadcrumb();
}

async function adminStudentSelectYear(year) {
  adminStudentNav.year = year;
  delete adminStudentNav.section;
  const el = document.getElementById('admin-content');
  el.innerHTML = '<div class="loading-overlay"><div class="spinner"></div> Checking sections...</div>';

  const sections = await api(`/api/admin/branches/${adminStudentNav.branchId}/year/${year}/sections`);

  if (sections.length === 0) {
    // No sections — show all students for this branch+year directly
    await adminStudentShowList(null);
  } else {
    // Show section selection
    el.innerHTML = `
      <div id="admin-student-breadcrumb"></div>
      <div class="section-header"><div class="section-title"><span>🏷️</span> Select Section — ${adminStudentNav.branchName} Year ${year}</div></div>
      <div class="selection-grid">
        ${sections.map(s => `
          <div class="selection-card" onclick="adminStudentSelectSection('${s}')">
            <div class="sel-icon">🏷️</div>
            <div class="sel-title">Section ${s}</div>
          </div>
        `).join('')}
      </div>
    `;
    renderAdminStudentBreadcrumb();
  }
}

async function adminStudentSelectSection(section) {
  adminStudentNav.section = section;
  await adminStudentShowList(section);
}

async function adminStudentShowList(section) {
  const el = document.getElementById('admin-content');
  el.innerHTML = '<div class="loading-overlay"><div class="spinner"></div> Loading students...</div>';

  let url;
  if (section) {
    url = `/api/admin/branches/${adminStudentNav.branchId}/year/${adminStudentNav.year}/section/${section}/students`;
  } else {
    url = `/api/admin/branches/${adminStudentNav.branchId}/year/${adminStudentNav.year}/students`;
  }

  const students = await api(url);
  const title = section
    ? `${adminStudentNav.branchName} — Year ${adminStudentNav.year} — Section ${section}`
    : `${adminStudentNav.branchName} — Year ${adminStudentNav.year}`;

  el.innerHTML = `
    <div id="admin-student-breadcrumb"></div>
    <div class="card-header">
      <div class="card-title"><span class="card-icon">🎓</span> Students — ${title} (${students.length})</div>
      <button class="btn btn-primary btn-sm" onclick="showAddStudentModal()"><span class="btn-icon">+</span> Add Student</button>
    </div>
    ${students.length ? `
    <div class="table-wrapper">
      <table>
        <thead><tr><th>ID</th><th>Name</th><th>Roll No.</th><th>Branch</th><th>Sem</th><th>Year</th><th>Sec</th><th>Status</th><th>Actions</th></tr></thead>
        <tbody>${students.map(s => `
          <tr>
            <td>${s.student_id}</td>
            <td><strong>${s.name}</strong></td>
            <td>${s.roll_number}</td>
            <td><span class="badge badge-active">${s.branch_code}</span></td>
            <td>${s.semester}</td>
            <td>${s.year}</td>
            <td>${s.section || '—'}</td>
            <td><span class="badge ${s.status === 'active' ? 'badge-active' : 'badge-archived'}">${s.status}</span></td>
            <td>
              <button class="btn btn-sm btn-secondary" onclick='showEditStudentModal(${JSON.stringify(s).replace(/'/g, "&#39;")})'>✏️</button>
              <button class="btn btn-sm btn-danger" onclick="deleteStudent(${s.id})">🗑️</button>
            </td>
          </tr>
        `).join('')}</tbody>
      </table>
    </div>
    ` : '<div class="empty-state"><div class="empty-state-icon">📭</div><div class="empty-state-text">No students found</div></div>'}
  `;
  renderAdminStudentBreadcrumb();
}

function showAddStudentModal() {
  const branches = window._branches || [];
  showModal('Add Student', `
    <div class="form-grid">
      <div class="form-group"><label>Student ID</label><input id="m-sid" placeholder="e.g., S006" required></div>
      <div class="form-group"><label>Name</label><input id="m-sname" placeholder="Full Name" required></div>
      <div class="form-group"><label>Password</label><input id="m-spass" type="password" placeholder="Password" required></div>
      <div class="form-group"><label>Roll Number</label><input id="m-sroll" placeholder="e.g., 21CSE006" required></div>
      <div class="form-group"><label>Branch</label><select id="m-sbranch" required>${branches.map(b => `<option value="${b.id}">${b.code} — ${b.name}</option>`).join('')}</select></div>
      <div class="form-group"><label>Semester</label><input id="m-ssem" type="number" min="1" max="8" value="1"></div>
      <div class="form-group"><label>Year</label><input id="m-syear" type="number" min="1" max="4" value="1"></div>
      <div class="form-group"><label>Section</label><input id="m-ssec" value="A"></div>
      <div class="form-group"><label>Email</label><input id="m-semail" type="email" placeholder="Optional"></div>
    </div>
  `, async () => {
    await api('/api/admin/students', {
      method: 'POST',
      body: JSON.stringify({
        student_id: gv('m-sid'), name: gv('m-sname'), password: gv('m-spass'),
        roll_number: gv('m-sroll'), branch_id: gv('m-sbranch'),
        semester: parseInt(gv('m-ssem')), year: parseInt(gv('m-syear')),
        section: gv('m-ssec'), email: gv('m-semail')
      })
    });
    toast('Student added successfully', 'success');
    closeModal(); loadAdminTab();
  });
}

function showEditStudentModal(s) {
  const branches = window._branches || [];
  showModal('Edit Student', `
    <div class="form-grid">
      <div class="form-group"><label>Name</label><input id="m-sname" value="${s.name}"></div>
      <div class="form-group"><label>Roll Number</label><input id="m-sroll" value="${s.roll_number}"></div>
      <div class="form-group"><label>Branch</label><select id="m-sbranch">${branches.map(b => `<option value="${b.id}" ${b.id === s.branch_id ? 'selected' : ''}>${b.code} — ${b.name}</option>`).join('')}</select></div>
      <div class="form-group"><label>Semester</label><input id="m-ssem" type="number" min="1" max="8" value="${s.semester}"></div>
      <div class="form-group"><label>Year</label><input id="m-syear" type="number" min="1" max="4" value="${s.year}"></div>
      <div class="form-group"><label>Section</label><input id="m-ssec" value="${s.section}"></div>
      <div class="form-group"><label>Email</label><input id="m-semail" value="${s.email || ''}"></div>
      <div class="form-group"><label>New Password (leave blank to keep)</label><input id="m-spass" type="password"></div>
    </div>
  `, async () => {
    await api(`/api/admin/students/${s.id}`, {
      method: 'PUT',
      body: JSON.stringify({
        name: gv('m-sname'), roll_number: gv('m-sroll'), branch_id: gv('m-sbranch'),
        semester: parseInt(gv('m-ssem')), year: parseInt(gv('m-syear')),
        section: gv('m-ssec'), email: gv('m-semail'), password: gv('m-spass') || undefined
      })
    });
    toast('Student updated', 'success');
    closeModal(); loadAdminTab();
  });
}

async function deleteStudent(id) {
  if (!confirm('Are you sure you want to remove this student?')) return;
  await api(`/api/admin/students/${id}`, { method: 'DELETE' });
  toast('Student removed', 'success');
  loadAdminTab();
}

// ===== ADMIN HIERARCHICAL SUBJECT NAVIGATION =====
let adminSubjectNav = {};

async function adminSubjects(el) {
  adminSubjectNav = {};
  const branches = await api('/api/branches');
  window._branches = branches;
  el.innerHTML = `
    <div id="admin-subject-breadcrumb"></div>
    <div class="section-header"><div class="section-title"><span>🏛️</span> Select Branch</div></div>
    <p style="color:var(--text-secondary);margin-bottom:20px;">Choose a branch to view subjects.</p>
    <div class="selection-grid">
      ${branches.map(b => `
        <div class="selection-card" onclick="adminSubjectSelectBranch(${b.id}, '${b.name.replace(/'/g, "\\'")}', '${b.code}')">
          <div class="sel-icon">🏛️</div>
          <div class="sel-title">${b.code}</div>
          <div class="sel-desc">${b.name}</div>
        </div>
      `).join('')}
    </div>
  `;
}

function renderAdminSubjectBreadcrumb() {
  const bc = document.getElementById('admin-subject-breadcrumb');
  if (!bc) return;
  const items = [{ label: '📚 Subjects', action: "switchAdminTab('subjects')" }];
  if (adminSubjectNav.branchName) items.push({ label: adminSubjectNav.branchCode, action: `adminSubjectSelectBranch(${adminSubjectNav.branchId},'${adminSubjectNav.branchName.replace(/'/g, "\\'")}','${adminSubjectNav.branchCode}')` });
  if (adminSubjectNav.year) items.push({ label: `Year ${adminSubjectNav.year}`, action: `adminSubjectSelectYear(${adminSubjectNav.year})` });
  if (adminSubjectNav.semester) items.push({ label: `Semester ${adminSubjectNav.semester}` });
  bc.innerHTML = `<div class="breadcrumb">${items.map((it, i) => {
    const isLast = i === items.length - 1;
    return `${i > 0 ? '<span class="breadcrumb-sep">›</span>' : ''}
      <span class="breadcrumb-item ${isLast ? 'active' : ''}" ${!isLast && it.action ? `onclick="${it.action}"` : ''}>${it.label}</span>`;
  }).join('')}</div>`;
}

async function adminSubjectSelectBranch(branchId, branchName, branchCode) {
  adminSubjectNav = { branchId, branchName, branchCode };
  const el = document.getElementById('admin-content');
  el.innerHTML = '<div class="loading-overlay"><div class="spinner"></div> Loading years...</div>';

  const years = await api(`/api/admin/branches/${branchId}/years-for-subjects`);
  el.innerHTML = `
    <div id="admin-subject-breadcrumb"></div>
    <div class="section-header"><div class="section-title"><span>📅</span> Select Year — ${branchName}</div></div>
    <div class="selection-grid">
      ${years.map(y => `
        <div class="selection-card" onclick="adminSubjectSelectYear(${y})">
          <div class="sel-icon">📅</div>
          <div class="sel-title">Year ${y}</div>
          <div class="sel-desc">${getYearLabel(y)}</div>
        </div>
      `).join('')}
    </div>
  `;
  renderAdminSubjectBreadcrumb();
}

async function adminSubjectSelectYear(year) {
  adminSubjectNav.year = year;
  delete adminSubjectNav.semester;
  const el = document.getElementById('admin-content');
  el.innerHTML = '<div class="loading-overlay"><div class="spinner"></div> Loading semesters...</div>';

  const semesters = await api(`/api/admin/branches/${adminSubjectNav.branchId}/year/${year}/semesters`);
  el.innerHTML = `
    <div id="admin-subject-breadcrumb"></div>
    <div class="section-header"><div class="section-title"><span>📆</span> Select Semester — ${adminSubjectNav.branchName} Year ${year}</div></div>
    <div class="selection-grid">
      ${semesters.map(s => `
        <div class="selection-card" onclick="adminSubjectSelectSemester(${s})">
          <div class="sel-icon">📆</div>
          <div class="sel-title">Semester ${s}</div>
        </div>
      `).join('')}
    </div>
  `;
  renderAdminSubjectBreadcrumb();
}

async function adminSubjectSelectSemester(semester) {
  adminSubjectNav.semester = semester;
  const el = document.getElementById('admin-content');
  el.innerHTML = '<div class="loading-overlay"><div class="spinner"></div> Loading subjects...</div>';

  const subjects = await api(`/api/admin/branches/${adminSubjectNav.branchId}/year/${adminSubjectNav.year}/semester/${semester}/subjects`);
  const title = `${adminSubjectNav.branchName} — Year ${adminSubjectNav.year} — Semester ${semester}`;

  el.innerHTML = `
    <div id="admin-subject-breadcrumb"></div>
    <div class="card-header">
      <div class="card-title"><span class="card-icon">📚</span> Subjects — ${title} (${subjects.length})</div>
      <button class="btn btn-primary btn-sm" onclick="showAddSubjectModal()"><span class="btn-icon">+</span> Add Subject</button>
    </div>
    ${subjects.length ? `
    <div class="table-wrapper">
      <table>
        <thead><tr><th>Code</th><th>Name</th><th>Branch</th><th>Semester</th><th>Actions</th></tr></thead>
        <tbody>${subjects.map(s => `
          <tr>
            <td><strong>${s.code}</strong></td>
            <td>${s.name}</td>
            <td><span class="badge badge-active">${s.branch_code}</span></td>
            <td>Semester ${s.semester}</td>
            <td>
              <button class="btn btn-sm btn-secondary" onclick='showEditSubjectModal(${JSON.stringify(s).replace(/'/g, "&#39;")})'>\u270f\ufe0f</button>
              <button class="btn btn-sm btn-danger" onclick="deleteSubject(${s.id})">\ud83d\uddd1\ufe0f</button>
            </td>
          </tr>
        `).join('')}</tbody>
      </table>
    </div>
    ` : '<div class="empty-state"><div class="empty-state-icon">📭</div><div class="empty-state-text">No subjects found. Add one using the button above.</div></div>'}
  `;
  renderAdminSubjectBreadcrumb();
}

function showAddSubjectModal() {
  const branches = window._branches || [];
  // Pre-fill with current nav state if available
  const defaultBranchId = adminSubjectNav.branchId || '';
  const defaultYear = adminSubjectNav.year || 1;
  const defaultSem = adminSubjectNav.semester || 1;
  showModal('Add Subject', `
    <div class="form-grid">
      <div class="form-group"><label>Subject Name</label><input id="m-subname" placeholder="e.g., Data Structures" required></div>
      <div class="form-group"><label>Subject Code</label><input id="m-subcode" placeholder="e.g., CS201" required></div>
      <div class="form-group"><label>Branch</label><select id="m-subbranch" required>${branches.map(b => `<option value="${b.id}" ${b.id == defaultBranchId ? 'selected' : ''}>${b.code} — ${b.name}</option>`).join('')}</select></div>
      <div class="form-group"><label>Year</label><input id="m-subyear" type="number" min="1" max="4" value="${defaultYear}" required></div>
      <div class="form-group"><label>Semester</label><input id="m-subsem" type="number" min="1" max="8" value="${defaultSem}" required></div>
    </div>
  `, async () => {
    await api('/api/admin/subjects', {
      method: 'POST',
      body: JSON.stringify({ name: gv('m-subname'), code: gv('m-subcode'), branch_id: gv('m-subbranch'), year: parseInt(gv('m-subyear')), semester: parseInt(gv('m-subsem')) })
    });
    toast('Subject added', 'success');
    closeModal(); loadAdminTab();
  });
}

function showEditSubjectModal(s) {
  const branches = window._branches || [];
  showModal('Edit Subject', `
    <div class="form-grid">
      <div class="form-group"><label>Subject Name</label><input id="m-subname" value="${s.name}"></div>
      <div class="form-group"><label>Subject Code</label><input id="m-subcode" value="${s.code}"></div>
      <div class="form-group"><label>Branch</label><select id="m-subbranch">${branches.map(b => `<option value="${b.id}" ${b.id === s.branch_id ? 'selected' : ''}>${b.code} — ${b.name}</option>`).join('')}</select></div>
      <div class="form-group"><label>Year</label><input id="m-subyear" type="number" min="1" max="4" value="${s.year || 1}"></div>
      <div class="form-group"><label>Semester</label><input id="m-subsem" type="number" min="1" max="8" value="${s.semester}"></div>
    </div>
  `, async () => {
    await api(`/api/admin/subjects/${s.id}`, {
      method: 'PUT',
      body: JSON.stringify({ name: gv('m-subname'), code: gv('m-subcode'), branch_id: gv('m-subbranch'), year: parseInt(gv('m-subyear')), semester: parseInt(gv('m-subsem')) })
    });
    toast('Subject updated', 'success');
    closeModal(); loadAdminTab();
  });
}

async function deleteSubject(id) {
  if (!confirm('Delete this subject?')) return;
  await api(`/api/admin/subjects/${id}`, { method: 'DELETE' });
  toast('Subject deleted', 'success');
  loadAdminTab();
}

async function adminBranches(el) {
  const branches = await api('/api/admin/branches');
  el.innerHTML = `
    <div class="card-header">
      <div class="card-title"><span class="card-icon">🏛️</span> Branch Management (${branches.length})</div>
      <button class="btn btn-primary btn-sm" onclick="showAddBranchModal()"><span class="btn-icon">+</span> Add Branch</button>
    </div>
    <div class="grid-3">
      ${branches.map(b => `
        <div class="card">
          <div class="card-title" style="margin-bottom:12px"><span class="card-icon">🏛️</span> ${b.code}</div>
          <p style="color:var(--text-secondary);font-size:0.9rem;margin-bottom:12px">${b.name}</p>
          <div style="display:flex;gap:16px;font-size:0.85rem;color:var(--text-muted);margin-bottom:12px">
            <span>👥 ${b.student_count} students</span>
            <span>📚 ${b.subject_count} subjects</span>
          </div>
          <button class="btn btn-sm btn-danger" onclick="deleteBranch(${b.id})" ${b.student_count > 0 ? 'disabled title="Has active students"' : ''}>🗑️ Delete</button>
        </div>
      `).join('')}
    </div>
  `;
}

function showAddBranchModal() {
  showModal('Add Branch', `
    <div class="form-group"><label>Branch Name</label><input id="m-bname" placeholder="e.g., Information Technology" required></div>
    <div class="form-group"><label>Branch Code</label><input id="m-bcode" placeholder="e.g., IT" required></div>
  `, async () => {
    await api('/api/admin/branches', { method: 'POST', body: JSON.stringify({ name: gv('m-bname'), code: gv('m-bcode') }) });
    toast('Branch created', 'success');
    closeModal(); loadAdminTab();
  });
}

async function deleteBranch(id) {
  if (!confirm('Delete this branch?')) return;
  try {
    await api(`/api/admin/branches/${id}`, { method: 'DELETE' });
    toast('Branch deleted', 'success');
    loadAdminTab();
  } catch (err) { toast(err.error, 'error'); }
}

async function adminTeachers(el) {
  const [teachers, branches] = await Promise.all([api('/api/admin/teachers'), api('/api/branches')]);
  window._branches = branches;
  el.innerHTML = `
    <div class="card-header">
      <div class="card-title"><span class="card-icon">👩‍🏫</span> Teacher Management (${teachers.length})</div>
      <button class="btn btn-primary btn-sm" onclick="showAddTeacherModal()"><span class="btn-icon">+</span> Add Teacher</button>
    </div>
    <div class="table-wrapper">
      <table>
        <thead><tr><th>ID</th><th>Name</th><th>Phone</th><th>Email</th><th>Branches</th><th>Actions</th></tr></thead>
        <tbody>${teachers.map(t => `
          <tr>
            <td>${t.teacher_id}</td>
            <td><strong>${t.name}</strong></td>
            <td>${t.phone}</td>
            <td>${t.email || '—'}</td>
            <td>${t.branches.map(b => `<span class="badge badge-active">${b.branch_code}</span>`).join(' ')}</td>
            <td>
              <button class="btn btn-sm btn-secondary" onclick='showAssignBranchesModal(${t.id}, ${JSON.stringify(t.branches.map(b => b.branch_id))})'>🏛️</button>
              <button class="btn btn-sm btn-danger" onclick="deleteTeacher(${t.id})">🗑️</button>
            </td>
          </tr>
        `).join('')}</tbody>
      </table>
    </div>
  `;
}

function showAddTeacherModal() {
  const branches = window._branches || [];
  showModal('Add Teacher', `
    <div class="form-grid">
      <div class="form-group"><label>Teacher ID</label><input id="m-tid" placeholder="e.g., T004" required></div>
      <div class="form-group"><label>Name</label><input id="m-tname" placeholder="Full Name" required></div>
      <div class="form-group"><label>Phone</label><input id="m-tphone" placeholder="10-digit number" required></div>
      <div class="form-group"><label>Email</label><input id="m-temail" type="email" placeholder="Optional"></div>
    </div>
    <div class="form-group">
      <label>Assign Branches</label>
      <div style="display:flex;flex-wrap:wrap;gap:8px;margin-top:4px">
        ${branches.map(b => `<label style="display:flex;align-items:center;gap:4px;cursor:pointer;font-size:0.88rem;padding:6px 12px;background:var(--bg-glass);border-radius:6px;border:1px solid var(--border)"><input type="checkbox" class="m-tbranch" value="${b.id}"> ${b.code}</label>`).join('')}
      </div>
    </div>
  `, async () => {
    const branch_ids = [...document.querySelectorAll('.m-tbranch:checked')].map(c => parseInt(c.value));
    await api('/api/admin/teachers', {
      method: 'POST',
      body: JSON.stringify({ teacher_id: gv('m-tid'), name: gv('m-tname'), phone: gv('m-tphone'), email: gv('m-temail'), branch_ids })
    });
    toast('Teacher added', 'success');
    closeModal(); loadAdminTab();
  });
}

function showAssignBranchesModal(teacherId, currentBranchIds) {
  const branches = window._branches || [];
  showModal('Assign Branches', `
    <div class="form-group">
      <label>Select Branches</label>
      <div style="display:flex;flex-wrap:wrap;gap:8px;margin-top:8px">
        ${branches.map(b => `<label style="display:flex;align-items:center;gap:4px;cursor:pointer;font-size:0.88rem;padding:8px 14px;background:var(--bg-glass);border-radius:6px;border:1px solid var(--border)"><input type="checkbox" class="m-tbranch" value="${b.id}" ${currentBranchIds.includes(b.id) ? 'checked' : ''}> ${b.code} — ${b.name}</label>`).join('')}
      </div>
    </div>
  `, async () => {
    const branch_ids = [...document.querySelectorAll('.m-tbranch:checked')].map(c => parseInt(c.value));
    await api(`/api/admin/teachers/${teacherId}/branches`, {
      method: 'PUT', body: JSON.stringify({ branch_ids })
    });
    toast('Branches updated', 'success');
    closeModal(); loadAdminTab();
  });
}

async function deleteTeacher(id) {
  if (!confirm('Remove this teacher?')) return;
  await api(`/api/admin/teachers/${id}`, { method: 'DELETE' });
  toast('Teacher removed', 'success');
  loadAdminTab();
}

async function adminPromotion(el) {
  const branches = await api('/api/admin/branches');
  el.innerHTML = `
    <div class="section-header"><div class="section-title">🎓 Academic Promotion</div></div>
    <p style="color:var(--text-secondary);margin-bottom:24px">Promote students to the next semester or archive graduated students.</p>
    <div class="grid-2">
      ${branches.map(b => `
        <div class="promotion-card">
          <div class="card-title" style="margin-bottom:8px"><span class="card-icon">🏛️</span> ${b.code} — ${b.name}</div>
          <p style="color:var(--text-muted);font-size:0.85rem">👥 ${b.student_count} active students</p>
          <div class="promotion-actions">
            <button class="btn btn-sm btn-success" onclick="promoteStudents(${b.id}, 'promote_semester')">📈 Promote Semester</button>
            <button class="btn btn-sm btn-danger" onclick="promoteStudents(${b.id}, 'archive_graduated')">🎓 Archive Graduated</button>
          </div>
        </div>
      `).join('')}
    </div>
  `;
}

async function promoteStudents(branchId, action) {
  const labels = { promote_semester: 'promote all students to the next semester', archive_graduated: 'archive all graduated students' };
  if (!confirm(`Are you sure you want to ${labels[action]}?`)) return;
  try {
    const data = await api('/api/admin/promote', {
      method: 'POST',
      body: JSON.stringify({ branch_id: branchId, action })
    });
    toast(data.message, 'success');
    loadAdminTab();
  } catch (err) { toast(err.error, 'error'); }
}

async function adminAssignments(el) {
  const assignments = await api('/api/admin/assignments');
  el.innerHTML = `
    <div class="card-header">
      <div class="card-title"><span class="card-icon">📄</span> All Submissions (${assignments.length})</div>
    </div>
    ${assignments.length ? `
      <div class="table-wrapper">
        <table>
          <thead><tr><th>Student</th><th>Roll No.</th><th>Branch</th><th>Subject</th><th>Similarity</th><th>Status</th><th>Date</th><th>Action</th></tr></thead>
          <tbody>${assignments.map(a => `
            <tr>
              <td><strong>${a.student_name}</strong></td>
              <td>${a.roll_number}</td>
              <td><span class="badge badge-active">${a.branch_code}</span></td>
              <td>${a.subject_code} — ${a.subject_name}</td>
              <td>${a.similarity_score > 0 ? `<span class="${a.similarity_score > 0.5 ? 'badge badge-flagged' : ''}">${(a.similarity_score * 100).toFixed(1)}%</span>` : '—'}</td>
              <td><span class="badge badge-submitted">${a.status}</span></td>
              <td>${new Date(a.submitted_at).toLocaleDateString()}</td>
              <td><a href="/api/admin/assignments/${a.id}/download" class="btn btn-sm btn-primary" target="_blank">📥</a></td>
            </tr>
          `).join('')}</tbody>
        </table>
      </div>
    ` : '<div class="empty-state"><div class="empty-state-icon">📭</div><div class="empty-state-text">No assignments submitted yet</div></div>'}
  `;
}

// ===== MODAL UTILITY =====
function showModal(title, body, onSave) {
  const overlay = document.createElement('div');
  overlay.className = 'modal-overlay';
  overlay.id = 'modal-overlay';
  overlay.innerHTML = `
    <div class="modal">
      <div class="modal-title">📝 ${title}</div>
      ${body}
      <div class="modal-actions">
        <button class="btn btn-ghost" onclick="closeModal()">Cancel</button>
        <button class="btn btn-primary" id="modal-save-btn">Save</button>
      </div>
    </div>
  `;
  document.body.appendChild(overlay);
  overlay.querySelector('#modal-save-btn').addEventListener('click', async () => {
    const btn = overlay.querySelector('#modal-save-btn');
    btn.disabled = true; btn.textContent = 'Saving...';
    try { await onSave(); } catch (err) { toast(err.error || 'Error saving', 'error'); btn.disabled = false; btn.textContent = 'Save'; }
  });
  overlay.addEventListener('click', (e) => { if (e.target === overlay) closeModal(); });
}

function closeModal() {
  const m = document.getElementById('modal-overlay');
  if (m) m.remove();
}

function gv(id) { return document.getElementById(id)?.value?.trim() || ''; }

// ===== TOAST =====
function toast(message, type = 'info') {
  const container = document.getElementById('toast-container');
  const icons = { success: '✅', error: '❌', info: 'ℹ️' };
  const t = document.createElement('div');
  t.className = `toast toast-${type}`;
  t.innerHTML = `<span>${icons[type] || ''}</span> <span>${message}</span>`;
  container.appendChild(t);
  setTimeout(() => { t.style.opacity = '0'; t.style.transform = 'translateX(100%)'; setTimeout(() => t.remove(), 400); }, 4000);
}
