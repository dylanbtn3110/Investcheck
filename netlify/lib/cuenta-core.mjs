/* InvestCheck — cuentas de usuario (registro, inicio de sesión e historial en la nube).
   Lógica sin dependencias de Netlify: recibe el almacén por parámetro para poder probarla
   con un almacén en memoria (tests/cuenta.test.mjs). */
import { scrypt as scryptCb, randomBytes, timingSafeEqual, createHmac, createHash } from 'node:crypto';
import { promisify } from 'node:util';

const scrypt = promisify(scryptCb);

export const LIMITS = {
  nameMax: 60,
  emailMax: 254,
  passwordMin: 8,
  passwordMax: 128,
  historyMax: 20,
  apoyosMax: 50,
  maxFailed: 5,
  lockMinutes: 10,
  tokenDays: 7
};

const SCRYPT = { N: 16384, r: 8, p: 1, keylen: 64 };
const LEVELS = ['low', 'medium', 'high'];
const PERIODS = ['mensual', 'anual'];
const YN = ['si', 'no', 'nose', ''];

/* ---------- Validación ---------- */

export function normalizeEmail(email) {
  return String(email || '').trim().toLowerCase();
}

export function validateRegistration(data) {
  const d = data || {};
  const errors = {};
  const name = String(d.name || '').trim();
  const email = normalizeEmail(d.email);
  const password = String(d.password || '');
  if (name.length < 2) errors.name = 'Escribe tu nombre (al menos 2 letras).';
  else if (name.length > LIMITS.nameMax) errors.name = `Usa como máximo ${LIMITS.nameMax} caracteres.`;
  if (!email) errors.email = 'Escribe tu correo.';
  else if (email.length > LIMITS.emailMax || !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) errors.email = 'Revisa el correo: falta algo, por ejemplo la @.';
  if (password.length < LIMITS.passwordMin) errors.password = `La contraseña debe tener al menos ${LIMITS.passwordMin} caracteres.`;
  else if (password.length > LIMITS.passwordMax) errors.password = `Usa como máximo ${LIMITS.passwordMax} caracteres.`;
  else if (!/[A-Za-zÁÉÍÓÚÑáéíóúñ]/.test(password) || !/\d/.test(password)) errors.password = 'Combina letras y números.';
  if (d.acepta !== true) errors.acepta = 'Debes aceptar cómo usamos tus datos para crear la cuenta.';
  return errors;
}

/* ---------- Contraseñas ---------- */

export async function hashPassword(password) {
  const salt = randomBytes(16);
  const hash = await scrypt(String(password), salt, SCRYPT.keylen, { N: SCRYPT.N, r: SCRYPT.r, p: SCRYPT.p });
  return ['scrypt', SCRYPT.N, SCRYPT.r, SCRYPT.p, salt.toString('base64'), hash.toString('base64')].join('$');
}

export async function verifyPassword(password, stored) {
  const parts = String(stored || '').split('$');
  if (parts.length !== 6 || parts[0] !== 'scrypt') return false;
  const [, N, r, p, saltB64, hashB64] = parts;
  const expected = Buffer.from(hashB64, 'base64');
  const actual = await scrypt(String(password), Buffer.from(saltB64, 'base64'), expected.length, { N: Number(N), r: Number(r), p: Number(p) });
  return actual.length === expected.length && timingSafeEqual(actual, expected);
}

/* ---------- Tokens de sesión firmados (HMAC-SHA256) ---------- */

function b64url(buf) { return Buffer.from(buf).toString('base64url'); }

export function signToken(payload, secret) {
  const body = b64url(JSON.stringify(payload));
  const sig = b64url(createHmac('sha256', secret).update(body).digest());
  return `${body}.${sig}`;
}

export function verifyToken(token, secret, now = Date.now()) {
  const [body, sig] = String(token || '').split('.');
  if (!body || !sig) return null;
  const expected = createHmac('sha256', secret).update(body).digest();
  const given = Buffer.from(sig, 'base64url');
  if (given.length !== expected.length || !timingSafeEqual(given, expected)) return null;
  try {
    const payload = JSON.parse(Buffer.from(body, 'base64url').toString('utf8'));
    if (!payload || typeof payload.sub !== 'string' || !(payload.exp > now)) return null;
    return payload;
  } catch {
    return null;
  }
}

