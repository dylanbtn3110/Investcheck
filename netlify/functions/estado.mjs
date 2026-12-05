/* GET /api/estado — indica al sitio qué funciones del servidor están disponibles */
import { json } from '../lib/http.mjs';

export default async () => json(200, { ok: true, cuentas: true, ia: false });

export const config = { path: '/api/estado', method: 'GET' };
