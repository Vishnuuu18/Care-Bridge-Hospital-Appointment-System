(function () {
  if (window.__cb_toast_installed) return;
  window.__cb_toast_installed = true;

  function createToastEl() {
    const id = '__cb_toast';
    let el = document.getElementById(id);
    if (el) return el;
    el = document.createElement('div');
    el.id = id;
    Object.assign(el.style, {
      position: 'fixed',
      right: '16px',
      top: '16px',
      zIndex: 2147483647,
      minWidth: '180px',
      maxWidth: '420px',
      padding: '10px 14px',
      borderRadius: '6px',
      color: '#fff',
      fontFamily: 'Segoe UI, Roboto, Arial, sans-serif',
      boxShadow: '0 6px 18px rgba(0,0,0,0.12)',
      transition: 'transform 0.24s ease, opacity 0.24s ease',
      transform: 'translateY(-8px)',
      opacity: '0',
      pointerEvents: 'none',
    });
    document.body.appendChild(el);
    return el;
  }

  function showToast(message, opts) {
    opts = opts || {};
    // increased default duration to 5000ms
    const duration = typeof opts.duration === 'number' ? opts.duration : 5000;
    const success = typeof opts.success === 'boolean' ? opts.success : true;
    const el = createToastEl();
    el.textContent = String(message ?? '');
    el.style.background = success ? '#28a745' : '#d9534f';
    el.style.opacity = '1';
    el.style.transform = 'translateY(0)';
    clearTimeout(el.__cb_toast_timer);
    el.__cb_toast_timer = setTimeout(() => {
      el.style.opacity = '0';
      el.style.transform = 'translateY(-8px)';
    }, duration);
  }

  window.showToast = window.showToast || showToast;

  // Replace window.alert globally with toast-based notifier.
  const errorRegex = /error|failed|unable|not|incorrect|invalid|missing|no account|fail/i;
  window.alert = function (msg) {
    try {
      const text = String(msg ?? '');
      const isErr = errorRegex.test(text);
      showToast(text, { success: !isErr, duration: 5000 });
      console.warn('alert replaced by toast:', text);
    } catch (e) {
      console.warn('alert->toast failed', e);
    }
  };
})();