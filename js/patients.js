/* patients.js — readable browser script; shares exports through window.HVMS. */
(function (HVMS) {
  'use strict';

// Imported from storage.js
const { makeId, getHospitalData, saveHospitalData } = HVMS;

function updateData(hospitalId, updater) {
  const data = getHospitalData(hospitalId);
  if (!data) throw new Error('Hospital records could not be loaded.');
  updater(data);
  if (!saveHospitalData(hospitalId, data)) throw new Error('Could not save patient information.');
  return data;
}

function savePatient(hospitalId, patientInput, existingId = '') {
  const name = patientInput.name.trim();
  const ward = patientInput.ward.trim();
  const room = patientInput.room.trim();
  if (!name || !ward || !room) return { success: false, message: 'Patient name, ward, and room are required.' };
  let result;
  updateData(hospitalId, (data) => {
    if (existingId) {
      const patient = data.patients.find((item) => item.id === existingId);
      if (!patient) throw new Error('Patient record not found.');
      Object.assign(patient, patientInput, { name, ward, room });
      result = patient;
    } else {
      const id = (patientInput.id || '').trim().toUpperCase() || makeId('PT');
      if (data.patients.some((item) => item.id.toUpperCase() === id)) throw new Error('A patient with this ID already exists.');
      result = { ...patientInput, id, name, ward, room, createdAt: new Date().toISOString() };
      data.patients.push(result);
    }
    data.activity.unshift({ id: makeId('ACT'), type: 'patient', message: `${result.name} patient record ${existingId ? 'updated' : 'created'}`, at: new Date().toISOString() });
  });
  return { success: true, patient: result };
}

function getPatient(hospitalId, patientId) {
  return getHospitalData(hospitalId)?.patients.find((item) => item.id === patientId) || null;
}

function archivePatient(hospitalId, patientId) {
  const data = getHospitalData(hospitalId);
  if (!data) return { success: false, message: 'Hospital data not found.' };
  if (data.visitors.some((visitor) => visitor.patientId === patientId)) return { success: false, message: 'This patient has visitor history. Keep the record for historical reference.' };
  data.patients = data.patients.filter((patient) => patient.id !== patientId);
  saveHospitalData(hospitalId, data);
  return { success: true };
}

  HVMS.savePatient = savePatient;
  HVMS.getPatient = getPatient;
  HVMS.archivePatient = archivePatient;

})(window.HVMS = window.HVMS || {});
