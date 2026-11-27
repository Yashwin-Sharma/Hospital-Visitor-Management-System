/* dashboard.js — readable browser script; shares exports through window.HVMS. */
(function (HVMS) {
  'use strict';

// Imported from utils.js
const { localDate, statusForVisitor } = HVMS;

function getDashboardStats(data) {
  const today = localDate();
  const visitors = data.visitors || [];
  return {
    totalToday: visitors.filter((visitor) => visitor.visitDate === today && !['cancelled'].includes(visitor.status)).length,
    inside: visitors.filter((visitor) => ['checked-in', 'overdue'].includes(statusForVisitor(visitor))).length,
    checkedOutToday: visitors.filter((visitor) => visitor.checkOutAt && localDate(new Date(visitor.checkOutAt)) === today).length,
    scheduledToday: visitors.filter((visitor) => visitor.visitDate === today && statusForVisitor(visitor) === 'scheduled').length
  };
}

function getRecentVisitors(data, limit = 6) {
  return [...(data.visitors || [])].sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt)).slice(0, limit);
}

function getActiveVisitors(data) {
  return (data.visitors || []).filter((visitor) => ['checked-in', 'overdue'].includes(statusForVisitor(visitor)));
}

  HVMS.getDashboardStats = getDashboardStats;
  HVMS.getRecentVisitors = getRecentVisitors;
  HVMS.getActiveVisitors = getActiveVisitors;

})(window.HVMS = window.HVMS || {});
