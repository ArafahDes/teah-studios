const API_BASE = import.meta.env.VITE_API_URL || '';
const STORAGE_KEY = 'teah-admin-password';

export function getAdminPassword() {
  try {
    return sessionStorage.getItem(STORAGE_KEY) || '';
  } catch {
    return '';
  }
}

export function setAdminPassword(password) {
  try {
    if (password) sessionStorage.setItem(STORAGE_KEY, password);
    else sessionStorage.removeItem(STORAGE_KEY);
  } catch {
    /* ignore */
  }
}

export function clearAdminPassword() {
  setAdminPassword('');
}

async function adminFetch(path, { method = 'GET', password, body } = {}) {
  const res = await fetch(`${API_BASE}${path}`, {
    method,
    headers: {
      'content-type': 'application/json',
      'x-admin-password': password || getAdminPassword(),
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  const data = await res.json().catch(() => ({}));
  return { ok: res.ok, status: res.status, data };
}

export function fetchAdminOverview(password) {
  return adminFetch('/api/admin/overview', { password });
}

export function fetchAdminSlots(password) {
  return adminFetch('/api/admin/slots', { password });
}

export function clearAdminSlots(password, month) {
  return adminFetch('/api/admin/slots', {
    method: 'POST',
    password,
    body: { action: 'clear', month },
  });
}