export function userKey(email) {
  return 'u_' + createHash('sha256').update(normalizeEmail(email)).digest('hex');
}

/* ---------- Historial: solo se guardan campos conocidos y con su tipo ---------- */

function str(v, max) { return typeof v === 'string' ? v.slice(0, max) : ''; }
function num(v, min, max) { return typeof v === 'number' && Number.isFinite(v) && v >= min && v <= max ? v : null; }

export function sanitizeEntry(e) {
  if (!e || typeof e !== 'object') return null;
  const id = num(e.id, 0, 9e15);
  const date = str(e.date, 40);
  if (id === null || !date || isNaN(Date.parse(date))) return null;
  const a = e.answers && typeof e.answers === 'object' ? e.answers : {};
  const answers = {
    amount: str(a.amount, 30), rate: str(a.rate, 30), period: PERIODS.includes(a.period) ? a.period : '',
    name: str(a.name, 80), ruc: /^\d{0,11}$/.test(String(a.ruc || '')) ? str(a.ruc, 11) : '',
    registered: YN.includes(a.registered) ? a.registered : '', pressure: YN.includes(a.pressure) ? a.pressure : '',
    referrals: YN.includes(a.referrals) ? a.referrals : '', guaranteed: YN.includes(a.guaranteed) ? a.guaranteed : '',
    contract: YN.includes(a.contract) ? a.contract : ''
  };
  return {
    id, date,
    level: LEVELS.includes(e.level) ? e.level : 'medium',
    count: num(e.count, 0, 6) ?? 0,
    total: 6,
    name: str(e.name, 80),
    amount: num(e.amount, 0, 1e12) ?? 0,
    rate: num(e.rate, 0, 1e6) ?? 0,
    period: PERIODS.includes(e.period) ? e.period : '',
    answers
  };
}

export function sanitizeHistory(list) {
  if (!Array.isArray(list)) return null;
  const seen = new Set();
  const out = [];
  for (const raw of list.slice(0, 100)) {
    const e = sanitizeEntry(raw);
    if (e && !seen.has(e.id)) { seen.add(e.id); out.push(e); }
  }
  out.sort((x, y) => Date.parse(y.date) - Date.parse(x.date));
  return out.slice(0, LIMITS.historyMax);
}

/* ---------- Servicio ---------- */

const GENERIC_LOGIN = 'Correo o contraseña incorrectos.';

function publicUser(u) {
  return { name: u.name, email: u.email, createdAt: u.createdAt };
}

export class AccountService {
  /**
   * @param {object} opts
   * @param {{get: Function, setJSON: Function, delete: Function}} opts.users  almacén de cuentas
   * @param {{get: Function, setJSON: Function}} opts.config  almacén de configuración (secreto)
   * @param {string} [opts.secret]  secreto fijo (variable de entorno); si falta, se genera y se guarda
   * @param {() => number} [opts.now]
   */
  constructor({ users, config, secret, now }) {
    this.users = users;
    this.config = config;
    this.fixedSecret = secret || '';
    this.now = now || (() => Date.now());
  }

  async secret() {
    if (this.fixedSecret) return this.fixedSecret;
    const saved = await this.config.get('auth-secret', { type: 'json' });
    if (saved && typeof saved.value === 'string' && saved.value.length >= 32) return saved.value;
    const value = randomBytes(48).toString('base64url');
    await this.config.setJSON('auth-secret', { value });
    return value;
  }

  async issue(user) {
    const now = this.now();
    const token = signToken({ sub: userKey(user.email), iat: now, exp: now + LIMITS.tokenDays * 864e5 }, await this.secret());
    return { token, user: publicUser(user) };
  }

