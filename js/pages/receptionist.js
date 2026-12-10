/*
  receptionist.js - Pages for the receptionist: dashboard, patients,
  doctors, appointments with tokens, and payments (bills).
*/

PAGES.receptionist = {};

// ---------- Dashboard ----------
PAGES.receptionist.home = (main) => {
  const today = todayStr();
  const appts = Appointments.all();
  const todayAppts = appts.filter(a => a.date === today && a.status !== 'cancelled');
  const payments = Payments.all();
  const revenue = payments.reduce((s, p) => s + Number(p.amount || 0), 0);
  const due = payments.filter(p => p.status !== 'paid').reduce((s, p) => s + Number(p.amount || 0), 0);

  main.innerHTML = `
    <h2>Reception Dashboard</h2>
    <div class="stats">
      <div class="stat"><div class="value">${Patients.all().length}</div><div class="label">Patients</div></div>
      <div class="stat"><div class="value">${Doctors.all().length}</div><div class="label">Doctors</div></div>
      <div class="stat"><div class="value">${todayAppts.length}</div><div class="label">Today's Appointments</div></div>
      <div class="stat"><div class="value">${money(revenue)}</div><div class="label">Total Billed</div></div>
      <div class="stat"><div class="value">${money(due)}</div><div class="label">Unpaid</div></div>
    </div>
    <div class="card">
      <h3>Today's Queue</h3>
      ${renderAppointmentTable(todayAppts.sort((a, b) => a.token - b.token), 'receptionist')}
    </div>`;
  bindApptActions(main, 'receptionist');
};

// ---------- Patients CRUD ----------
PAGES.receptionist.patients = (main) => renderPatientsCRUD(main, true);

function renderPatientsCRUD(main, canEdit) {
  let query = '';
  const draw = () => {
    const list = Patients.all().filter(p => (p.name + ' ' + p.phone + ' ' + p.email).toLowerCase().includes(query.toLowerCase()));
    main.innerHTML = `
      <div class="card">
        <div class="card-header">
          <h2>Patients</h2>
          <div class="toolbar no-print">
            <input id="search" placeholder="Search name, phone, email..." value="${esc(query)}">
            <button class="btn btn-primary" id="add">+ Add Patient</button>
          </div>
        </div>
        <div class="table-wrap"><table>
          <thead><tr><th>ID</th><th>Name</th><th>Age</th><th>Gender</th><th>Phone</th><th>Email</th><th>Blood</th><th class="no-print">Actions</th></tr></thead>
          <tbody>
            ${list.length ? list.map(p => `
              <tr>
                <td>${p.id}</td><td>${esc(p.name)}</td><td>${esc(p.age)}</td><td>${esc(p.gender)}</td>
                <td>${esc(p.phone)}</td><td>${esc(p.email)}</td><td>${esc(p.bloodGroup)}</td>
                <td class="actions no-print">
                  <button class="btn btn-small btn-secondary" data-edit="${p.id}">Edit</button>
                  <button class="btn btn-small btn-danger" data-del="${p.id}">Delete</button>
                </td>
              </tr>`).join('') : `<tr><td colspan="8" class="empty">No patients found.</td></tr>`}
          </tbody>
        </table></div>
      </div>`;

    main.querySelector('#search').addEventListener('input', (e) => { query = e.target.value; draw(); });
    main.querySelector('#add').addEventListener('click', () => patientForm(null, draw));
    main.querySelectorAll('[data-edit]').forEach(b => b.addEventListener('click', () => patientForm(Patients.find(b.dataset.edit), draw)));
    main.querySelectorAll('[data-del]').forEach(b => b.addEventListener('click', () => {
      if (confirmDelete('Delete this patient and all their records?')) {
        Patients.remove(b.dataset.del);
        showToast('Patient deleted');
        draw();
      }
    }));
  };
  draw();
}

function patientForm(patient, done) {
  const p = patient || {};
  openModal(patient ? 'Edit Patient' : 'Add Patient', `
    <div class="form-grid">
      <label>Name <input name="name" required value="${esc(p.name)}"></label>
      <label>Age <input name="age" type="number" min="0" value="${esc(p.age)}"></label>
      <label>Gender
        <select name="gender">
          ${['', 'Female', 'Male', 'Other'].map(g => `<option ${p.gender === g ? 'selected' : ''}>${g}</option>`).join('')}
        </select></label>
      <label>Phone <input name="phone" required value="${esc(p.phone)}"></label>
      <label>Email <input name="email" type="email" value="${esc(p.email)}"></label>
      <label>Blood Group <input name="bloodGroup" value="${esc(p.bloodGroup)}"></label>
    </div>
    <label>Address <textarea name="address" rows="2">${esc(p.address)}</textarea></label>`,
    (v) => {
      if (!v.name || !v.phone) return 'Name and phone are required.';
      if (patient) Patients.update(patient.id, v); else Patients.insert(v);
      showToast(patient ? 'Patient updated' : 'Patient added');
      done();
      return null;
    });
}

