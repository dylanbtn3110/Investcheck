/* Utilidades comunes de las funciones de Netlify: respuestas JSON, lectura segura del cuerpo
   y acceso a los almacenes de Netlify Blobs. */
import { getStore } from '@netlify/blobs';
import { AccountService } from './cuenta-core.mjs';

export function json(status, body, headers = {}) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', ...headers }
  });
}

export function respond(result) {
  return json(result.status, result.body);
}

/* Lee un cuerpo JSON (objeto) con un límite de tamaño. Devuelve { data } o { error: Response }. */
export async function readJson(req, maxBytes = 64 * 1024) {
  const declared = Number(req.headers.get('content-length') || 0);
  if (declared > maxBytes) return { error: json(413, { error: 'La solicitud es demasiado grande.' }) };
  let text = '';
  try { text = await req.text(); } catch { return { error: json(400, { error: 'No pudimos leer la solicitud.' }) }; }
  if (text.length > maxBytes) return { error: json(413, { error: 'La solicitud es demasiado grande.' }) };
  try {
    const data = JSON.parse(text || '{}');
    if (!data || typeof data !== 'object' || Array.isArray(data)) throw new Error('no es objeto');
    return { data };
  } catch {
    return { error: json(400, { error: 'El cuerpo de la solicitud debe ser JSON.' }) };
  }
}

export function accountService() {
  return new AccountService({
    users: getStore({ name: 'investcheck-cuentas', consistency: 'strong' }),
    config: getStore({ name: 'investcheck-config', consistency: 'strong' }),
    secret: process.env.AUTH_SECRET || ''
  });
}

/* Envuelve un manejador para que un error inesperado responda JSON y no exponga detalles */
export function safe(handler) {
  return async (req, context) => {
    try {
      return await handler(req, context);
    } catch (err) {
      console.error('Error en la función:', err && err.message);
      return json(500, { error: 'Tuvimos un problema en el servidor. Intenta de nuevo en un momento.' });
    }
  };
}
