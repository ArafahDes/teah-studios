import {
  adminMonthDetail,
  clearMonth,
  monthKey,
} from '../../../shared/bespokeSlots.js';
import {
  adminCorsHeaders,
  authErrorResponse,
  requireAdmin,
} from '../../_lib/auth.js';
import {
  handleOptions,
  json,
  kvMissingResponse,
  readStore,
  writeStore,
} from '../../_lib/store.js';

export async function onRequestOptions(context) {
  return new Response(null, {
    status: 204,
    headers: adminCorsHeaders(context.request),
  });
}

export async function onRequestGet(context) {
  try {
    requireAdmin(context.request, context.env);
    const store = await readStore(context.env);
    const key = monthKey();
    return json(adminMonthDetail(store, key), 200, adminCorsHeaders(context.request));
  } catch (err) {
    const authRes = authErrorResponse(context.request, err);
    if (authRes) return authRes;
    if (err.code === 'NO_KV') return kvMissingResponse(context.request, err);
    return json(
      { ok: false, error: 'server_error', message: err.message },
      500,
      adminCorsHeaders(context.request),
    );
  }
}

export async function onRequestPost(context) {
  try {
    requireAdmin(context.request, context.env);
    const body = await context.request.json().catch(() => ({}));
    const action = String(body?.action || '').trim();

    if (action !== 'clear') {
      return json(
        { ok: false, error: 'bad_request', message: 'Supported action: clear' },
        400,
        adminCorsHeaders(context.request),
      );
    }

    const store = await readStore(context.env);
    const key = body?.month ? String(body.month).slice(0, 7) : monthKey();
    const detail = clearMonth(store, key);
    await writeStore(context.env, store);

    return json(
      { ok: true, ...detail },
      200,
      adminCorsHeaders(context.request),
    );
  } catch (err) {
    const authRes = authErrorResponse(context.request, err);
    if (authRes) return authRes;
    if (err.code === 'NO_KV') return kvMissingResponse(context.request, err);
    return json(
      { ok: false, error: 'server_error', message: err.message },
      500,
      adminCorsHeaders(context.request),
    );
  }
}
