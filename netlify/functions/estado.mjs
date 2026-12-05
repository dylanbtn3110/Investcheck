/* GET /api/estado — indica al sitio qué funciones del servidor están disponibles */
import { json } from '../lib/http.mjs';
import { correoConfig } from '../lib/correo-core.mjs';
import { iaConfig } from '../lib/ia.mjs';

export default async () => json(200, { ok: true, cuentas: true, ia: Boolean(iaConfig()), correo: Boolean(correoConfig()) });

export const config = { path: '/api/estado', method: 'GET' };
