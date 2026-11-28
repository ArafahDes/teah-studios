export const MAX_SLOTS = 4;
export const STORE_KEY = 'bespoke-slots:v1';

export function monthKey(date = new Date()) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  return `${y}-${m}`;
}

export function emptyStore() {
  return { months: {}, stats: {} };
}

export function normalizeStore(raw) {
  if (!raw || typeof raw !== 'object') return emptyStore();
  return {
    months: raw.months && typeof raw.months === 'object' ? raw.months : {},
    stats: raw.stats && typeof raw.stats === 'object' ? raw.stats : {},
  };
}

export function lagosDay(input = new Date()) {
  const date = input instanceof Date ? input : new Date(input);
  if (Number.isNaN(date.getTime())) return '';
  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Africa/Lagos',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(date);
  const get = (type) => parts.find((part) => part.type === type)?.value || '';
  return `${get('year')}-${get('month')}-${get('day')}`;
}

export function recordEvent(store, event) {
  if (event !== 'visit' && event !== 'whatsapp') return null;
  if (!store.stats || typeof store.stats !== 'object') store.stats = {};
  const day = lagosDay();
  if (!store.stats[day]) store.stats[day] = { visits: 0, whatsapp: 0 };
  store.stats[day][event === 'whatsapp' ? 'whatsapp' : 'visits'] += 1;
  return { day, ...store.stats[day] };
}

export function studioOverview(store) {
  const today = lagosDay();
  const [y, m, d] = today.split('-').map(Number);
  const week = [];
  for (let i = 6; i >= 0; i -= 1) {
    const dt = new Date(Date.UTC(y, m - 1, d - i));
    const key = dt.toISOString().slice(0, 10);
    const row = store.stats?.[key] || {};
    week.push({
      day: key,
      label: dt.toLocaleDateString('en-GB', { weekday: 'short', timeZone: 'UTC' }),
      visits: Number(row.visits) || 0,
      whatsapp: Number(row.whatsapp) || 0,
    });
  }
  const slots = adminMonthDetail(store);
  const claims = store.months?.[slots.month]?.claims || [];
  const todayRow = store.stats?.[today] || {};
  return {
    ok: true,
    today,
    visits: Number(todayRow.visits) || 0,
    whatsapp: Number(todayRow.whatsapp) || 0,
    sales: 0,
    revenue: 0,
    claimsToday: claims.filter((claim) => claim.at && lagosDay(claim.at) === today).length,
    week,
    slots,
  };
}

export function monthState(store, key = monthKey()) {
  const entry = store.months[key] || { claims: [] };
  const claimed = entry.claims.length;
  const remaining = Math.max(0, MAX_SLOTS - claimed);
  return {
    month: key,
    max: MAX_SLOTS,
    claimed,
    remaining,
    full: claimed >= MAX_SLOTS,
    message:
      claimed >= MAX_SLOTS
        ? 'Slots occupied for the month'
        : remaining === 1
          ? '1 slot left this month'
          : `${remaining} slots left this month`,
  };
}

/** Apply a claim. Mutates store. Returns { status, body }. */
export function claimSlot(store, clientIdRaw) {
  const clientId = String(clientIdRaw || '').trim().slice(0, 120);
  const key = monthKey();
  if (!store.months[key]) store.months[key] = { claims: [] };

  const entry = store.months[key];
  if (entry.claims.length >= MAX_SLOTS) {
    return {
      status: 409,
      body: {
        ok: false,
        error: 'full',
        ...monthState(store, key),
      },
    };
  }

  if (clientId && entry.claims.some((c) => c.clientId === clientId)) {
    return {
      status: 200,
      body: {
        ok: true,
        alreadyClaimed: true,
        ...monthState(store, key),
      },
    };
  }

  entry.claims.push({
    clientId: clientId || null,
    at: new Date().toISOString(),
  });

  return {
    status: 201,
    body: {
      ok: true,
      alreadyClaimed: false,
      ...monthState(store, key),
    },
  };
}

export function adminMonthDetail(store, key = monthKey()) {
  const entry = store.months[key] || { claims: [] };
  return {
    ...monthState(store, key),
    claims: entry.claims.map((c, i) => ({
      index: i + 1,
      clientId: c.clientId || null,
      at: c.at || null,
    })),
  };
}

/** Clear claims for a month. Mutates store. */
export function clearMonth(store, key = monthKey()) {
  store.months[key] = { claims: [] };
  return adminMonthDetail(store, key);
}
