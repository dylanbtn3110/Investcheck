/* Cuenta de la persona que inició sesión (requiere Authorization: Bearer <token>)
   GET    /api/cuenta            datos, historial y apoyos
   PUT    /api/cuenta/historial  reemplaza el historial guardado { history: [...] }
   DELETE /api/cuenta            elimina la cuenta { password } */
import { accountService, json, readJson, respond, safe } from '../lib/http.mjs';

export default safe(async (req) => {
  const service = accountService();
  const auth = await service.authenticate(req.headers.get('authorization'));
  if (!auth) return json(401, { error: 'Tu sesión venció. Vuelve a iniciar sesión.' });

  const path = new URL(req.url).pathname.replace(/\/+$/, '');
  if (path.endsWith('/historial')) {
    if (req.method !== 'PUT') return json(405, { error: 'Método no permitido.' }, { Allow: 'PUT' });
    const { data, error } = await readJson(req, 256 * 1024);
    if (error) return error;
    return respond(await service.saveHistory(auth, data.history));
  }
  if (req.method === 'GET') return respond(service.account(auth));
  if (req.method === 'DELETE') {
    const { data, error } = await readJson(req, 4 * 1024);
    if (error) return error;
    return respond(await service.deleteAccount(auth, data));
  }
  return json(405, { error: 'Método no permitido.' }, { Allow: 'GET, DELETE' });
});

export const config = { path: ['/api/cuenta', '/api/cuenta/historial'], method: ['GET', 'PUT', 'DELETE'] };
