import assert from 'node:assert/strict';
import { timingSafeEqual } from 'node:crypto';
import { test } from 'node:test';
import { readFileSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import receiver, { notifyPending } from '../backend/contact-receiver.mjs';
import worker from '../backend/contact-worker.mjs';

test('el Worker solo entrega tokens válidos y confirma el almacenamiento', async (t) => {
  const origin = 'https://axoryn.es';
  const requestId = 'c47bf9ba-3316-41ec-80f3-4986bb1fa2af';
  const message = {
    Nombre: 'Prueba', Email: 'prueba@example.com', 'Qué necesita': 'Otro', Mensaje: 'Consulta ficticia'
  };
  const verified = { success: true, hostname: 'axoryn.es', action: 'contact' };
  let result = verified;
  t.mock.method(globalThis, 'fetch', async () => Response.json(result));
  const deliver = t.mock.fn(async () => Response.json({ success: true }));
  const env = {
    ALLOWED_ORIGINS: origin, TURNSTILE_SECRET: 'test-only',
    CONTACT_RECEIVER: { fetch: deliver }, CONTACT_DELIVERY_SECRET: 'test-only'
  };
  function submit(token, requestOrigin = origin) {
    return worker.fetch(new Request('https://worker.example', {
      method: 'POST',
      headers: { Origin: requestOrigin, 'Content-Type': 'application/json' },
      body: JSON.stringify({ ...message, token, requestId })
    }), env);
  }
  assert.equal((await submit('token', 'https://other.example')).status, 403);
  const preflight = await worker.fetch(new Request('https://worker.example', {
    method: 'OPTIONS',
    headers: { Origin: origin, 'Access-Control-Request-Method': 'POST' }
  }), env);
  assert.equal(preflight.status, 204);
  assert.equal(preflight.headers.get('Access-Control-Allow-Origin'), origin);
  assert.equal(preflight.headers.get('Cache-Control'), 'no-store');
  assert.equal(preflight.headers.get('X-Content-Type-Options'), 'nosniff');
  assert.equal((await submit()).status, 400);
  result = { success: false };
  assert.equal((await submit('invalid')).status, 403);
  result = { ...verified, action: 'other' };
  assert.equal((await submit('token')).status, 403);
  result = { ...verified, hostname: 'www.axoryn.es' };
  assert.equal((await submit('token')).status, 403);
  assert.equal(deliver.mock.callCount(), 0);
  result = verified;
  assert.equal((await submit('token')).status, 200);
  const forwarded = deliver.mock.calls[0].arguments[0];
  assert.equal(forwarded.headers.get('Authorization'), 'Bearer test-only');
  assert.deepEqual(await forwarded.json(), {
    name: 'Prueba', email: 'prueba@example.com', type: 'Otro', message: 'Consulta ficticia', requestId
  });
  result = { success: false, 'error-codes': ['timeout-or-duplicate'] };
  assert.equal((await submit('token')).status, 403);
  assert.equal(deliver.mock.callCount(), 1);
  result = verified;
  deliver.mock.mockImplementation(async () => new Response(null, { status: 503 }));
  assert.equal((await submit('fresh-token')).status, 502);
});

test('el receptor exige el secreto y confirma solo una inserción correcta', async (t) => {
  Object.defineProperty(crypto.subtle, 'timingSafeEqual', {
    configurable: true, value: (a, b) => timingSafeEqual(Buffer.from(a), Buffer.from(b))
  });
  t.after(() => { delete crypto.subtle.timingSafeEqual; });
  const run = t.mock.fn(async () => ({ success: true }));
  const saved = { name: 'Prueba', email: 'prueba@example.com', project_type: 'Otro', message: 'Consulta ficticia' };
  const bind = t.mock.fn(() => ({ run, first: async () => saved }));
  const env = { CONTACT_DELIVERY_SECRET: 'test-only', CONTACT_INBOX: { prepare: () => ({ bind }) } };
  function deliver(authorization) {
    return receiver.fetch(new Request('https://receiver/contact', {
      method: 'POST', headers: { Authorization: authorization },
      body: JSON.stringify({ name: 'Prueba', email: 'prueba@example.com', type: 'Otro', message: 'Consulta ficticia', requestId: 'c47bf9ba-3316-41ec-80f3-4986bb1fa2af' })
    }), env);
  }
  assert.equal((await deliver('Bearer incorrect')).status, 401);
  assert.equal(run.mock.callCount(), 0);
  assert.deepEqual(await (await deliver('Bearer test-only')).json(), { success: true });
  assert.deepEqual(bind.mock.calls[0].arguments, ['Prueba', 'prueba@example.com', 'Otro', 'Consulta ficticia', 'c47bf9ba-3316-41ec-80f3-4986bb1fa2af']);
  run.mock.mockImplementation(async () => ({ success: false }));
  assert.equal((await deliver('Bearer test-only')).status, 503);
});

test('las consultas nuevas llegan a Zimbra en texto plano y los reintentos conservan el correo', async (t) => {
  const db = new DatabaseSync(':memory:');
  t.after(() => db.close());
  for (const file of ['contact-inbox.sql', 'contact-inbox-migration.sql']) {
    db.exec(readFileSync(new URL('../backend/' + file, import.meta.url), 'utf8'));
  }
  const insert = db.prepare(
    'INSERT INTO contact_messages (name, email, project_type, message, received_at, request_id) VALUES (?, ?, ?, ?, ?, ?)'
  );
  insert.run('Anterior', 'anterior@example.com', 'Otro', 'Mensaje anterior', '2026-12-03 23:59:59', 'previous');
  const message = 'Primera línea\n<script>texto literal</script>';
  insert.run('María', 'maria+web@example.com', 'Otro', message, '2026-12-04 00:00:00', 'new');
  insert.run('Ana', 'ana,otro@example.com', 'Otro', 'Mensaje sin respuesta directa', '2026-12-04 00:01:00', 'unusual');

  const inbox = {
    prepare(sql) {
      const statement = db.prepare(sql);
      return {
        bind(...args) {
          return {
            run: async () => ({ success: !!statement.run(...args) }),
            first: async () => statement.get(...args),
            all: async () => ({ results: statement.all(...args) })
          };
        }
      };
    }
  };
  const notices = [];
  const resend = t.mock.method(globalThis, 'fetch', async (url, options) => {
    notices.push({ url, key: options.headers['Idempotency-Key'], body: JSON.parse(options.body) });
    return new Response(null, { status: notices.length === 2 ? 503 : 200 });
  });
  const env = {
    CONTACT_INBOX: inbox,
    FULL_CONTACT_EMAIL_FROM: '2026-12-04T00:00:00Z',
    NOTIFY_FROM: 'Axoryn <notificaciones@example.com>',
    RESEND_API_KEY: 'test-only'
  };
  await notifyPending(env);
  assert.deepEqual(notices[0].body, {
    from: env.NOTIFY_FROM,
    to: ['contacto@axoryn.es'],
    subject: 'Nueva consulta en Axoryn',
    text: 'Nueva consulta #1. Accede al panel privado de Cloudflare D1 para consultarla.'
  });
  assert.equal(notices[1].url, 'https://api.resend.com/emails');
  assert.equal(notices[1].key, 'axoryn-contact/new');
  assert.deepEqual(notices[1].body, {
    from: env.NOTIFY_FROM,
    to: ['contacto@axoryn.es'],
    subject: 'Nueva consulta en Axoryn',
    reply_to: 'maria+web@example.com',
    text: 'Nueva consulta #2\n\nNombre: María\nCorreo: maria+web@example.com\nTipo de proyecto: Otro\n\nMensaje:\n' + message
  });
  assert.match(notices[2].body.text, /Mensaje sin respuesta directa/);
  assert.equal('reply_to' in notices[2].body, false);
  assert.equal(db.prepare('SELECT notification_state FROM contact_messages WHERE id=2').get().notification_state, 'pending');

  db.exec('UPDATE contact_messages SET next_attempt_at=0 WHERE id=2');
  await notifyPending(env);
  assert.equal(resend.mock.callCount(), 4);
  assert.deepEqual(notices[3], notices[1]);
  assert.equal(db.prepare('SELECT notification_state FROM contact_messages WHERE id=2').get().notification_state, 'sent');

  insert.run('Sin activar', 'privado@example.com', 'Otro', 'Mensaje privado', '2026-12-05 00:00:00', 'disabled');
  await notifyPending({ ...env, FULL_CONTACT_EMAIL_FROM: undefined });
  assert.equal(notices[4].body.text, 'Nueva consulta #4. Accede al panel privado de Cloudflare D1 para consultarla.');
  assert.equal('reply_to' in notices[4].body, false);
});
