/* visitors.js — readable browser script; shares exports through window.HVMS. */
(function (HVMS) {
  'use strict';

// Imported from storage.js
const { getHospitalData, saveHospitalData, makeId } = HVMS;
// Imported from utils.js
const { combineLocalDateTime, localDate, localTime, isTimeWithin, statusForVisitor } = HVMS;

function mutate(hospitalId, callback) {
  const data = getHospitalData(hospitalId);
  if (!data) throw new Error('Hospital data could not be loaded.');
  const result = callback(data);
  if (!saveHospitalData(hospitalId, data)) throw new Error('Could not save visitor information. Check browser storage space.');
  return result;
}

function addActivity(data, type, message, visitorId = '') {
  data.activity.unshift({ id: makeId('ACT'), type, message, visitorId, at: new Date().toISOString() });
  data.activity = data.activity.slice(0, 100);
}

function overlap(aStart, aEnd, bStart, bEnd) {
  return aStart < bEnd && bStart < aEnd;
}

function validateVisitor(hospitalId, input, mode = 'scheduled') {
  const data = getHospitalData(hospitalId);
  if (!data) return { valid: false, message: 'Hospital data could not be loaded.' };
  const required = ['visitorName', 'phone', 'patientId', 'relationship', 'purpose', 'visitDate', 'arrivalTime', 'departureTime'];
  if (required.some((field) => !String(input[field] || '').trim())) return { valid: false, message: 'Complete all required visitor, patient, and schedule fields.' };
  if (!/^[6-9]\d{9}$/.test(input.phone.replace(/\D/g, ''))) return { valid: false, message: 'Enter a valid 10-digit Indian mobile number.' };
  const patient = data.patients.find((item) => item.id === input.patientId);
  if (!patient) return { valid: false, message: 'Select a patient from this hospital’s directory.' };
  if (patient.permission === 'no-visitors') return { valid: false, message: 'This patient is marked No Visitors. Registration is blocked.' };
  if (patient.permission === 'restricted' && (!input.authorizationNote?.trim() || !input.restrictedConfirmed)) {
    return { valid: false, message: 'This patient is restricted. Add an authorization note and confirm authorization.' };
  }
  if (input.departureTime <= input.arrivalTime) return { valid: false, message: 'Permitted departure must be later than scheduled arrival.' };
  if (input.visitDate < localDate()) return { valid: false, message: 'Visit date cannot be in the past.' };
  const { visitingStart, visitingEnd } = data.hospital.settings;
  if (input.arrivalTime < visitingStart || input.departureTime > visitingEnd) {
    return { valid: false, message: `Visit must be within hospital visiting hours (${visitingStart}–${visitingEnd}).` };
  }
  const count = Math.max(1, Number(input.visitorCount) || 1);
  if (count > Number(data.hospital.settings.maxVisitorsPerPatient)) return { valid: false, message: 'Visitor count exceeds the hospital limit for one patient.' };
  const start = combineLocalDateTime(input.visitDate, input.arrivalTime).getTime();
  const end = combineLocalDateTime(input.visitDate, input.departureTime).getTime();
  const duplicate = data.visitors.some((visitor) => {
    if (visitor.id && visitor.id === input.id) return false;
    if (visitor.patientId !== input.patientId || visitor.phone !== input.phone || ['cancelled', 'expired'].includes(statusForVisitor(visitor))) return false;
    const existingStart = combineLocalDateTime(visitor.visitDate, visitor.arrivalTime).getTime();
    const existingEnd = combineLocalDateTime(visitor.visitDate, visitor.departureTime).getTime();
    return overlap(start, end, existingStart, existingEnd);
  });
  if (duplicate) return { valid: false, message: 'A visitor with this phone number already has an overlapping visit for this patient.' };

  if (mode === 'check-in') {
    const now = new Date();
    const nowTime = localTime(now);
    if (input.visitDate !== localDate(now) || !isTimeWithin(nowTime, input.arrivalTime, input.departureTime)) {
      return { valid: false, message: 'Check-in is allowed only on the visit date and within the scheduled arrival/departure window.' };
    }
    if (!isTimeWithin(nowTime, visitingStart, visitingEnd)) return { valid: false, message: 'Check-in is outside the hospital visiting hours.' };
    const activeCount = data.visitors.filter((visitor) => visitor.patientId === input.patientId && ['checked-in', 'overdue'].includes(statusForVisitor(visitor))).reduce((sum, visitor) => sum + (Number(visitor.visitorCount) || 1), 0);
    if (activeCount + count > Number(data.hospital.settings.maxVisitorsPerPatient)) return { valid: false, message: 'The maximum number of simultaneous visitors for this patient has been reached.' };
  }
  return { valid: true, patient };
}

function registerVisitor(hospitalId, input, checkInImmediately = false) {
  const validation = validateVisitor(hospitalId, input, checkInImmediately ? 'check-in' : 'scheduled');
  if (!validation.valid) return { success: false, message: validation.message };
  let created;
  mutate(hospitalId, (data) => {
    const patient = data.patients.find((item) => item.id === input.patientId);
    created = {
      id: makeId('PASS'), visitorName: input.visitorName.trim(), phone: input.phone.replace(/\D/g, ''),
      gender: input.gender || '', idType: input.idType || 'Not provided', idNumber: '',
      relationship: input.relationship, purpose: input.purpose, patientId: patient.id,
      patientName: patient.name, ward: patient.ward, room: patient.room, visitDate: input.visitDate,
      arrivalTime: input.arrivalTime, departureTime: input.departureTime, visitorCount: Math.max(1, Number(input.visitorCount) || 1),
      authorizationNote: input.authorizationNote?.trim() || '',
      status: checkInImmediately ? 'checked-in' : 'scheduled',
      checkInAt: checkInImmediately ? new Date().toISOString() : null,
      checkOutAt: null, createdAt: new Date().toISOString()
    };
    data.visitors.unshift(created);
    addActivity(data, 'registration', `${created.visitorName} registered to visit ${created.patientName}`, created.id);
    if (checkInImmediately) addActivity(data, 'check-in', `${created.visitorName} checked in`, created.id);
  });
  return { success: true, visitor: created };
}

function checkInVisitor(hospitalId, visitorId) {
  let message = '';
  let success = false;
  mutate(hospitalId, (data) => {
    const visitor = data.visitors.find((item) => item.id === visitorId);
    if (!visitor || visitor.status !== 'scheduled') { message = 'Only scheduled visitors can be checked in.'; return; }
    const patient = data.patients.find((item) => item.id === visitor.patientId);
    const input = { ...visitor, restrictedConfirmed: visitor.authorizationNote ? true : false };
    const validation = validateVisitor(hospitalId, input, 'check-in');
    if (!validation.valid) { message = validation.message; return; }
    if (patient?.permission === 'no-visitors') { message = 'This patient is marked No Visitors.'; return; }
    visitor.status = 'checked-in';
    visitor.checkInAt = new Date().toISOString();
    addActivity(data, 'check-in', `${visitor.visitorName} checked in`, visitor.id);
    success = true;
  });
  return { success, message: success ? 'Visitor checked in successfully.' : message };
}

function checkOutVisitor(hospitalId, visitorId) {
  let changed = false;
  mutate(hospitalId, (data) => {
    const visitor = data.visitors.find((item) => item.id === visitorId);
    if (!visitor || visitor.status !== 'checked-in') return;
    visitor.status = 'checked-out';
    visitor.checkOutAt = new Date().toISOString();
    addActivity(data, 'check-out', `${visitor.visitorName} checked out`, visitor.id);
    changed = true;
  });
  return { success: changed, message: changed ? 'Visitor checked out successfully.' : 'This visitor is not currently checked in.' };
}

function cancelVisitor(hospitalId, visitorId) {
  let changed = false;
  mutate(hospitalId, (data) => {
    const visitor = data.visitors.find((item) => item.id === visitorId);
    if (!visitor || visitor.status !== 'scheduled') return;
    visitor.status = 'cancelled';
    addActivity(data, 'cancelled', `${visitor.visitorName} visit was cancelled`, visitor.id);
    changed = true;
  });
  return { success: changed, message: changed ? 'Scheduled visit cancelled.' : 'Only scheduled visits can be cancelled.' };
}

function getVisitor(hospitalId, visitorId) {
  return getHospitalData(hospitalId)?.visitors.find((item) => item.id === visitorId) || null;
}

  HVMS.validateVisitor = validateVisitor;
  HVMS.registerVisitor = registerVisitor;
  HVMS.checkInVisitor = checkInVisitor;
  HVMS.checkOutVisitor = checkOutVisitor;
  HVMS.cancelVisitor = cancelVisitor;
  HVMS.getVisitor = getVisitor;

})(window.HVMS = window.HVMS || {});
