/* Analytics adapter: disabled until a real GA4 ID and consent UI are configured.
 * No cookies, storage, network requests or personal data collected by this file.
 * Integrator must call AxorynAnalytics.enable only after affirmative consent
 * and after configuring GA4 with automatic enhanced form/link measurement disabled.
 */
(() => {
  let enabled = false;
  const allowed = new Set(['generate_lead','whatsapp_click','email_click','project_view','project_external_click','contact_cta']);
  function track(name) {
    if (!enabled || !allowed.has(name) || typeof window.gtag !== 'function') return;
    window.gtag('event', name);
  }
  window.AxorynAnalytics = Object.freeze({
    enable() { enabled = true; },
    disable() { enabled = false; }
  });
  document.addEventListener('click', e => {
    const a = e.target.closest?.('a[href]');
    if (!a) return;
    const href = a.getAttribute('href');
    if (/^https:\/\/wa\.me\//.test(href)) track('whatsapp_click');
    else if (href.startsWith('mailto:')) track('email_click');
    else if (href.startsWith('casos/')) track('project_view');
    else if (a.classList.contains('live')) track('project_external_click');
    else if (href === '#contacto') track('contact_cta');
  });
  window.addEventListener('axoryn:conversion', e => track(e.detail?.name));
})();