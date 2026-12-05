/* POST /api/login — inicia sesión { email, password } y devuelve un token firmado */
import { accountService, readJson, respond, safe } from '../lib/http.mjs';

export default safe(async (req) => {
  const { data, error } = await readJson(req, 8 * 1024);
  if (error) return error;
  return respond(await accountService().login(data));
});

export const config = { path: '/api/login', method: 'POST' };
