/* ui.js — readable browser script; shares exports through window.HVMS. */
(function (HVMS) {
  'use strict';

// Small shared UI helpers used by the application controller.
function showToast(message, type = 'success') {
  const host = document.getElementById('toastHost');
  if (!host) return;
  const toast = document.createElement('div');
  toast.className = `toast toast-${type}`;
  toast.textContent = message;
  host.append(toast);
  requestAnimationFrame(() => toast.classList.add('visible'));
  window.setTimeout(() => {
    toast.classList.remove('visible');
    window.setTimeout(() => toast.remove(), 250);
  }, 3200);
}



function confirmAction(message) {
  return window.confirm(message);
}

  HVMS.showToast = showToast;
  HVMS.confirmAction = confirmAction;

})(window.HVMS = window.HVMS || {});
