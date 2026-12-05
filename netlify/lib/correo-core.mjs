/* InvestCheck — resumen del resultado por correo.
   El servidor NO recibe el texto del correo: recibe solo las respuestas de la evaluación, las valida
   contra los valores permitidos y recalcula el resultado con risk.js. Así nadie puede usar el sitio para
   enviar mensajes con otro contenido. Sin dependencias de red, para poder probarlo con Node. */
import { createHash } from 'node:crypto';
import Risk from '../../assets/js/risk.js';

const SITE = 'https://investcheck-upc.netlify.app';
const YES_NO = ['si', 'no'];
const ALLOWED = {
  period: ['mensual', 'anual'],
  registered: ['si', 'no', 'nose'],
  pressure: YES_NO,
  referrals: YES_NO,
  guaranteed: YES_NO,
  contract: YES_NO
};

/* Correo con forma válida (sin espacios, saltos de línea ni listas de destinatarios) */
export function validEmail(value) {
  const email = String(value || '').trim();
  if (email.length < 6 || email.length > 120) return null;
  if (!/^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$/.test(email)) return null;
  if (email.includes('..')) return null;
  return email.toLowerCase();
}

function toNumber(value) {
  const n = typeof value === 'number' ? value : Number(String(value || '').replace(/[^\d.]/g, ''));
  return Number.isFinite(n) && n > 0 && n < 1e12 ? n : null;
}

/* Deja solo las respuestas conocidas con valores permitidos. Devuelve { answers } o { error } */
export function cleanAnswers(raw) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return { error: 'Faltan las respuestas de la evaluación.' };
  const amount = toNumber(raw.amount);
  const rate = toNumber(raw.rate);
  if (!amount || !rate || rate > 100000) return { error: 'El monto y la rentabilidad deben ser números mayores a cero.' };
  const answers = { amount, rate };
  for (const [key, values] of Object.entries(ALLOWED)) {
    const v = String(raw[key] || '');
    if (!values.includes(v)) return { error: 'Hay una respuesta de la evaluación que no es válida.' };
    answers[key] = v;
  }
  // El nombre es el único texto libre: una línea, sin caracteres de control y corto
  answers.name = String(raw.name || '').replace(/[\u0000-\u001f\u007f<>]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 80);
  return { answers };
}

