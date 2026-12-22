import { useEffect, useMemo, useState } from 'react';
import {
  clearAdminPassword,
  clearAdminSlots,
  fetchAdminOverview,
  getAdminPassword,
  setAdminPassword,
} from './api/admin.js';

const NOTES = [
  'Little bags, big business moves.',
  'Your creativity is paying off.',
  'Another day to build something beautiful.',
  'CEO mode: activated.',
  'Your little business is growing. Keep going!',
];

const CATALOGUE = [
  { name: 'TEÁH Hobo Crescent Bag', detail: 'Wine, Black, Bone, Cognac', state: 'Available' },
  { name: 'TEÁH Roxie', detail: 'New in · Roxie Red', state: 'Available' },
  { name: 'TEÁH Soleil', detail: 'New in · Soleil Mustard', state: 'Available' },
  { name: 'TEÁH Custom Hobo', detail: 'Made to order', state: 'Available' },
  { name: 'TEÁH East West Shoulder Bag', detail: 'Plum Dusk, Midnight Noir, Wild Muse, Dusk Rose', state: 'Back in stock' },
  { name: 'TEÁH Standard Tote', detail: 'Made to order', state: 'Available' },
];

function lagosNow() {
  return new Date();
}

function greeting() {
  const hour = Number(
    new Intl.DateTimeFormat('en-GB', {
      timeZone: 'Africa/Lagos',
      hour: 'numeric',
      hour12: false,
    }).format(lagosNow()),
  );
  if (hour < 12) return 'Good morning';
  if (hour < 17) return 'Good afternoon';
  return 'Good evening';
}

function prettyDate() {
  return new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Africa/Lagos',
    weekday: 'long',
    day: 'numeric',
    month: 'long',
  }).format(lagosNow());
}

function formatWhen(iso) {
  if (!iso) return '—';
  try {
    return new Date(iso).toLocaleString('en-GB', {
      timeZone: 'Africa/Lagos',
      dateStyle: 'medium',
      timeStyle: 'short',
    });
  } catch {
    return iso;
  }
}

function naira(value) {
  return `₦${Number(value || 0).toLocaleString('en-NG')}`;
}

