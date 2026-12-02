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
      const { name, email, type, message } = await request.json();
      const result = await env.CONTACT_INBOX.prepare(
        'INSERT INTO contact_messages (name, email, project_type, message) VALUES (?, ?, ?, ?)'
      ).bind(name, email, type, message).run();
      if (!result.success) return new Response(null, { status: 503 });
      return Response.json({ success: true });
    } catch {
      return new Response(null, { status: 503 });
    }
  }
};
