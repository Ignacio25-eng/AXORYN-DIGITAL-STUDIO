async function digest(value) {
  return crypto.subtle.digest('SHA-256', new TextEncoder().encode(value));
}

export default {
  async fetch(request, env) {
    if (new URL(request.url).pathname !== '/contact') return new Response(null, { status: 404 });
    if (request.method !== 'POST') return new Response(null, { status: 405 });
    const authorization = request.headers.get('Authorization');
    if (!env.CONTACT_DELIVERY_SECRET || !authorization) return new Response(null, { status: 401 });

    const [actual, expected] = await Promise.all([
      digest(authorization),
      digest('Bearer ' + env.CONTACT_DELIVERY_SECRET)
    ]);
    if (!crypto.subtle.timingSafeEqual(actual, expected)) return new Response(null, { status: 401 });

    try {
      const { name, email, type, message, requestId } = await request.json();
      if (!/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(requestId || '')) return new Response(null, { status: 400 });
      const result = await env.CONTACT_INBOX.prepare(
        'INSERT INTO contact_messages (name, email, project_type, message, request_id) VALUES (?, ?, ?, ?, ?) ON CONFLICT(request_id) DO NOTHING'
      ).bind(name, email, type, message, requestId).run();
      if (!result.success) return new Response(null, { status: 503 });
      const saved = await env.CONTACT_INBOX.prepare('SELECT name, email, project_type, message FROM contact_messages WHERE request_id = ?').bind(requestId).first();
      if (!saved || saved.name !== name || saved.email !== email || saved.project_type !== type || saved.message !== message) return new Response(null, { status: 409 });
      return Response.json({ success: true });
    } catch {
      return new Response(null, { status: 503 });
    }
  },
  async scheduled(_event, env) {
    await notifyPending(env);
  }
};

function notificationBody(row, from, fullEmailFrom) {
  const subject = 'Nueva consulta en Axoryn';
  const notice = `Nueva consulta #${row.id}`;
  const email = { from, to: ['contacto@axoryn.es'], subject };
  // Keep the original payload for older enquiries, including in-flight retries.
  if (!(row.received_at_epoch >= fullEmailFrom)) {
    return { ...email, text: `${notice}. Accede al panel privado de Cloudflare D1 para consultarla.` };
  }

  email.text = [
    notice,
    '',
    `Nombre: ${row.name}`,
    `Correo: ${row.email}`,
    `Tipo de proyecto: ${row.project_type}`,
    '',
    'Mensaje:',
    row.message
  ].join('\n');
  if (/^[a-z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-z0-9-]+(?:\.[a-z0-9-]+)+$/i.test(row.email)) {
    email.reply_to = row.email;
  }
  return email;
}

// Durable notification queue in D1.
export async function notifyPending(env) {
  if (!env.RESEND_API_KEY || !env.NOTIFY_FROM) throw new Error('Notification service not configured');
  const db = env.CONTACT_INBOX;
  const now = Math.floor(Date.now()/1000);
  const cutoff = env.FULL_CONTACT_EMAIL_FROM;
  const fullEmailFrom = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}Z$/.test(cutoff)
    ? Date.parse(cutoff) / 1000
    : Infinity;
  await db.prepare("UPDATE contact_messages SET notification_state='failed' WHERE notification_state='pending' AND request_id IS NOT NULL AND lease_until <= ? AND (notification_attempts >= 8 OR (first_attempt_at IS NOT NULL AND first_attempt_at <= ?))").bind(now, now-23*3600).run();
  const {results} = await db.prepare("SELECT id, request_id, name, email, project_type, message, unixepoch(received_at) AS received_at_epoch FROM contact_messages WHERE notification_state='pending' AND request_id IS NOT NULL AND notification_attempts < 8 AND next_attempt_at <= ? AND lease_until <= ? ORDER BY id LIMIT 5").bind(now,now).all();
  for (const row of results) {
    const claim = await db.prepare("UPDATE contact_messages SET notification_attempts=notification_attempts+1, first_attempt_at=COALESCE(first_attempt_at, ?), lease_until=? WHERE id=? AND notification_state='pending' AND notification_attempts < 8 AND next_attempt_at <= ? AND lease_until <= ? AND (first_attempt_at IS NULL OR first_attempt_at > ?) RETURNING notification_attempts").bind(now,now+120,row.id,now,now,now-23*3600).first();
    if (!claim) continue;
    let accepted=false;
    try {
      const response=await fetch('https://api.resend.com/emails',{
        method:'POST',
        headers:{Authorization:'Bearer '+env.RESEND_API_KEY,'Content-Type':'application/json','Idempotency-Key':'axoryn-contact/'+row.request_id},
        body:JSON.stringify(notificationBody(row, env.NOTIFY_FROM, fullEmailFrom)),
        signal:AbortSignal.timeout(8000)
      });
      accepted=response.ok;
    } catch { /* Leave durable record for retry. */ }
    if (accepted) {
      await db.prepare("UPDATE contact_messages SET notification_state='sent', lease_until=0 WHERE id=? AND notification_attempts=?").bind(row.id,claim.notification_attempts).run();
    } else {
      await db.prepare("UPDATE contact_messages SET notification_state=CASE WHEN notification_attempts>=8 THEN 'failed' ELSE 'pending' END, next_attempt_at=?, lease_until=0 WHERE id=? AND notification_attempts=?").bind(now+Math.min(3600,60*2**claim.notification_attempts),row.id,claim.notification_attempts).run();
    }
  }
}
