(() => {
  const form = document.getElementById('form-contacto');
  const endpoint = form.dataset.endpoint;
  const sitekey = form.dataset.sitekey;
  const status = document.getElementById('contacto-status');
  const widget = document.getElementById('contacto-turnstile');
  const button = form.querySelector('button[type="submit"]');
  let widgetId;
  let token = '';
  let sending = false;
  let previousPayload = '';
  let requestId = '';

  function showError(message) {
    status.classList.remove('ok');
    status.classList.add('error');
    status.textContent = message;
  }

  function clearToken() {
    token = '';
    button.disabled = true;
  }

  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    if (sending || !token || !form.reportValidity()) return;
    const fields = new FormData(form);
    if (fields.get('_honey')) return;
    const payload = { Nombre: fields.get('nombre'), Email: fields.get('email'), 'Qué necesita': fields.get('tipo'), Mensaje: fields.get('mensaje') };
    const fingerprint = JSON.stringify(payload);
    if (fingerprint !== previousPayload || !requestId) {
      requestId = crypto.randomUUID();
      previousPayload = fingerprint;
    }
    sending = true;
    form.setAttribute('aria-busy', 'true');
    button.disabled = true;
    button.textContent = 'Enviando…';

    try {
      const response = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: AbortSignal.timeout(10000),
        body: JSON.stringify({
          ...payload, requestId, token
        })
      });
      if (!response.ok || (await response.json()).success !== true) throw new Error();
      form.reset();
      previousPayload = '';
      requestId = '';
      status.classList.remove('error');
      status.classList.add('ok');
      status.textContent = '¡Gracias! Tu mensaje me ha llegado. Te respondo en un plazo máximo de 48 horas laborables.';
      window.dispatchEvent(new CustomEvent('axoryn:conversion', { detail: { name: 'generate_lead' } }));
    } catch {
      showError('No se pudo confirmar el envío. Vuelve a verificarte e inténtalo o usa el correo o WhatsApp.');
    } finally {
      sending = false;
      form.removeAttribute('aria-busy');
      button.textContent = 'Enviar mensaje';
      clearToken();
      if (widgetId !== undefined) window.turnstile.reset(widgetId);
    }
  });

  if (!endpoint || !sitekey) {
    showError('El formulario aún no está disponible. Puedes contactar por correo o WhatsApp.');
    return;
  }

  function verificationError() {
    clearToken();
    showError('No se pudo cargar la verificación. Recarga la página o usa el correo o WhatsApp.');
  }

  const renderWidget = () => {
    try {
      widgetId = window.turnstile.render(widget, {
        sitekey,
        action: 'contact',
        size: 'flexible',
        callback(value) {
          token = value;
          button.disabled = sending;
        },
        'expired-callback': clearToken,
        'timeout-callback': clearToken,
        'error-callback': verificationError
      });
    } catch {
      verificationError();
    }
  };

  if (typeof window.turnstile?.render === 'function') {
    renderWidget();
  } else {
    window.axorynTurnstileLoaded = renderWidget;
    const script = document.createElement('script');
    script.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit&onload=axorynTurnstileLoaded';
    script.onerror = verificationError;
    document.head.append(script);
  }
})();