function escapeHtml(s) {
  return String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

const COLORS = { low: '#15803d', medium: '#b45309', high: '#b91c1c' };
const STATE = { alert: 'Señal de alerta', ok: 'Sin señal', doubt: 'Por verificar' };
const MARK = { alert: '✗', ok: '✓', doubt: '?' };

/* Arma el asunto y el cuerpo (texto y HTML) a partir de respuestas ya validadas */
export function composeReport(answers, now = new Date()) {
  const res = Risk.evaluate(answers);
  const level = res.level;
  const fecha = now.toLocaleDateString('es-PE', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'America/Lima' });
  const offer = [answers.name, Risk.formatMoney(answers.amount), Risk.formatPercent(answers.rate) + ' ' + answers.period].filter(Boolean).join(' · ');
  const count = `${res.count} de ${res.total} señales de alerta detectadas`;
  const subject = `InvestCheck: ${level.label}${answers.name ? ' en ' + answers.name : ''} (${res.count} de ${res.total} señales)`;
  const disclaimer = 'Este resultado es educativo. No es una recomendación de inversión ni una opinión legal o financiera.';

  const text = [
    'InvestCheck · Resumen de tu evaluación',
    fecha,
    '',
    `${level.label.toUpperCase()} · ${count}`,
    offer,
    '',
    res.summary,
    '',
    'SEÑALES REVISADAS',
    ...res.signals.map((s) => `${MARK[s.status]} ${s.title} (${STATE[s.status]}): ${s.detail}`),
    '',
    'QUÉ VERIFICAR ANTES DE DECIDIR',
    ...res.nextSteps.map((t) => `- ${t}`),
    '',
    `Cómo verificar al emisor: ${SITE}/verificar.html`,
    '',
    disclaimer,
    'Recibiste este correo porque lo pediste en InvestCheck. No respondas a este mensaje.'
  ].join('\n');

  const color = COLORS[level.id] || '#1d4ed8';
  const row = (s) => `<tr><td style="padding:10px 0;border-top:1px solid #e2e8f0;vertical-align:top;width:28px;font-weight:700;color:${s.status === 'alert' ? '#b91c1c' : s.status === 'ok' ? '#15803d' : '#b45309'}">${MARK[s.status]}</td>` +
    `<td style="padding:10px 0;border-top:1px solid #e2e8f0"><strong style="color:#0b1b3f">${escapeHtml(s.title)}</strong> <span style="color:#475569;font-size:13px">· ${STATE[s.status]}</span><br><span style="color:#475569;font-size:14px">${escapeHtml(s.detail)}</span></td></tr>`;
  const html = `<!doctype html><html lang="es"><body style="margin:0;background:#eff4ff;font-family:Arial,Helvetica,sans-serif;color:#0f172a">
<div style="max-width:560px;margin:0 auto;padding:24px 16px">
  <p style="margin:0 0 16px;font-size:18px;font-weight:800;color:#0b1b3f">Invest<span style="color:#1d4ed8">Check</span></p>
  <div style="background:#ffffff;border-radius:16px;padding:24px;border-top:6px solid ${color}">
    <p style="margin:0;font-size:12px;letter-spacing:1px;text-transform:uppercase;color:#1d4ed8;font-weight:700">Resumen de tu evaluación · ${escapeHtml(fecha)}</p>
    <h1 style="margin:8px 0 4px;font-size:28px;color:${color}">${escapeHtml(level.label)}</h1>
    <p style="margin:0 0 12px;font-weight:700">${escapeHtml(count)}</p>
    <p style="margin:0 0 4px;color:#475569;font-size:14px">${escapeHtml(offer)}</p>
    <p style="margin:12px 0 0;font-size:15px;line-height:1.5">${escapeHtml(res.summary)}</p>
    <h2 style="margin:24px 0 4px;font-size:16px;color:#0b1b3f">Señales revisadas</h2>
    <table role="presentation" style="width:100%;border-collapse:collapse;font-size:15px">${res.signals.map(row).join('')}</table>
    <h2 style="margin:24px 0 8px;font-size:16px;color:#0b1b3f">Qué verificar antes de decidir</h2>
    <ul style="margin:0;padding-left:20px;font-size:15px;line-height:1.5">${res.nextSteps.map((t) => `<li style="margin-bottom:6px">${escapeHtml(t)}</li>`).join('')}</ul>
    <p style="margin:24px 0 0"><a href="${SITE}/verificar.html" style="display:inline-block;background:#1d4ed8;color:#ffffff;text-decoration:none;font-weight:700;padding:12px 18px;border-radius:10px">Cómo verificar al emisor</a></p>
  </div>
  <p style="margin:16px 4px 0;font-size:12px;line-height:1.5;color:#475569">${escapeHtml(disclaimer)} Recibiste este correo porque lo pediste en InvestCheck. No respondas a este mensaje.</p>
</div></body></html>`;

  return { subject, text, html, level: level.id };
}

/* Límite de envíos: por IP y por destinatario cada hora, y un total por día */
export async function permitirEnvio(store, ip, email, now = new Date(), env = process.env) {
  const hour = now.toISOString().slice(0, 13);
  const day = now.toISOString().slice(0, 10);
  const hash = (v) => createHash('sha256').update(String(v || 'sin-dato')).digest('hex').slice(0, 32);
  const limits = [
    [`correo_ip_${hash(ip)}_${hour}`, Number(env.CORREO_MAX_POR_HORA) || 5],
    [`correo_dest_${hash(email)}_${hour}`, 3],
    [`correo_total_${day}`, Number(env.CORREO_MAX_POR_DIA) || 200]
  ];
  const counts = await Promise.all(limits.map(([k]) => store.get(k, { type: 'json' })));
  const values = counts.map((c) => Number(c && c.n) || 0);
  if (values.some((v, i) => v >= limits[i][1])) return false;
  await Promise.all(limits.map(([k], i) => store.setJSON(k, { n: values[i] + 1 })));
  return true;
}

export function correoConfig(env = process.env) {
  const user = validEmail(env.CORREO_USUARIO);
  const pass = String(env.CORREO_CLAVE || '').replace(/\s+/g, '');
  return user && pass ? { user, pass } : null;
}
