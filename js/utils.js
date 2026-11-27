/* utils.js — readable browser script; shares exports through window.HVMS. */
(function (HVMS) {
  'use strict';

function escapeHTML(value = '') {
  return String(value).replace(/[&<>"']/g, (character) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  })[character]);
}

function formatDate(dateString) {
  if (!dateString) return '—';
  const date = new Date(`${dateString}T00:00:00`);
  return Number.isNaN(date.getTime()) ? '—' : new Intl.DateTimeFormat('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }).format(date);
}

function formatDateTime(value) {
  if (!value) return '—';
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? '—' : new Intl.DateTimeFormat('en-IN', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' }).format(date);
}

function formatTime(value) {
  if (!value) return '—';
  const [hour, minute] = value.split(':').map(Number);
  const date = new Date();
  date.setHours(hour || 0, minute || 0, 0, 0);
  return new Intl.DateTimeFormat('en-IN', { hour: '2-digit', minute: '2-digit' }).format(date);
}

function formatDuration(milliseconds) {
  if (!Number.isFinite(milliseconds) || milliseconds < 0) return '—';
  const minutes = Math.floor(milliseconds / 60000);
  const hours = Math.floor(minutes / 60);
  const remainingMinutes = minutes % 60;
  return hours ? `${hours}h ${remainingMinutes}m` : `${remainingMinutes}m`;
}

function localDate(date = new Date()) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
}

function localTime(date = new Date()) {
  return `${String(date.getHours()).padStart(2, '0')}:${String(date.getMinutes()).padStart(2, '0')}`;
}

function combineLocalDateTime(dateString, timeString) {
  return new Date(`${dateString}T${timeString}:00`);
}

function isTimeWithin(time, start, end) {
  return time >= start && time <= end;
}

function statusForVisitor(visitor) {
  if (visitor.status === 'checked-in') {
    const deadline = combineLocalDateTime(visitor.visitDate, visitor.departureTime);
    return deadline.getTime() < Date.now() ? 'overdue' : 'checked-in';
  }
  if (visitor.status === 'scheduled') {
    const deadline = combineLocalDateTime(visitor.visitDate, visitor.departureTime);
    return deadline.getTime() < Date.now() ? 'expired' : 'scheduled';
  }
  return visitor.status;
}

function statusLabel(status) {
  const labels = { 'checked-in': 'Checked In', 'checked-out': 'Checked Out', overdue: 'Overdue', scheduled: 'Scheduled', cancelled: 'Cancelled', expired: 'Expired' };
  return labels[status] || status;
}

  HVMS.escapeHTML = escapeHTML;
  HVMS.formatDate = formatDate;
  HVMS.formatDateTime = formatDateTime;
  HVMS.formatTime = formatTime;
  HVMS.formatDuration = formatDuration;
  HVMS.localDate = localDate;
  HVMS.localTime = localTime;
  HVMS.combineLocalDateTime = combineLocalDateTime;
  HVMS.isTimeWithin = isTimeWithin;
  HVMS.statusForVisitor = statusForVisitor;
  HVMS.statusLabel = statusLabel;

})(window.HVMS = window.HVMS || {});
