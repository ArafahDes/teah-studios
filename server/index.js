import express from 'express';
import cors from 'cors';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import {
  adminMonthDetail,
  claimSlot,
  clearMonth,
  emptyStore,
  monthKey,
  monthState,
  normalizeStore,
  recordEvent,
  studioOverview,
} from '../shared/bespokeSlots.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DATA_DIR = path.join(__dirname, 'data');
const DATA_FILE = path.join(DATA_DIR, 'bespoke-slots.json');
const PORT = Number(process.env.PORT) || 8787;
const ADMIN_PASSWORD = String(process.env.ADMIN_PASSWORD || 'teah-admin').trim();

function ensureStore() {
  if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
  if (!fs.existsSync(DATA_FILE)) {
    fs.writeFileSync(DATA_FILE, JSON.stringify(emptyStore(), null, 2));
  }
}

function readStore() {
  ensureStore();
  try {
    const raw = JSON.parse(fs.readFileSync(DATA_FILE, 'utf8'));
    return normalizeStore(raw);
  } catch {
    return emptyStore();
  }
}

function writeStore(store) {
  ensureStore();
  fs.writeFileSync(DATA_FILE, JSON.stringify(store, null, 2));
}

function requireAdmin(req, res) {
  const provided = String(
    req.headers['x-admin-password'] ||
      String(req.headers.authorization || '').replace(/^Bearer\s+/i, '') ||
      '',
  ).trim();
  if (!provided || provided !== ADMIN_PASSWORD) {
    res.status(401).json({ ok: false, error: 'unauthorized' });
    return false;
  }
  return true;
}

const app = express();
app.use(cors({ allowedHeaders: ['content-type', 'x-admin-password'] }));
app.use(express.json());

app.get('/api/health', (_req, res) => {
  res.json({ ok: true, runtime: 'node-express' });
});

app.get('/api/bespoke-slots', (_req, res) => {
  res.json(monthState(readStore()));
});

app.post('/api/bespoke-slots/claim', (req, res) => {
  const store = readStore();
  const result = claimSlot(store, req.body?.clientId);
  if (result.status === 201) writeStore(store);
  res.status(result.status).json(result.body);
});

app.post('/api/visit', (req, res) => {
  const store = readStore();
  const recorded = recordEvent(store, String(req.body?.event || ''));
  if (!recorded) {
    return res.status(400).json({ ok: false, error: 'bad_request' });
  }
  writeStore(store);
  res.json({ ok: true, ...recorded });
});

app.post('/api/track', (req, res) => {
  const store = readStore();
  const recorded = recordEvent(store, String(req.body?.event || ''));
  if (!recorded) {
    return res.status(400).json({ ok: false, error: 'bad_request' });
  }
  writeStore(store);
  res.json({ ok: true, ...recorded });
});

app.get('/api/admin/overview', (req, res) => {
  if (!requireAdmin(req, res)) return;
  res.json(studioOverview(readStore()));
});

app.get('/api/admin/slots', (req, res) => {
  if (!requireAdmin(req, res)) return;
  res.json(adminMonthDetail(readStore()));
});

app.post('/api/admin/slots', (req, res) => {
  if (!requireAdmin(req, res)) return;
  const action = String(req.body?.action || '').trim();
  if (action !== 'clear') {
    return res.status(400).json({
      ok: false,
      error: 'bad_request',
      message: 'Supported action: clear',
    });
  }
  const store = readStore();
  const key = req.body?.month ? String(req.body.month).slice(0, 7) : monthKey();
  const detail = clearMonth(store, key);
  writeStore(store);
  res.json({ ok: true, ...detail });
});

app.listen(PORT, () => {
  ensureStore();
  console.log(`TEÁH slots API on http://localhost:${PORT}`);
});