// ---------- Doctors CRUD ----------
PAGES.receptionist.doctors = (main) => {
  let query = '';
  const draw = () => {
    const list = Doctors.all().filter(d => (d.name + ' ' + d.specialty).toLowerCase().includes(query.toLowerCase()));
    main.innerHTML = `
      <div class="card">
        <div class="card-header">
          <h2>Doctors</h2>
          <div class="toolbar no-print">
            <input id="search" placeholder="Search name or specialty..." value="${esc(query)}">
            <button class="btn btn-primary" id="add">+ Add Doctor</button>
          </div>
        </div>
        <div class="table-wrap"><table>
          <thead><tr><th>ID</th><th>Name</th><th>Specialty</th><th>Phone</th><th>Fee</th><th class="no-print">Actions</th></tr></thead>
          <tbody>
            ${list.length ? list.map(d => `
              <tr>
                <td>${d.id}</td><td>${esc(d.name)}</td><td>${esc(d.specialty)}</td>
                <td>${esc(d.phone)}</td><td>${money(d.fee)}</td>
                <td class="actions no-print">
                  <button class="btn btn-small btn-secondary" data-edit="${d.id}">Edit</button>
                  <button class="btn btn-small btn-danger" data-del="${d.id}">Delete</button>
                </td>
              </tr>`).join('') : `<tr><td colspan="6" class="empty">No doctors found.</td></tr>`}
          </tbody>
        </table></div>
      </div>`;

    main.querySelector('#search').addEventListener('input', (e) => { query = e.target.value; draw(); });
    main.querySelector('#add').addEventListener('click', () => doctorForm(null, draw));
    main.querySelectorAll('[data-edit]').forEach(b => b.addEventListener('click', () => doctorForm(Doctors.find(b.dataset.edit), draw)));
    main.querySelectorAll('[data-del]').forEach(b => b.addEventListener('click', () => {
      if (confirmDelete('Delete this doctor?')) {
        Doctors.remove(b.dataset.del);
        showToast('Doctor deleted');
        draw();
      }
    }));
  };
  draw();
};

function doctorForm(doctor, done) {
  const d = doctor || {};
  openModal(doctor ? 'Edit Doctor' : 'Add Doctor', `
    <div class="form-grid">
      <label>Name <input name="name" required value="${esc(d.name)}"></label>
      <label>Specialty <input name="specialty" required value="${esc(d.specialty)}"></label>
      <label>Phone <input name="phone" value="${esc(d.phone)}"></label>
      <label>Consultation Fee <input name="fee" type="number" min="0" step="0.01" value="${esc(d.fee)}"></label>
    </div>`,
    (v) => {
      if (!v.name || !v.specialty) return 'Name and specialty are required.';
      v.fee = Number(v.fee || 0);
      if (doctor) Doctors.update(doctor.id, v); else Doctors.insert(v);
      showToast(doctor ? 'Doctor updated' : 'Doctor added');
      done();
      return null;
    });
}

// ---------- Appointments & Tokens ----------
PAGES.receptionist.appointments = (main) => {
  let query = '';
  const draw = () => {
    const list = Appointments.all()
      .filter(a => {
        const pat = Patients.find(a.patientId);
        const doc = Doctors.find(a.doctorId);
        return ((pat ? pat.name : '') + ' ' + (doc ? doc.name : '') + ' ' + a.date + ' ' + a.status).toLowerCase().includes(query.toLowerCase());
      })
      .sort((a, b) => (b.date + b.time).localeCompare(a.date + a.time));

    main.innerHTML = `
      <div class="card">
        <div class="card-header">
          <h2>Appointments & Tokens</h2>
          <div class="toolbar no-print">
            <input id="search" placeholder="Search patient, doctor, date, status..." value="${esc(query)}">
            <button class="btn btn-primary" id="add">+ New Appointment</button>
          </div>
        </div>
        ${renderAppointmentTable(list, 'receptionist')}
      </div>`;

    main.querySelector('#search').addEventListener('input', (e) => { query = e.target.value; draw(); });
    main.querySelector('#add').addEventListener('click', () => appointmentForm(null, draw));
    bindApptActions(main, 'receptionist', draw);
  };
  draw();
};

