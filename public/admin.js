const loginWrap = document.getElementById('loginWrap');
const dashboard = document.getElementById('dashboard');
const loginEmail = document.getElementById('loginEmail');
const loginPassword = document.getElementById('loginPassword');
const loginError = document.getElementById('loginError');
const loginBtn = document.getElementById('loginBtn');
const logoutBtn = document.getElementById('logoutBtn');

const submissionsBody = document.getElementById('submissionsBody');
const emptyState = document.getElementById('emptyState');
const statsEl = document.getElementById('stats');

const modalOverlay = document.getElementById('modalOverlay');
const modalTitle = document.getElementById('modalTitle');
const modalSub = document.getElementById('modalSub');
const modalMessage = document.getElementById('modalMessage');
const modalCancel = document.getElementById('modalCancel');
const modalConfirm = document.getElementById('modalConfirm');

let pendingAction = null; // { id, status }

function getToken() {
  return localStorage.getItem('adminToken');
}

function showDashboard() {
  loginWrap.style.display = 'none';
  dashboard.style.display = 'block';
  loadSubmissions();
}

function showLogin() {
  loginWrap.style.display = 'flex';
  dashboard.style.display = 'none';
}

// ---------- Login ----------
loginBtn.addEventListener('click', async () => {
  const email = loginEmail.value.trim();
  const password = loginPassword.value;

  if (!email || !password) {
    loginError.textContent = 'Please enter email and password.';
    return;
  }

  loginError.textContent = '';
  loginBtn.disabled = true;
  loginBtn.textContent = 'Logging in...';

  try {
    const res = await fetch('/api/admin/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password }),
    });

    const data = await res.json();
    if (!res.ok) throw new Error(data.message || 'Login failed');

    localStorage.setItem('adminToken', data.token);
    showDashboard();
  } catch (err) {
    loginError.textContent = err.message;
  } finally {
    loginBtn.disabled = false;
    loginBtn.textContent = 'Log In';
  }
});

logoutBtn.addEventListener('click', () => {
  localStorage.removeItem('adminToken');
  showLogin();
});

// ---------- Load submissions ----------
let currentSubmissions = [];

async function loadSubmissions() {
  try {
    const res = await fetch('/api/admin/submissions', {
      headers: { Authorization: `Bearer ${getToken()}` },
    });

    if (res.status === 401) {
      localStorage.removeItem('adminToken');
      showLogin();
      return;
    }

    const submissions = await res.json();
    currentSubmissions = submissions;
    renderStats(submissions);
    renderTable(submissions);
  } catch (err) {
    console.error(err);
  }
}

function renderStats(submissions) {
  const pending = submissions.filter((s) => s.status === 'pending').length;
  const accepted = submissions.filter((s) => s.status === 'accepted').length;
  const declined = submissions.filter((s) => s.status === 'declined').length;

  statsEl.innerHTML = `
    <div class="stat-card"><div class="num">${submissions.length}</div><div class="lbl">Total</div></div>
    <div class="stat-card"><div class="num">${pending}</div><div class="lbl">Pending</div></div>
    <div class="stat-card"><div class="num">${accepted}</div><div class="lbl">Accepted</div></div>
    <div class="stat-card"><div class="num">${declined}</div><div class="lbl">Declined</div></div>
  `;
}

function renderTable(submissions) {
  submissionsBody.innerHTML = '';

  if (submissions.length === 0) {
    emptyState.style.display = 'block';
    return;
  }
  emptyState.style.display = 'none';

  submissions.forEach((s) => {
    const tr = document.createElement('tr');

    const badgeClass = `status-${s.status}`;
    const isPending = s.status === 'pending';

    tr.innerHTML = `
      <td>${escapeHtml(s.name)}</td>
      <td>${escapeHtml(s.email)}</td>
      <td>${s.date}</td>
      <td>${s.time}</td>
      <td>${escapeHtml(s.activity || '-')}</td>
      <td>${escapeHtml(s.place || '-')}</td>
      <td><span class="status-badge ${badgeClass}">${s.status}</span></td>
      <td>
        <div class="action-btns">
          <button class="btn-view" data-id="${s._id}">View</button>
          <button class="btn-accept" data-id="${s._id}" data-status="accepted" ${!isPending ? 'disabled' : ''}>Accept</button>
          <button class="btn-decline" data-id="${s._id}" data-status="declined" ${!isPending ? 'disabled' : ''}>Decline</button>
        </div>
      </td>
    `;
    submissionsBody.appendChild(tr);
  });

  document.querySelectorAll('.btn-view').forEach((btn) => {
    btn.addEventListener('click', () => openViewModal(btn.dataset.id));
  });

  document.querySelectorAll('.btn-accept, .btn-decline').forEach((btn) => {
    btn.addEventListener('click', () => openModal(btn.dataset.id, btn.dataset.status));
  });
}

