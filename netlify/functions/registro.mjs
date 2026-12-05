/* POST /api/registro — crea una cuenta opcional { name, email, password, acepta } */
import { accountService, readJson, respond, safe } from '../lib/http.mjs';

export default safe(async (req) => {
  const { data, error } = await readJson(req, 8 * 1024);
  if (error) return error;
  return respond(await accountService().register(data));
});

export const config = { path: '/api/registro', method: 'POST' };
