/* config.js — readable browser script; shares exports through window.HVMS. */
(function (HVMS) {
  'use strict';

const APP_NAME = 'Hospital Visitor Management System';
const STORAGE_KEYS = {
  accounts: 'hvms:hospitals',
  rememberedId: 'hvms:remembered-hospital',
  session: 'hvms:session-hospital'
};

const DEFAULT_SETTINGS = {
  visitingStart: '08:00',
  visitingEnd: '20:00',
  maxVisitorsPerPatient: 2,
  defaultVisitDuration: 120
};

const DEMO_HOSPITALS = [
  { id: 'HOSP001', name: 'CityCare Hospital', password: 'Hospital@123', contact: '+91 98765 10001' },
  { id: 'HOSP002', name: 'MedLife Hospital', password: 'Hospital@123', contact: '+91 98765 10002' },
  { id: 'HOSP003', name: 'Royal Health Hospital', password: 'Hospital@123', contact: '+91 98765 10003' }
];

const NAV_ITEMS = [
  { id: 'dashboard', label: 'Dashboard', icon: '▦', group: 'Overview' },
  { id: 'register', label: 'Register Visitor', icon: '＋', group: 'Visitor management' },
  { id: 'visitors', label: 'All Visitors', icon: '♙', group: 'Visitor management' },
  { id: 'active', label: 'Active Visitors', icon: '◉', group: 'Visitor management' },
  { id: 'history', label: 'Visitor History', icon: '◷', group: 'Visitor management' },
  { id: 'patients', label: 'Patient Directory', icon: '✚', group: 'Hospital records' },
  { id: 'settings', label: 'Settings', icon: '⚙', group: 'Hospital records' }
];

  HVMS.APP_NAME = APP_NAME;
  HVMS.STORAGE_KEYS = STORAGE_KEYS;
  HVMS.DEFAULT_SETTINGS = DEFAULT_SETTINGS;
  HVMS.DEMO_HOSPITALS = DEMO_HOSPITALS;
  HVMS.NAV_ITEMS = NAV_ITEMS;

})(window.HVMS = window.HVMS || {});