export default function Admin() {
  const [password, setPassword] = useState('');
  const [authed, setAuthed] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [overview, setOverview] = useState(null);
  const [page, setPage] = useState('today');

  const note = useMemo(() => NOTES[new Date().getDate() % NOTES.length], []);
  const alerts = CATALOGUE.filter((item) => item.state === 'Sold out');

  useEffect(() => {
    const saved = getAdminPassword();
    if (!saved) return;
    setPassword(saved);
    void load(saved);
  }, []);

  async function load(pass = password) {
    setBusy(true);
    setError('');
    try {
      const { ok, status, data } = await fetchAdminOverview(pass);
      if (status === 401) {
        clearAdminPassword();
        setAuthed(false);
        setOverview(null);
        setError('That password does not match.');
        return;
      }
      if (!ok) {
        setError(data.message || 'Could not open the studio dashboard.');
        return;
      }
      setAdminPassword(pass);
      setAuthed(true);
      setOverview(data);
    } catch {
      setError('Could not reach the studio dashboard.');
    } finally {
      setBusy(false);
    }
  }

  async function onLogin(event) {
    event.preventDefault();
    await load(password.trim());
  }

  async function onClear() {
    const month = overview?.slots?.month;
    if (!month) return;
    const confirmed = window.confirm(
      `Clear all Bespoke Season claims for ${month}? This cannot be undone.`,
    );
    if (!confirmed) return;
    setBusy(true);
    setError('');
    try {
      const { ok, status, data } = await clearAdminSlots(password, month);
      if (status === 401) {
        clearAdminPassword();
        setAuthed(false);
        setOverview(null);
        setError('Sign in again to continue.');
        return;
      }
      if (!ok) {
        setError(data.message || 'Could not clear the slots.');
        return;
      }
      await load(password);
    } catch {
      setError('Could not clear the slots.');
    } finally {
      setBusy(false);
    }
  }

  function onLogout() {
    clearAdminPassword();
    setAuthed(false);
    setOverview(null);
    setPassword('');
    setError('');
    setPage('today');
  }

  if (!authed) {
    return (
      <div className="hq-gate">
        <form className="hq-gate-card" onSubmit={onLogin}>
          <p className="hq-mark">TEÁH STUDIOS</p>
          <h1>Hey, Teáh! 💗</h1>
          <p className="hq-lead">
            A private door into your little business headquarters.
          </p>
          <label>
            <span>Password</span>
            <input
              type="password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              autoComplete="current-password"
              required
            />
          </label>
          <button type="submit" disabled={busy || !password.trim()}>
            {busy ? 'Opening…' : 'Enter the studio'}
          </button>
          {error && <p className="hq-error">{error}</p>}
        </form>
      </div>
    );
  }

  const slots = overview?.slots || {};
  const week = overview?.week || [];
  const weekVisits = week.reduce((sum, day) => sum + (day.visits || 0), 0);
  const weekWhatsapp = week.reduce((sum, day) => sum + (day.whatsapp || 0), 0);
  const peak = Math.max(1, ...week.map((day) => Math.max(day.visits, day.whatsapp)));

  return (
    <div className="hq">
      <aside className="hq-side">
        <div>
          <p className="hq-mark">TEÁH STUDIOS</p>
          <p className="hq-side-note">Little headquarters</p>
        </div>
        <nav className="hq-nav">
          <NavButton id="today" page={page} setPage={setPage} label="Today" icon="♡" />
          <NavButton id="slots" page={page} setPage={setPage} label="Slots" icon="✿" />
          <NavButton id="inventory" page={page} setPage={setPage} label="Inventory" icon="👜" />
        </nav>
        <button type="button" className="hq-quiet" onClick={onLogout}>
          Sign out
        </button>
      </aside>

      <main className="hq-main">
        {page === 'today' && (
          <>
            <header className="hq-hello">
              <p className="hq-date">
                {greeting()}, Teáh · {prettyDate()}
              </p>
              <h1>Hey, Teáh! 💗</h1>
              <p className="hq-lead">
                Welcome to your little business headquarters. Here’s what’s happening at TEÁH STUDIOS today.
              </p>
              <p className="hq-sub">Let’s see how your little business is doing today.</p>
            </header>

            <section className="hq-cards">
              <Metric
                label="Visitors"
                value={weekVisits}
                hint={`${overview?.visits ?? 0} today · ${weekVisits} this week`}
              />
              <Metric label="Sales" value={overview?.sales ?? 0} hint="No checkout recorded yet" />
              <Metric label="Revenue" value={naira(overview?.revenue)} hint="Nothing to add up yet" />
              <Metric
                label="WhatsApp enquiries"
                value={weekWhatsapp}
                hint={`${overview?.whatsapp ?? 0} today · ${weekWhatsapp} this week`}
              />
              <Metric
                label="Inventory alerts"
                value={alerts.length}
                hint={alerts.length ? alerts.map((item) => item.name.replace('TEÁH ', '')).join(', ') : 'All clear'}
                accent={alerts.length > 0}
              />
            </section>

            <section className="hq-grid">
              <article className="hq-panel">
                <div className="hq-panel-head">
                  <h2>This week</h2>
                  <p>The last 7 days. Empty days had no recorded visits.</p>
                </div>
                <div className="hq-bars">
                  {week.map((day) => (
                    <div key={day.day} className="hq-bar">
                      <div className="hq-bar-track">
                        <span style={barStyle(day.visits, peak)} />
                        <span className="hq-bar-alt" style={barStyle(day.whatsapp, peak)} />
                      </div>
                      <small>{day.visits || '·'}</small>
                      <small>{day.label}</small>
                    </div>
                  ))}
                </div>
                <p className="hq-legend">
                  <i /> Visits <i className="alt" /> WhatsApp
                </p>
              </article>

              <article className="hq-panel hq-note">
                <p className="hq-kicker">A note for you</p>
                <h2>{note}</h2>
                <div className="hq-slot-mini">
                  <div>
                    <strong>{slots.claimed ?? 0}</strong>
                    <span>of {slots.max ?? 4} bespoke slots claimed</span>
                  </div>
                  <div className="hq-progress">
                    <span style={{ width: `${((slots.claimed || 0) / (slots.max || 4)) * 100}%` }} />
                  </div>
                  <p>{slots.full ? 'Slots occupied for the month' : slots.message}</p>
                </div>
              </article>
            </section>
          </>
        )}

        {page === 'slots' && (
          <section className="hq-panel hq-stack">
            <div className="hq-panel-head">
              <h2>Bespoke Season</h2>
              <p>Month {slots.month}. {slots.message}</p>
            </div>
            <div className="hq-cards hq-cards-tight">
              <Metric label="Claimed" value={slots.claimed ?? 0} />
              <Metric label="Remaining" value={slots.remaining ?? 0} />
              <Metric label="Today" value={overview?.claimsToday ?? 0} hint="Claims since midnight" />
            </div>
            {(slots.claims || []).length === 0 ? (
              <p className="hq-empty">No slots claimed this month. The month is still open.</p>
            ) : (
              <table className="hq-table">
                <thead>
                  <tr>
                    <th>Slot</th>
                    <th>When</th>
                    <th>Browser</th>
                  </tr>
                </thead>
                <tbody>
                  {slots.claims.map((claim) => (
                    <tr key={`${claim.index}-${claim.at}`}>
                      <td>{claim.index}</td>
                      <td>{formatWhen(claim.at)}</td>
                      <td>{claim.clientId || 'Anonymous'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
            <div className="hq-actions">
              <button type="button" className="hq-ghost" onClick={() => load()} disabled={busy}>
                Refresh
              </button>
              <button type="button" onClick={onClear} disabled={busy || (slots.claimed ?? 0) === 0}>
                Clear month
              </button>
            </div>
          </section>
        )}

        {page === 'inventory' && (
          <section className="hq-panel hq-stack">
            <div className="hq-panel-head">
              <h2>Inventory</h2>
              <p>
                {alerts.length
                  ? `${alerts.length} piece needs a look before the next order.`
                  : 'Everything on the site is available.'}
              </p>
            </div>
            <table className="hq-table">
              <thead>
                <tr>
                  <th>Piece</th>
                  <th>Detail</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {CATALOGUE.map((item) => (
                  <tr key={item.name}>
                    <td>{item.name}</td>
                    <td>{item.detail}</td>
                    <td>
                      <span className={item.state === 'Sold out' ? 'hq-pill alert' : 'hq-pill'}>
                        {item.state}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </section>
        )}

        {error && <p className="hq-error">{error}</p>}
      </main>
    </div>
  );
}

function NavButton({ id, page, setPage, label, icon }) {
  return (
    <button
      type="button"
      className={page === id ? 'is-on' : undefined}
      onClick={() => setPage(id)}
    >
      <span aria-hidden="true">{icon}</span>
      {label}
    </button>
  );
}

function barStyle(value, peak) {
  if (!value) return { height: 0, minHeight: 0 };
  return { height: `${(value / peak) * 100}%`, minHeight: 14 };
}

function Metric({ label, value, hint, accent }) {
  return (
    <article className={accent ? 'hq-metric is-alert' : 'hq-metric'}>
      <p>{label}</p>
      <strong>{value}</strong>
      {hint && <small>{hint}</small>}
    </article>
  );
}
