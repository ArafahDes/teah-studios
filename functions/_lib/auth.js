import { corsHeaders, json } from './store.js';

export function adminCorsHeaders(request) {
  return {
    ...corsHeaders(request),
    'access-control-allow-headers': 'content-type, x-admin-password',
    'access-control-allow-methods': 'GET, POST, OPTIONS',
  };
}

export function requireAdmin(request, env) {
  const expected = String(env?.ADMIN_PASSWORD || '').trim();
  if (!expected) {
    const err = new Error(
      'ADMIN_PASSWORD is not set. Add it as a Pages secret: wrangler pages secret put ADMIN_PASSWORD',
    );
    err.code = 'NO_ADMIN_PASSWORD';
    throw err;
  }

  const provided = String(
    request.headers.get('x-admin-password') ||
      request.headers.get('authorization')?.replace(/^Bearer\s+/i, '') ||
      '',
  ).trim();

  if (!provided || provided !== expected) {
    const err = new Error('Unauthorized');
    err.code = 'UNAUTHORIZED';
    throw err;
  }
}

export function authErrorResponse(request, err) {
  if (err.code === 'UNAUTHORIZED') {
    return json(
      { ok: false, error: 'unauthorized' },
      401,
      adminCorsHeaders(request),
    );
  }
  if (err.code === 'NO_ADMIN_PASSWORD') {
    return json(
      { ok: false, error: 'admin_not_configured', message: err.message },
      503,
      adminCorsHeaders(request),
    );
  }
  return null;
}