  async register(data) {
    const errors = validateRegistration(data);
    if (Object.keys(errors).length) return { status: 400, body: { error: 'Revisa los datos del formulario.', fields: errors } };
    const email = normalizeEmail(data.email);
    const key = userKey(email);
    if (await this.users.get(key, { type: 'json' })) {
      return { status: 409, body: { error: 'Ya existe una cuenta con ese correo. Inicia sesión.', fields: { email: 'Ya existe una cuenta con ese correo.' } } };
    }
    const user = {
      name: String(data.name).trim(), email, password: await hashPassword(data.password),
      createdAt: new Date(this.now()).toISOString(), history: [], apoyos: [], failed: 0, lockedUntil: 0
    };
    await this.users.setJSON(key, user);
    return { status: 201, body: await this.issue(user) };
  }

  async login(data) {
    const email = normalizeEmail(data && data.email);
    const password = String((data && data.password) || '');
    if (!email || !password) return { status: 400, body: { error: 'Escribe tu correo y tu contraseña.' } };
    const key = userKey(email);
    const user = await this.users.get(key, { type: 'json' });
    if (!user) return { status: 401, body: { error: GENERIC_LOGIN } };
    const now = this.now();
    if (user.lockedUntil > now) {
      const min = Math.ceil((user.lockedUntil - now) / 60000);
      return { status: 429, body: { error: `Demasiados intentos. Espera ${min} min y vuelve a intentarlo.` } };
    }
    if (!(await verifyPassword(password, user.password))) {
      user.failed = (user.failed || 0) + 1;
      if (user.failed >= LIMITS.maxFailed) { user.failed = 0; user.lockedUntil = now + LIMITS.lockMinutes * 60000; }
      await this.users.setJSON(key, user);
      return { status: 401, body: { error: GENERIC_LOGIN } };
    }
    if (user.failed || user.lockedUntil) { user.failed = 0; user.lockedUntil = 0; await this.users.setJSON(key, user); }
    return { status: 200, body: await this.issue(user) };
  }

  /* Devuelve { key, user } si el encabezado Authorization trae un token válido */
  async authenticate(header) {
    const m = /^Bearer\s+(.+)$/i.exec(String(header || ''));
    if (!m) return null;
    const payload = verifyToken(m[1].trim(), await this.secret(), this.now());
    if (!payload) return null;
    const user = await this.users.get(payload.sub, { type: 'json' });
    return user ? { key: payload.sub, user } : null;
  }

  account(auth) {
    const u = auth.user;
    return { status: 200, body: { user: publicUser(u), history: u.history || [], apoyos: u.apoyos || [] } };
  }

  async saveHistory(auth, list) {
    const history = sanitizeHistory(list);
    if (!history) return { status: 400, body: { error: 'El historial no tiene el formato esperado.' } };
    auth.user.history = history;
    await this.users.setJSON(auth.key, auth.user);
    return { status: 200, body: { history } };
  }

  async addApoyo(auth, data) {
    const amount = Number(data && data.amount);
    const operation = String((data && data.operation) || '');
    if (!(amount >= 1 && amount <= 500) || !/^PRUEBA-[0-9A-Z]{8}$/.test(operation)) {
      return { status: 400, body: { error: 'Los datos del apoyo no son válidos.' } };
    }
    const apoyo = { amount: Math.round(amount * 100) / 100, operation, date: new Date(this.now()).toISOString(), test: true };
    auth.user.apoyos = [apoyo, ...(auth.user.apoyos || []).filter((a) => a.operation !== operation)].slice(0, LIMITS.apoyosMax);
    await this.users.setJSON(auth.key, auth.user);
    return { status: 201, body: { apoyo } };
  }

  async deleteAccount(auth, data) {
    const password = String((data && data.password) || '');
    // 403 y no 401: la sesión es válida, solo falla la confirmación (401 significa sesión vencida)
    if (!(await verifyPassword(password, auth.user.password))) {
      return { status: 403, body: { error: 'La contraseña no es correcta.', fields: { password: 'La contraseña no es correcta.' } } };
    }
    await this.users.delete(auth.key);
    return { status: 200, body: { deleted: true } };
  }
}