function appointmentForm(appt, done) {
  const a = appt || { date: todayStr(), status: 'booked' };
  const patients = Patients.all();
  const doctors = Doctors.all();
  if (!patients.length || !doctors.length) {
    alert('Please add at least one patient and one doctor first.');
    return;
  }
  openModal(appt ? 'Edit Appointment' : 'New Appointment', `
    <div class="form-grid">
      <label>Patient
        <select name="patientId" required>
          ${patients.map(p => `<option value="${p.id}" ${a.patientId === p.id ? 'selected' : ''}>${esc(p.name)}</option>`).join('')}
        </select></label>
      <label>Doctor
        <select name="doctorId" required>
          ${doctors.map(d => `<option value="${d.id}" ${a.doctorId === d.id ? 'selected' : ''}>${esc(d.name)}</option>`).join('')}
        </select></label>
      <label>Date <input name="date" type="date" required value="${esc(a.date)}"></label>
      <label>Time Slot
        <select name="time" required>
          ${timeSlots().map(t => `<option ${a.time === t ? 'selected' : ''}>${t}</option>`).join('')}
        </select></label>
      <label>Status
        <select name="status">
          ${['booked', 'waiting', 'done', 'cancelled'].map(s => `<option ${a.status === s ? 'selected' : ''}>${s}</option>`).join('')}
        </select></label>
    </div>
    <label>Reason <input name="reason" value="${esc(a.reason)}"></label>`,
    (v) => {
      v.patientId = Number(v.patientId);
      v.doctorId = Number(v.doctorId);
      if (v.status !== 'cancelled' && isSlotTaken(v.doctorId, v.date, v.time, appt ? appt.id : null)) {
        return 'This doctor already has an appointment at that date and time. Choose another slot.';
      }
      if (appt) {
        Appointments.update(appt.id, v);
      } else {
        v.token = nextTokenNumber(v.doctorId, v.date);
        Appointments.insert(v);
      }
      showToast(appt ? 'Appointment updated' : 'Appointment booked. Token ' + (v.token || ''));
      done();
      return null;
    });
}

// ---------- Payments / Bills ----------
PAGES.receptionist.payments = (main) => {
  let query = '';
  const draw = () => {
    const list = Payments.all().filter(p => {
      const pat = Patients.find(p.patientId);
      return ((pat ? pat.name : '') + ' ' + p.status + ' ' + (p.note || '')).toLowerCase().includes(query.toLowerCase());
    });
    main.innerHTML = `
      <div class="card">
        <div class="card-header">
          <h2>Bills / Payments</h2>
          <div class="toolbar no-print">
            <input id="search" placeholder="Search patient or status..." value="${esc(query)}">
            <button class="btn btn-primary" id="add">+ New Bill</button>
          </div>
        </div>
        ${renderPaymentTable(list, true)}
      </div>`;
    main.querySelector('#search').addEventListener('input', (e) => { query = e.target.value; draw(); });
    main.querySelector('#add').addEventListener('click', () => paymentForm(null, draw));
    bindPaymentActions(main, draw);
  };
  draw();
};

function paymentForm(payment, done) {
  const p = payment || { status: 'unpaid', date: todayStr() };
  const patients = Patients.all();
  if (!patients.length) { alert('Add a patient first.'); return; }
  openModal(payment ? 'Edit Bill' : 'New Bill', `
    <div class="form-grid">
      <label>Patient
        <select name="patientId" required>
          ${patients.map(x => `<option value="${x.id}" ${p.patientId === x.id ? 'selected' : ''}>${esc(x.name)}</option>`).join('')}
        </select></label>
      <label>Amount <input name="amount" type="number" min="0" step="0.01" required value="${esc(p.amount)}"></label>
      <label>Date <input name="date" type="date" required value="${esc(p.date)}"></label>
      <label>Status
        <select name="status">
          ${['unpaid', 'paid'].map(s => `<option ${p.status === s ? 'selected' : ''}>${s}</option>`).join('')}
        </select></label>
    </div>
    <label>Note <input name="note" value="${esc(p.note)}"></label>`,
    (v) => {
      v.patientId = Number(v.patientId);
      v.amount = Number(v.amount);
      if (!(v.amount >= 0)) return 'Enter a valid amount.';
      if (payment) Payments.update(payment.id, v); else Payments.insert(v);
      showToast('Bill saved');
      done();
      return null;
    });
}

// ---------- Report (printable) ----------
PAGES.receptionist.report = (main) => renderReport(main);