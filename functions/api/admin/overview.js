import { studioOverview } from '../../../shared/bespokeSlots.js';
import {
  adminCorsHeaders,
  authErrorResponse,
  requireAdmin,
} from '../../_lib/auth.js';
import { json, kvMissingResponse, readStore } from '../../_lib/store.js';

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
    return json(studioOverview(store), 200, adminCorsHeaders(context.request));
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
