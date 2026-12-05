/* POST /api/asistente — analiza con IA el mensaje de una oferta { texto }.
   Responde en el mismo formato que el análisis por reglas del navegador. El texto no se guarda. */
import { getStore } from '@netlify/blobs';
import Asistente from '../../assets/js/asistente-core.js';
import { json, readJson, safe } from '../lib/http.mjs';
import { analizarConIA, iaConfig, permitirUso } from '../lib/ia.mjs';

export default safe(async (req, context) => {
  const cfg = iaConfig();
  if (!cfg) return json(503, { error: 'La IA no está configurada en este sitio.', codigo: 'ia_no_configurada' });

  const { data, error } = await readJson(req, 16 * 1024);
  if (error) return error;
  const texto = String(data.texto || '').trim();
  const invalido = Asistente.validText(texto);
  if (invalido) return json(400, { error: invalido });

  // Textos que no tratan de inversiones ni de dinero no se envían a la IA
  if (!Asistente.isOnTopic(texto)) return json(200, Asistente.offTopic('ia'));

  const permitido = await permitirUso(getStore('investcheck-limites'), context && context.ip);
  if (!permitido) {
    return json(429, { error: 'Se alcanzó el límite de análisis con IA por ahora. Usa el análisis sin IA o intenta más tarde.', codigo: 'limite' });
  }

  try {
    const raw = await analizarConIA(texto, cfg);
    return json(200, Asistente.fromModel(raw, texto));
  } catch (err) {
    const timeout = err && err.name === 'AbortError';
    console.error('Asistente IA:', err && err.message);
    return json(timeout ? 504 : 502, {
      error: timeout ? 'La IA tardó demasiado en responder.' : 'No pudimos analizar el mensaje con IA.',
      codigo: timeout ? 'ia_tiempo' : 'ia_error'
    });
  }
});

export const config = { path: '/api/asistente', method: 'POST' };
