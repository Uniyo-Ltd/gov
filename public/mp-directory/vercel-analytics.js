(() => {
  if (!location.hostname.endsWith('.vercel.app') || window.top !== window) return;

  window.va = window.va || function (...args) {
    (window.vaq = window.vaq || []).push(args);
  };
  window.va('beforeSend', (event) => {
    const url = new URL(event.url, location.href);
    url.search = '';
    url.hash = '';
    return { ...event, url: url.toString() };
  });

  const script = document.createElement('script');
  script.defer = true;
  script.src = '/_vercel/insights/script.js';
  document.head.appendChild(script);
})();
