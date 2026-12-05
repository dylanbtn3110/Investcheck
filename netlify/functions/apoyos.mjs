/* POST /api/apoyos — guarda en la cuenta un apoyo hecho en MODO DE PRUEBA { amount, operation }.
   Nunca recibe datos de la tarjeta: el pago de prueba se resuelve en el navegador. */
import { accountService, json, readJson, respond, safe } from '../lib/http.mjs';

export default safe(async (req) => {
  const service = accountService();
  const auth = await service.authenticate(req.headers.get('authorization'));
  if (!auth) return json(401, { error: 'Tu sesión venció. Vuelve a iniciar sesión.' });
  const { data, error } = await readJson(req, 2 * 1024);
  if (error) return error;
  return respond(await service.addApoyo(auth, data));
});

export const config = { path: '/api/apoyos', method: 'POST' };
