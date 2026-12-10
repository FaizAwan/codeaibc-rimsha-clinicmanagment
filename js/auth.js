/*
  auth.js - Handles the login page, patient sign-up and the session.
  A session is just the logged-in user saved in sessionStorage.
*/

const SESSION_KEY = 'careclinic_session';

function getSession() {
  const raw = sessionStorage.getItem(SESSION_KEY);
  return raw ? JSON.parse(raw) : null;
}

function setSession(user) {
  sessionStorage.setItem(SESSION_KEY, JSON.stringify({ id: user.id, role: user.role, name: user.name, refId: user.refId, username: user.username }));
}

function logout() {
  sessionStorage.removeItem(SESSION_KEY);
  window.location.href = 'index.html';
}

// Tab switching (Login / Patient Sign Up)
document.querySelectorAll('.tab').forEach(btn => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('.tab').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    const isLogin = btn.dataset.tab === 'login';
    document.getElementById('login-form').classList.toggle('hidden', !isLogin);
    document.getElementById('register-form').classList.toggle('hidden', isLogin);
  });
});

// Login
document.getElementById('login-form').addEventListener('submit', async (e) => {
  e.preventDefault();
  const role = document.getElementById('login-role').value;
  const username = document.getElementById('login-username').value.trim().toLowerCase();
  const password = document.getElementById('login-password').value;
  const errorEl = document.getElementById('login-error');
  errorEl.textContent = '';

  const user = Users.all().find(u => u.role === role && u.username.toLowerCase() === username);
  if (!user) {
    errorEl.textContent = 'Wrong username or password.';
    return;
  }
  const hash = await hashPassword(password, user.salt);
  if (hash !== user.passwordHash) {
    errorEl.textContent = 'Wrong username or password.';
    return;
  }
  setSession(user);
  window.location.href = 'dashboard.html';
});

// Patient sign-up
document.getElementById('register-form').addEventListener('submit', async (e) => {
  e.preventDefault();
  const name = document.getElementById('reg-name').value.trim();
  const email = document.getElementById('reg-email').value.trim().toLowerCase();
  const phone = document.getElementById('reg-phone').value.trim();
  const password = document.getElementById('reg-password').value;
  const errorEl = document.getElementById('reg-error');
  errorEl.textContent = '';

  if (Users.all().some(u => u.username.toLowerCase() === email)) {
    errorEl.textContent = 'An account with this email already exists.';
    return;
  }
  const patient = Patients.insert({ name, age: '', gender: '', phone, email, address: '', bloodGroup: '' });
  const salt = randomSalt();
  Users.insert({ role: 'patient', username: email, name, salt, passwordHash: await hashPassword(password, salt), refId: patient.id });
  alert('Account created. Please login.');
  document.querySelector('.tab[data-tab="login"]').click();
});

// Start: create demo data if the database is empty
seedIfEmpty();