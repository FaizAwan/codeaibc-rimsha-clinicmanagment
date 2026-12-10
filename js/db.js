/*
  db.js - The data layer.
  All six tables are stored in localStorage as JSON arrays.
  Every "table" has helper functions: all, find, insert, update, remove.
*/

const DB_KEY = 'careclinic_db_v1';

const TABLES = ['users', 'patients', 'doctors', 'appointments', 'visits', 'prescriptions', 'payments'];

// Read the whole database object from localStorage
function loadDB() {
  const raw = localStorage.getItem(DB_KEY);
  if (!raw) {
    const empty = {};
    TABLES.forEach(t => empty[t] = []);
    empty._seq = {};
    return empty;
  }
  const db = JSON.parse(raw);
  TABLES.forEach(t => { if (!db[t]) db[t] = []; });
  if (!db._seq) db._seq = {};
  return db;
}

// Save the whole database object
function saveDB(db) {
  localStorage.setItem(DB_KEY, JSON.stringify(db));
}

// Create a simple incrementing id for each table (1, 2, 3 ...)
function nextId(db, table) {
  db._seq[table] = (db._seq[table] || 0) + 1;
  return db._seq[table];
}

// Generic table helper. Use: const t = table('patients');
function table(name) {
  return {
    all() {
      return loadDB()[name];
    },
    find(id) {
      return loadDB()[name].find(r => r.id === Number(id)) || null;
    },
    where(fn) {
      return loadDB()[name].filter(fn);
    },
    insert(data) {
      const db = loadDB();
      const row = { id: nextId(db, name), ...data, createdAt: new Date().toISOString() };
      db[name].push(row);
      saveDB(db);
      return row;
    },
    update(id, data) {
      const db = loadDB();
      const idx = db[name].findIndex(r => r.id === Number(id));
      if (idx === -1) return null;
      db[name][idx] = { ...db[name][idx], ...data, id: db[name][idx].id };
      saveDB(db);
      return db[name][idx];
    },
    remove(id) {
      const db = loadDB();
      db[name] = db[name].filter(r => r.id !== Number(id));
      saveDB(db);
    }
  };
}

const Users = table('users');
const Patients = table('patients');
const Doctors = table('doctors');
const Appointments = table('appointments');
const Visits = table('visits');
const Prescriptions = table('prescriptions');
const Payments = table('payments');

// ---------- Password hashing (safe: salted SHA-256 via Web Crypto) ----------
function randomSalt() {
  const bytes = crypto.getRandomValues(new Uint8Array(16));
  return Array.from(bytes, b => b.toString(16).padStart(2, '0')).join('');
}

async function hashPassword(password, salt) {
  const data = new TextEncoder().encode(salt + ':' + password);
  const buf = await crypto.subtle.digest('SHA-256', data);
  return Array.from(new Uint8Array(buf), b => b.toString(16).padStart(2, '0')).join('');
}

// ---------- Business rules ----------

// Returns true if the doctor already has an active appointment at this date+time
function isSlotTaken(doctorId, date, time, ignoreAppointmentId = null) {
  return Appointments.all().some(a =>
    a.doctorId === Number(doctorId) &&
    a.date === date &&
    a.time === time &&
    a.status !== 'cancelled' &&
    a.id !== Number(ignoreAppointmentId)
  );
}

// Token number = next number for that doctor on that date
function nextTokenNumber(doctorId, date) {
  const today = Appointments.all().filter(a => a.doctorId === Number(doctorId) && a.date === date && a.status !== 'cancelled');
  return today.length + 1;
}

// Seed demo data the very first time the app runs
async function seedIfEmpty() {
  if (Users.all().length > 0) return;
  const rSalt = randomSalt();
  Users.insert({ role: 'receptionist', username: 'reception', name: 'Front Desk', salt: rSalt, passwordHash: await hashPassword('reception123', rSalt), refId: null });

  const dSalt = randomSalt();
  const doc = Doctors.insert({ name: 'Dr. John Smith', specialty: 'General Physician', phone: '555-0101', fee: 50 });
  Users.insert({ role: 'doctor', username: 'dr.smith', name: doc.name, salt: dSalt, passwordHash: await hashPassword('doctor123', dSalt), refId: doc.id });

  const doc2 = Doctors.insert({ name: 'Dr. Emily Chen', specialty: 'Pediatrics', phone: '555-0102', fee: 60 });
  const d2Salt = randomSalt();
  Users.insert({ role: 'doctor', username: 'dr.chen', name: doc2.name, salt: d2Salt, passwordHash: await hashPassword('doctor123', d2Salt), refId: doc2.id });

  const p = Patients.insert({ name: 'Alice Brown', age: 34, gender: 'Female', phone: '555-0201', email: 'alice@example.com', address: '12 Oak Street', bloodGroup: 'A+' });
  const pSalt = randomSalt();
  Users.insert({ role: 'patient', username: 'alice@example.com', name: p.name, salt: pSalt, passwordHash: await hashPassword('patient123', pSalt), refId: p.id });
}