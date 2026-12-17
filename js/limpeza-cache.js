(() => {
  document.getElementById('static-mode-notice')?.remove();
  if (!('serviceWorker' in navigator)) return;
  const target = new URL('service-worker.js', document.baseURI).href;
  navigator.serviceWorker.getRegistrations().then(async regs => {
    for (const r of regs) {
      if ((r.active?.scriptURL || r.waiting?.scriptURL || r.installing?.scriptURL) === target) await r.unregister();
    }
  }).catch(() => {});
})();