function escapeHtml(str) {
  const div = document.createElement('div');
  div.textContent = str;
  return div.innerHTML;
}

// ---------- Accept/Decline modal ----------
function openModal(id, status) {
  pendingAction = { id, status };
  modalTitle.textContent = status === 'accepted' ? 'Accept Request' : 'Decline Request';
  modalSub.textContent = status === 'accepted'
    ? 'This will email the person that you accepted, along with your message.'
    : 'This will email the person that you declined, along with your message.';
  modalMessage.value = '';
  modalOverlay.style.display = 'flex';
}

modalCancel.addEventListener('click', () => {
  modalOverlay.style.display = 'none';
  pendingAction = null;
});

modalConfirm.addEventListener('click', async () => {
  if (!pendingAction) return;
  modalConfirm.disabled = true;
  modalConfirm.textContent = 'Sending...';

  try {
    const res = await fetch(`/api/admin/submissions/${pendingAction.id}`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${getToken()}`,
      },
      body: JSON.stringify({ status: pendingAction.status, message: modalMessage.value.trim() }),
    });

    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      throw new Error(data.message || 'Failed to update.');
    }

    modalOverlay.style.display = 'none';
    pendingAction = null;
    loadSubmissions();
  } catch (err) {
    alert(err.message);
  } finally {
    modalConfirm.disabled = false;
    modalConfirm.textContent = 'Send';
  }
});

// ---------- View Details modal ----------
const viewOverlay = document.getElementById('viewOverlay');
const viewClose = document.getElementById('viewClose');
const viewMapHint = document.getElementById('viewMapHint');

let viewMap = null;
let viewMarker = null;

function formatDateDisplay(dateStr) {
  if (!dateStr) return '-';
  const d = new Date(dateStr + 'T00:00:00');
  return d.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' });
}

function formatTimeDisplay(timeStr) {
  if (!timeStr) return '-';
  const [h, m] = timeStr.split(':');
  const hour = parseInt(h, 10);
  const ampm = hour >= 12 ? 'PM' : 'AM';
  const h12 = hour % 12 === 0 ? 12 : hour % 12;
  return `${h12}:${m} ${ampm}`;
}

function openViewModal(id) {
  const s = currentSubmissions.find((item) => item._id === id);
  if (!s) return;

  document.getElementById('viewName').textContent = s.name;
  document.getElementById('viewEmail').textContent = s.email;
  document.getElementById('viewDate').textContent = formatDateDisplay(s.date);
  document.getElementById('viewTime').textContent = formatTimeDisplay(s.time);
  document.getElementById('viewActivity').textContent = s.activity || '-';
  document.getElementById('viewPlace').textContent = s.place || '-';
  document.getElementById('viewStatus').textContent = s.status;

  const msgBlock = document.getElementById('viewMessageBlock');
  if (s.responseMessage) {
    msgBlock.style.display = 'block';
    document.getElementById('viewMessage').textContent = s.responseMessage;
  } else {
    msgBlock.style.display = 'none';
  }

  viewOverlay.style.display = 'flex';

  // Initialize/refresh the map after the modal is visible
  setTimeout(() => {
    const hasLocation = typeof s.lat === 'number' && typeof s.lng === 'number';
    const mapEl = document.getElementById('viewMap');

    if (!hasLocation) {
      mapEl.style.display = 'none';
      viewMapHint.style.display = 'block';
      viewMapHint.textContent = 'No location pin was dropped for this request.';
      return;
    }

    mapEl.style.display = 'block';
    viewMapHint.style.display = 'none';

    if (!viewMap) {
      viewMap = L.map('viewMap').setView([s.lat, s.lng], 14);
      L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '&copy; OpenStreetMap contributors',
        maxZoom: 19,
      }).addTo(viewMap);
      viewMarker = L.marker([s.lat, s.lng]).addTo(viewMap);
    } else {
      viewMap.setView([s.lat, s.lng], 14);
      viewMarker.setLatLng([s.lat, s.lng]);
    }

    viewMap.invalidateSize();
  }, 100);
}

viewClose.addEventListener('click', () => {
  viewOverlay.style.display = 'none';
});

// ---------- Init ----------
if (getToken()) {
  showDashboard();
} else {
  showLogin();
}