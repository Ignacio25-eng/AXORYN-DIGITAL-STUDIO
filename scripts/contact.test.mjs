import assert from 'node:assert/strict';
import { timingSafeEqual } from 'node:crypto';
import { test } from 'node:test';
import receiver from '../backend/contact-receiver.mjs';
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
