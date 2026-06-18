const fs = require("fs");
const path = require("path");

const DATA_DIR = path.join(__dirname, "../data");
const USERS_FILE = path.join(DATA_DIR, "users.json");
const APPOINTMENTS_FILE = path.join(DATA_DIR, "appointments.json");

// ─── Helpers ─────────────────────────────────────────────────────────────────
function ensureFiles() {
  if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
  if (!fs.existsSync(USERS_FILE)) fs.writeFileSync(USERS_FILE, "{}");
  if (!fs.existsSync(APPOINTMENTS_FILE))
    fs.writeFileSync(APPOINTMENTS_FILE, "{}");
}

function readJSON(file) {
  ensureFiles();
  try {
    return JSON.parse(fs.readFileSync(file, "utf8"));
  } catch {
    return {};
  }
}

function writeJSON(file, data) {
  ensureFiles();
  fs.writeFileSync(file, JSON.stringify(data, null, 2));
}

// ─── Users (session state) ────────────────────────────────────────────────────
function getUser(phone) {
  const users = readJSON(USERS_FILE);
  return users[phone] || null;
}

function saveUser(phone, data) {
  const users = readJSON(USERS_FILE);
  users[phone] = { ...users[phone], ...data, updatedAt: new Date().toISOString() };
  writeJSON(USERS_FILE, users);
  return users[phone];
}

function clearUserSession(phone) {
  const users = readJSON(USERS_FILE);
  if (users[phone]) {
    users[phone] = {
      phone,
      updatedAt: new Date().toISOString(),
    };
    writeJSON(USERS_FILE, users);
  }
}

// ─── Appointments ─────────────────────────────────────────────────────────────
function getAppointment(bookingId) {
  const appointments = readJSON(APPOINTMENTS_FILE);
  return appointments[bookingId] || null;
}

function getAppointmentByPhone(phone) {
  const appointments = readJSON(APPOINTMENTS_FILE);
  return Object.values(appointments).find((a) => a.phone === phone) || null;
}

function saveAppointment(bookingId, data) {
  const appointments = readJSON(APPOINTMENTS_FILE);
  appointments[bookingId] = {
    ...appointments[bookingId],
    ...data,
    updatedAt: new Date().toISOString(),
  };
  writeJSON(APPOINTMENTS_FILE, appointments);
  return appointments[bookingId];
}

function updateAppointmentStatus(bookingId, status, extra = {}) {
  const appointments = readJSON(APPOINTMENTS_FILE);
  if (!appointments[bookingId]) return null;
  appointments[bookingId] = {
    ...appointments[bookingId],
    status,
    ...extra,
    updatedAt: new Date().toISOString(),
  };
  writeJSON(APPOINTMENTS_FILE, appointments);
  return appointments[bookingId];
}

module.exports = {
  getUser,
  saveUser,
  clearUserSession,
  getAppointment,
  getAppointmentByPhone,
  saveAppointment,
  updateAppointmentStatus,
};
