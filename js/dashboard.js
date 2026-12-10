/*
  dashboard.js - The main app shell. Checks the login, builds the menu for
  the user's role and loads the right page module.
*/

const session = getSession();
if (!session) {
  window.location.href = 'index.html';
}

const MENUS = {
  receptionist: [
    { id: 'home', label: 'Dashboard' },
    { id: 'patients', label: 'Patients' },
    { id: 'doctors', label: 'Doctors' },
    { id: 'appointments', label: 'Appointments & Tokens' },
    { id: 'payments', label: 'Bills / Payments' },
    { id: 'report', label: 'Report' }
  ],
  doctor: [
    { id: 'home', label: 'My Dashboard' },
    { id: 'appointments', label: 'My Appointments' },
    { id: 'visits', label: 'Visits' },
    { id: 'prescriptions', label: 'Prescriptions' },
    { id: 'patients', label: 'Patient History' },
    { id: 'report', label: 'Report' }
  ],
  patient: [
    { id: 'home', label: 'My Dashboard' },
    { id: 'book', label: 'Book Appointment' },
    { id: 'appointments', label: 'My Appointments' },
    { id: 'history', label: 'My History' },
    { id: 'prescriptions', label: 'My Prescriptions' },
    { id: 'bills', label: 'My Bills' }
  ]
};

const PAGES = {};

function renderNav(current) {
  const nav = document.getElementById('app-nav');
  nav.innerHTML = MENUS[session.role].map(m =>
    `<button data-page="${m.id}" class="${m.id === current ? 'active' : ''}">${esc(m.label)}</button>`
  ).join('');
  nav.querySelectorAll('button').forEach(btn => {
    btn.addEventListener('click', () => go(btn.dataset.page));
  });
}

function go(pageId) {
  const main = document.getElementById('app-main');
  renderNav(pageId);
  const page = PAGES[session.role] && PAGES[session.role][pageId];
  if (!page) {
    main.innerHTML = '<div class="card empty">Page not found.</div>';
    return;
  }
  main.innerHTML = '';
  page(main);
  window.scrollTo(0, 0);
}

document.getElementById('user-info').textContent = `${session.name} (${session.role})`;
document.getElementById('logout-btn').addEventListener('click', logout);

seedIfEmpty().then(() => {
  go('home');
});