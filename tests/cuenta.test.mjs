import test from 'node:test';
import assert from 'node:assert/strict';
import {
  AccountService, hashPassword, verifyPassword, signToken, verifyToken, sanitizeHistory, validateRegistration, LIMITS
} from '../netlify/lib/cuenta-core.mjs';

/* Almacén en memoria con la misma interfaz que Netlify Blobs */
function memoryStore() {
  const data = new Map();
  return {
    data,
    async get(key) { return data.has(key) ? JSON.parse(data.get(key)) : null; },
    async setJSON(key, value) { data.set(key, JSON.stringify(value)); },
    async delete(key) { data.delete(key); }
  };
}

function service(now = () => Date.parse('2026-12-05T10:00:00Z')) {
  return new AccountService({ users: memoryStore(), config: memoryStore(), now });
}

const ANA = { name: 'Ana Pérez', email: 'Ana@Correo.pe', password: 'clave1234', acepta: true };

test('cuenta: la contraseña se guarda con hash y sal, nunca en texto plano', async () => {
  const h1 = await hashPassword('clave1234');
  const h2 = await hashPassword('clave1234');
  assert.notEqual(h1, h2);
  assert.ok(!h1.includes('clave1234'));
  assert.equal(await verifyPassword('clave1234', h1), true);
  assert.equal(await verifyPassword('otra1234', h1), false);
});

test('cuenta: el token firmado vence y no se puede alterar', () => {
  const t = signToken({ sub: 'u_1', exp: 2000 }, 'secreto-de-prueba');
  assert.equal(verifyToken(t, 'secreto-de-prueba', 1000).sub, 'u_1');
  assert.equal(verifyToken(t, 'secreto-de-prueba', 3000), null);
  assert.equal(verifyToken(t, 'otro-secreto', 1000), null);
  const [body, sig] = t.split('.');
  const forged = Buffer.from(JSON.stringify({ sub: 'u_2', exp: 2000 })).toString('base64url') + '.' + sig;
  assert.equal(verifyToken(forged, 'secreto-de-prueba', 1000), null);
  assert.ok(body);
});

test('cuenta: el registro valida los datos y pide aceptar el uso de datos', () => {
  const e = validateRegistration({ name: 'A', email: 'ana', password: 'corta', acepta: false });
  assert.deepEqual(Object.keys(e).sort(), ['acepta', 'email', 'name', 'password']);
  assert.ok(validateRegistration({ ...ANA, password: 'solotexto' }).password);
  assert.deepEqual(validateRegistration(ANA), {});
});

test('cuenta: registro, inicio de sesión y token válido', async () => {
  const s = service();
  const reg = await s.register(ANA);
  assert.equal(reg.status, 201);
  assert.equal(reg.body.user.email, 'ana@correo.pe');
  assert.equal(reg.body.user.password, undefined);
  const dup = await s.register(ANA);
  assert.equal(dup.status, 409);
  const login = await s.login({ email: 'ana@correo.pe', password: 'clave1234' });
  assert.equal(login.status, 200);
  const auth = await s.authenticate('Bearer ' + login.body.token);
  assert.equal(auth.user.name, 'Ana Pérez');
  assert.equal(await s.authenticate('Bearer token-falso'), null);
});

test('cuenta: un error de contraseña no revela si el correo existe', async () => {
  const s = service();
  await s.register(ANA);
  const wrongPass = await s.login({ email: ANA.email, password: 'mala1234' });
  const noUser = await s.login({ email: 'nadie@correo.pe', password: 'mala1234' });
  assert.equal(wrongPass.status, 401);
  assert.equal(wrongPass.body.error, noUser.body.error);
});

test('cuenta: bloquea el inicio de sesión tras varios intentos fallidos', async () => {
  let t = Date.parse('2026-12-05T10:00:00Z');
  const s = service(() => t);
  await s.register(ANA);
  for (let i = 0; i < LIMITS.maxFailed; i++) await s.login({ email: ANA.email, password: 'mala1234' });
  const locked = await s.login({ email: ANA.email, password: 'clave1234' });
  assert.equal(locked.status, 429);
  t += (LIMITS.lockMinutes + 1) * 60000;
  const ok = await s.login({ email: ANA.email, password: 'clave1234' });
  assert.equal(ok.status, 200);
});

test('cuenta: guarda el historial limpio y con un máximo de 20 evaluaciones', async () => {
  const s = service();
  const reg = await s.register(ANA);
  const auth = await s.authenticate('Bearer ' + reg.body.token);
  const list = Array.from({ length: 25 }, (_, i) => ({
    id: i + 1, date: new Date(Date.UTC(2026, 10, i + 1)).toISOString(), level: 'high', count: 4, total: 6,
    name: 'Oferta ' + i, amount: 5000, rate: 10, period: 'mensual', answers: { pressure: 'si', hack: '<script>' }, extra: 'x'
  }));
  list.push({ id: 'malo', date: 'no es fecha' });
  const r = await s.saveHistory(auth, list);
  assert.equal(r.status, 200);
  assert.equal(r.body.history.length, 20);
  assert.equal(r.body.history[0].id, 25);
  assert.equal(r.body.history[0].extra, undefined);
  assert.equal(r.body.history[0].answers.hack, undefined);
  assert.equal(sanitizeHistory('no es lista'), null);
});

test('cuenta: registra un apoyo de prueba y elimina la cuenta con la contraseña', async () => {
  const s = service();
  const reg = await s.register(ANA);
  const auth = await s.authenticate('Bearer ' + reg.body.token);
  assert.equal((await s.addApoyo(auth, { amount: 10, operation: 'PRUEBA-ABCD1234' })).status, 201);
  assert.equal((await s.addApoyo(auth, { amount: 10, operation: 'robado' })).status, 400);
  assert.equal(s.account(auth).body.apoyos.length, 1);
  assert.equal((await s.deleteAccount(auth, { password: 'mala1234' })).status, 403);
  assert.equal((await s.deleteAccount(auth, { password: 'clave1234' })).status, 200);
  assert.equal(await s.authenticate('Bearer ' + reg.body.token), null);
});
