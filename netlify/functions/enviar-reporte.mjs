/* POST /api/enviar-reporte — envía por correo el resumen de una evaluación { email, answers }.
   El contenido se arma en el servidor a partir de las respuestas validadas. El correo y las respuestas
   no se guardan: solo se cuentan los envíos (con un código no reversible) para limitar el abuso.
   Se envía con la cuenta de Gmail del proyecto (variables CORREO_USUARIO y CORREO_CLAVE). */
import { getStore } from '@netlify/blobs';
import nodemailer from 'nodemailer';
import { cleanAnswers, composeReport, correoConfig, permitirEnvio, validEmail } from '../lib/correo-core.mjs';
import { json, readJson, safe } from '../lib/http.mjs';

export default safe(async (req, context) => {
  const cfg = correoConfig();
  if (!cfg) return json(503, { error: 'El envío por correo no está activo en este sitio.', codigo: 'correo_no_configurado' });

  const { data, error } = await readJson(req, 4 * 1024);
  if (error) return error;
  const email = validEmail(data.email);
  if (!email) return json(400, { error: 'Escribe un correo válido, por ejemplo nombre@gmail.com.' });
  const clean = cleanAnswers(data.answers);
  if (clean.error) return json(400, { error: clean.error });

  const permitido = await permitirEnvio(getStore('investcheck-limites'), context && context.ip, email);
  if (!permitido) return json(429, { error: 'Ya enviamos varios correos hace poco. Intenta de nuevo en una hora.', codigo: 'limite' });

  const report = composeReport(clean.answers);
  const transporter = nodemailer.createTransport({ service: 'gmail', auth: { user: cfg.user, pass: cfg.pass } });
  try {
    await transporter.sendMail({
      from: { name: 'InvestCheck', address: cfg.user },
      to: email,
      subject: report.subject,
      text: report.text,
      html: report.html
    });
  } catch (err) {
    console.error('No se pudo enviar el correo:', err && err.code);
    return json(502, { error: 'No pudimos enviar el correo ahora. Intenta de nuevo en unos minutos.' });
  }
  return json(200, { ok: true, enviado: email });
});

export const config = { path: '/api/enviar-reporte', method: 'POST' };
