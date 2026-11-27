/* auth.js — readable browser script; shares exports through window.HVMS. */
(function (HVMS) {
  'use strict';

// Imported from storage.js
const { getAccounts, saveAccounts, getHospitalData, saveHospitalData, setCurrentHospitalId, getCurrentHospitalId, clearCurrentHospitalId } = HVMS;

function login(hospitalId, password) {
  const normalizedId = hospitalId.trim().toUpperCase();
  const account = getAccounts().find((item) => item.id.toUpperCase() === normalizedId && item.password === password);
  if (!account) return { success: false, message: 'The Hospital ID or password is incorrect.' };
  setCurrentHospitalId(account.id);
  return { success: true, hospital: account };
}

function registerHospital({ name, id, password, contact = '' }) {
  const hospitalName = name.trim();
  const hospitalId = id.trim().toUpperCase();
  const accounts = getAccounts();
  if (!hospitalName || !hospitalId || !password) return { success: false, message: 'Complete all required fields.' };
  if (!/^[A-Z0-9-]{4,20}$/.test(hospitalId)) return { success: false, message: 'Hospital ID must be 4–20 characters and use letters, numbers, or hyphens.' };
  if (accounts.some((item) => item.id.toUpperCase() === hospitalId)) return { success: false, message: 'That Hospital ID is already registered.' };
  const account = { id: hospitalId, name: hospitalName, password, contact: contact.trim() };
  accounts.push(account);
  if (!saveAccounts(accounts)) return { success: false, message: 'Could not save the hospital account. Check browser storage.' };
  const data = {
    hospital: { id: hospitalId, name: hospitalName, contact: contact.trim(), settings: { visitingStart: '08:00', visitingEnd: '20:00', maxVisitorsPerPatient: 2, defaultVisitDuration: 120 } },
    patients: [], visitors: [], activity: [], initialized: true
  };
  saveHospitalData(hospitalId, data);
  return { success: true, hospital: account };
}

function getCurrentHospital() {
  const id = getCurrentHospitalId();
  if (!id) return null;
  const account = getAccounts().find((item) => item.id === id);
  const data = getHospitalData(id);
  if (!account || !data) {
    clearCurrentHospitalId();
    return null;
  }
  return account;
}

function logout() {
  clearCurrentHospitalId();
}

  HVMS.login = login;
  HVMS.registerHospital = registerHospital;
  HVMS.getCurrentHospital = getCurrentHospital;
  HVMS.logout = logout;

})(window.HVMS = window.HVMS || {});
