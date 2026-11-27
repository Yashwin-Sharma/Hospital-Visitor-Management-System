/* storage.js — readable browser script; shares exports through window.HVMS. */
(function (HVMS) {
  'use strict';

// Imported from config.js
const { STORAGE_KEYS, DEFAULT_SETTINGS, DEMO_HOSPITALS } = HVMS;

// The in-memory fallback keeps the demo usable if a browser blocks file:// storage.
// When browser storage is available, all records are still persisted normally.
const memoryStore = new Map();
let fallbackSessionHospitalId = '';
let fallbackRememberedHospitalId = '';

function readJSON(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    if (raw !== null) {
      memoryStore.set(key, raw);
      return JSON.parse(raw);
    }
    if (memoryStore.has(key)) return JSON.parse(memoryStore.get(key));
    return fallback;
  } catch (error) {
    console.warn(`Browser storage is unavailable for ${key}; using temporary in-memory data.`, error);
    return memoryStore.has(key) ? JSON.parse(memoryStore.get(key)) : fallback;
  }
}

function writeJSON(key, value) {
  const serialized = JSON.stringify(value);
  memoryStore.set(key, serialized);
  try {
    localStorage.setItem(key, serialized);
  } catch (error) {
    console.warn(`Could not persist ${key}; changes will last for this browser tab only.`, error);
  }
  return true;
}

function makeId(prefix = 'ID') {
  const randomPart = Math.random().toString(36).slice(2, 7).toUpperCase();
  return `${prefix}-${Date.now().toString(36).toUpperCase()}-${randomPart}`;
}

function localDateString(date = new Date()) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function localTimeString(date = new Date()) {
  return `${String(date.getHours()).padStart(2, '0')}:${String(date.getMinutes()).padStart(2, '0')}`;
}

function makeSeedData(hospital) {
  const now = new Date();
  const activeStart = new Date(now.getTime() - 35 * 60 * 1000);
  const activeEnd = new Date(now.getTime() + 95 * 60 * 1000);
  const yesterday = new Date(now);
  yesterday.setDate(yesterday.getDate() - 1);
  const yesterdayStart = new Date(yesterday);
  yesterdayStart.setHours(10, 15, 0, 0);
  const yesterdayEnd = new Date(yesterday);
  yesterdayEnd.setHours(11, 5, 0, 0);

  const patients = [
    { id: 'PT-1001', name: 'Aarav Mehta', age: 54, gender: 'Male', ward: 'Cardiology', room: '204', bed: 'A', permission: 'normal', notes: '' },
    { id: 'PT-1002', name: 'Ananya Kapoor', age: 32, gender: 'Female', ward: 'Orthopaedics', room: '118', bed: 'B', permission: 'restricted', notes: '' },
    { id: 'PT-1003', name: 'Rohan Verma', age: 67, gender: 'Male', ward: 'General Medicine', room: '312', bed: 'A', permission: 'normal', notes: '' },
    { id: 'PT-1004', name: 'Meera Nair', age: 45, gender: 'Female', ward: 'Neurology', room: '406', bed: 'C', permission: 'no-visitors', notes: 'Clinical rest advised.' }
  ];

  const activeVisitor = {
    id: makeId('PASS'), visitorName: 'Kabir Mehta', phone: '9876543210', gender: 'Male',
    idType: 'Driving Licence', idNumber: '', relationship: 'Son', purpose: 'Patient visit',
    patientId: patients[0].id, patientName: patients[0].name, ward: patients[0].ward, room: patients[0].room,
    visitDate: localDateString(now), arrivalTime: localTimeString(activeStart), departureTime: localTimeString(activeEnd),
    visitorCount: 1, authorizationNote: '', status: 'checked-in',
    checkInAt: activeStart.toISOString(), checkOutAt: null, createdAt: activeStart.toISOString()
  };
  const previousVisitor = {
    id: makeId('PASS'), visitorName: 'Ishita Mehta', phone: '9876501234', gender: 'Female',
    idType: 'None', idNumber: '', relationship: 'Wife', purpose: 'Patient visit',
    patientId: patients[0].id, patientName: patients[0].name, ward: patients[0].ward, room: patients[0].room,
    visitDate: localDateString(yesterday), arrivalTime: '10:00', departureTime: '12:00',
    visitorCount: 1, authorizationNote: '', status: 'checked-out',
    checkInAt: yesterdayStart.toISOString(), checkOutAt: yesterdayEnd.toISOString(), createdAt: yesterdayStart.toISOString()
  };

  return {
    hospital: { id: hospital.id, name: hospital.name, contact: hospital.contact || '', settings: { ...DEFAULT_SETTINGS } },
    patients,
    visitors: [activeVisitor, previousVisitor],
    activity: [
      { id: makeId('ACT'), type: 'check-in', message: `${activeVisitor.visitorName} checked in`, at: activeStart.toISOString(), visitorId: activeVisitor.id },
      { id: makeId('ACT'), type: 'check-out', message: `${previousVisitor.visitorName} checked out`, at: yesterdayEnd.toISOString(), visitorId: previousVisitor.id }
    ],
    initialized: true
  };
}

function initializeStorage() {
  const existing = readJSON(STORAGE_KEYS.accounts, null);
  if (!existing) {
    const accounts = DEMO_HOSPITALS.map((hospital) => ({ ...hospital }));
    writeJSON(STORAGE_KEYS.accounts, accounts);
    accounts.forEach((hospital) => {
      writeJSON(`hvms:data:${hospital.id}`, makeSeedData(hospital));
    });
  } else {
    // Add newly introduced demo accounts without overwriting existing hospital data.
    const accounts = [...existing];
    let changed = false;
    DEMO_HOSPITALS.forEach((demo) => {
      if (!accounts.some((item) => item.id === demo.id)) {
        accounts.push({ ...demo });
        writeJSON(`hvms:data:${demo.id}`, makeSeedData(demo));
        changed = true;
      }
    });
    if (changed) writeJSON(STORAGE_KEYS.accounts, accounts);
    accounts.forEach((hospital) => {
      if (!readJSON(`hvms:data:${hospital.id}`, null)) {
        writeJSON(`hvms:data:${hospital.id}`, makeSeedData(hospital));
      }
    });
  }
}

function getAccounts() {
  return readJSON(STORAGE_KEYS.accounts, []);
}

function saveAccounts(accounts) {
  return writeJSON(STORAGE_KEYS.accounts, accounts);
}

function getHospitalData(hospitalId) {
  if (!hospitalId) return null;
  return readJSON(`hvms:data:${hospitalId}`, null);
}

function saveHospitalData(hospitalId, data) {
  if (!hospitalId || !data) return false;
  return writeJSON(`hvms:data:${hospitalId}`, data);
}

function getCurrentHospitalId() {
  try {
    return sessionStorage.getItem(STORAGE_KEYS.session) || fallbackSessionHospitalId;
  } catch (error) {
    return fallbackSessionHospitalId;
  }
}

function setCurrentHospitalId(hospitalId) {
  fallbackSessionHospitalId = hospitalId;
  try { sessionStorage.setItem(STORAGE_KEYS.session, hospitalId); } catch (error) {
    console.warn('Session storage is unavailable; the login will last for this tab only.', error);
  }
}

function clearCurrentHospitalId() {
  fallbackSessionHospitalId = '';
  try { sessionStorage.removeItem(STORAGE_KEYS.session); } catch (error) {
    console.warn('Could not clear browser session storage.', error);
  }
}

function getRememberedHospitalId() {
  try {
    return localStorage.getItem(STORAGE_KEYS.rememberedId) || fallbackRememberedHospitalId;
  } catch (error) {
    return fallbackRememberedHospitalId;
  }
}

function rememberHospitalId(hospitalId) {
  fallbackRememberedHospitalId = hospitalId || '';
  try {
    if (hospitalId) localStorage.setItem(STORAGE_KEYS.rememberedId, hospitalId);
    else localStorage.removeItem(STORAGE_KEYS.rememberedId);
  } catch (error) {
    console.warn('Remembered hospital ID will not persist in this browser mode.', error);
  }
}

  HVMS.makeId = makeId;
  HVMS.initializeStorage = initializeStorage;
  HVMS.getAccounts = getAccounts;
  HVMS.saveAccounts = saveAccounts;
  HVMS.getHospitalData = getHospitalData;
  HVMS.saveHospitalData = saveHospitalData;
  HVMS.getCurrentHospitalId = getCurrentHospitalId;
  HVMS.setCurrentHospitalId = setCurrentHospitalId;
  HVMS.clearCurrentHospitalId = clearCurrentHospitalId;
  HVMS.getRememberedHospitalId = getRememberedHospitalId;
  HVMS.rememberHospitalId = rememberHospitalId;
  HVMS.localDateString = localDateString;
  HVMS.localTimeString = localTimeString;

})(window.HVMS = window.HVMS || {});
