// Обычный скрипт (не модуль): работает, даже если модули не загрузились.
(function () {
  let box;
  window.showError = function (msg) {
    if (!box) { box = document.createElement('pre'); box.id = 'err'; document.body.appendChild(box); }
    box.textContent += msg + '\n\n';
  };
  addEventListener('error', e => {
    if (e.message) showError(e.message + '\n' + e.filename + ':' + e.lineno);
    else if (e.target && (e.target.src || e.target.href)) showError('Не загрузился файл: ' + (e.target.src || e.target.href));
  }, true);
  addEventListener('unhandledrejection', e => showError(String((e.reason && e.reason.stack) || e.reason)));
  const original = console.error;
  console.error = function (...a) { showError(a.join(' ')); original.apply(console, a); };
})();
