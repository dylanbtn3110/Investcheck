/* InvestCheck — asistente que lee el mensaje de una oferta (WhatsApp, Facebook, folleto)
   y propone respuestas para la evaluación. Sin dependencias del DOM: se prueba con Node
   (tests/asistente.test.js) y también lo usa la función de Netlify para validar la respuesta de la IA.
   Nunca decide por la persona: solo propone respuestas que ella confirma en el formulario. */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.InvestCheckAsistente = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  var MAX_TEXT = 4000;
  var MIN_TEXT = 10;

  var LABELS = {
    amount: 'Monto',
    rate: 'Rentabilidad prometida',
    name: 'Quién la ofrece',
    ruc: 'RUC',
    registered: 'Registro en SMV o SBS',
    pressure: 'Presión para decidir rápido',
    referrals: 'Ganas más si traes personas',
    guaranteed: 'Te aseguran que no hay riesgo',
    contract: 'Contrato por escrito'
  };

  /* Campos obligatorios del formulario que el asistente intenta llenar */
  var REQUIRED = ['amount', 'rate', 'period', 'registered', 'pressure', 'referrals', 'guaranteed', 'contract'];

  /* ---------- Texto normalizado con mapa al original (para citar la frase exacta) ---------- */

  function normalizeChar(c) {
    return c.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
  }

  function buildIndex(text) {
    var norm = '';
    var map = [];
    for (var i = 0; i < text.length; i++) {
      var n = normalizeChar(text[i]);
      for (var j = 0; j < n.length; j++) { norm += n[j]; map.push(i); }
    }
    map.push(text.length);
    return { text: text, norm: norm, map: map };
  }

  function normalize(text) {
    return buildIndex(String(text || '')).norm.replace(/\s+/g, ' ').trim();
  }

  /* Devuelve la frase alrededor de una coincidencia, recortada en palabras completas */
  function quote(idx, start, length) {
    var from = idx.map[start];
    var to = idx.map[Math.min(start + length, idx.map.length - 1)];
    var text = idx.text;
    var a = Math.max(0, from - 45);
    var b = Math.min(text.length, to + 45);
    var stopsBefore = text.slice(a, from).search(/[.!?\n][^.!?\n]*$/);
    if (stopsBefore > -1) a = a + stopsBefore + 1;
    var stopAfter = text.slice(to, b).search(/[.!?\n]/);
    if (stopAfter > -1) b = to + stopAfter + 1;
    if (a > 0 && stopsBefore === -1) { var sp = text.indexOf(' ', a); if (sp > -1 && sp < from) a = sp + 1; }
    if (b < text.length && stopAfter === -1) { var sp2 = text.lastIndexOf(' ', b); if (sp2 > to) b = sp2; }
    var out = text.slice(a, b).replace(/\s+/g, ' ').trim();
    return (a > 0 && stopsBefore === -1 ? '…' : '') + out + (b < text.length && stopAfter === -1 ? '…' : '');
  }

  function findFirst(idx, patterns) {
    var best = null;
    patterns.forEach(function (p) {
      var re = new RegExp(p, 'g');
      var m = re.exec(idx.norm);
      if (m && (!best || m.index < best.index)) best = { index: m.index, length: m[0].length };
    });
    return best;
  }

  /* ---------- Números ---------- */

  /* Montos: "5,000.00", "5.000", "5000", "1,5" (mil y medio no aplica) */
  function parseAmount(raw, multiplier) {
    var s = String(raw || '').replace(/\s/g, '');
    if (!s) return NaN;
    if (s.indexOf('.') > -1 && s.indexOf(',') > -1) {
      s = s.lastIndexOf('.') > s.lastIndexOf(',') ? s.replace(/,/g, '') : s.replace(/\./g, '').replace(',', '.');
    } else if (s.indexOf(',') > -1) {
      s = /,\d{3}(?!\d)/.test(s) ? s.replace(/,/g, '') : s.replace(',', '.');
    } else if (/^\d{1,3}(\.\d{3})+$/.test(s)) {
      s = s.replace(/\./g, '');
    }
    s = s.replace(/[.,]+$/, '');
    var n = parseFloat(s);
    if (!(n > 0)) return NaN;
    return multiplier ? n * multiplier : n;
  }

  function parseRate(raw) {
    var n = parseFloat(String(raw || '').replace(',', '.'));
    return n > 0 ? n : NaN;
  }

  function round2(n) { return Math.round(n * 100) / 100; }

  /* Convierte una tasa semanal, diaria o trimestral a su equivalente mensual compuesto */
  function toMonthly(rate, period) {
    var r = rate / 100;
    if (period === 'semanal') return round2((Math.pow(1 + r, 52 / 12) - 1) * 100);
    if (period === 'diario') return round2((Math.pow(1 + r, 30) - 1) * 100);
    if (period === 'trimestral') return round2((Math.pow(1 + r, 1 / 3) - 1) * 100);
    return rate;
  }

  function numberText(n) { return String(round2(n)); }

  /* ---------- Detección por reglas ---------- */

  var PERIOD_WORDS = [
    { period: 'mensual', re: /(mensual|al mes|cada mes|por mes|x mes|mensuales)/ },
    { period: 'semanal', re: /(semanal|a la semana|cada semana|por semana|semanales)/ },
    { period: 'diario', re: /(diari[oa]|al dia|cada dia|por dia|diarios)/ },
    { period: 'trimestral', re: /(trimestral|cada tres meses|cada 3 meses)/ },
    { period: 'anual', re: /(anual|al ano|por ano|cada ano|anuales|anualmente)/ }
  ];

  var GAIN_WORDS = /(gana|ganas|ganar|ganancia|rentabilidad|retorno|interes|rinde|rendimiento|utilidad|paga|pagamos|recibes|recibiras|beneficio|dividendo)/;
  var NOT_RATE_AFTER = /^\s*(seguro|segura|garantizad|real|confiable|legal|efectivo|comprobado|asegurad|libre|online|virtual|digital|gratis)/;

  function detectRate(idx) {
    var re = /(\d{1,4}(?:[.,]\d{1,2})?)\s?(%|por ?ciento)/g;
    var m;
    var best = null;
    while ((m = re.exec(idx.norm))) {
      var value = parseRate(m[1]);
      if (!(value > 0)) continue;
      var after = idx.norm.slice(m.index + m[0].length, m.index + m[0].length + 32);
      var before = idx.norm.slice(Math.max(0, m.index - 40), m.index);
      var score = 0;
      var period = '';
      PERIOD_WORDS.forEach(function (p) { if (!period && p.re.test(after)) period = p.period; });
      if (period) score += 3;
      if (GAIN_WORDS.test(before)) score += 2;
      if (NOT_RATE_AFTER.test(after)) score -= 6;
      if (value >= 100 && !period) score -= 2;
      if (!best || score > best.score) best = { value: value, period: period, score: score, index: m.index, length: m[0].length + (period ? after.search(/\S/) + 1 : 0) };
    }
    if (!best || best.score < 0) return null;
    if (!best.period) {
      var found = PERIOD_WORDS.filter(function (p) { return p.re.test(idx.norm); });
      if (found.length === 1) best.period = found[0].period;
    }
    return best;
  }

  var AMOUNT_PATTERNS = [
    { re: /(?:s\/\.?|soles?\s*:?)\s*(\d[\d.,]*)\s*(mil\b|k\b)?/g, currency: 'PEN' },
    { re: /(\d[\d.,]*)\s*(mil\s+|k\s*)?(?:soles|lucas|nuevos soles)\b/g, currency: 'PEN' },
    { re: /(?:us\$|usd\s*|\$)\s*(\d[\d.,]*)\s*(mil\b|k\b)?/g, currency: 'USD' },
    { re: /(\d[\d.,]*)\s*(mil\s+|k\s*)?(?:dolares|usd)\b/g, currency: 'USD' },
    { re: /(?:invierte|inviertes|invertir|invierto|aporta|aportas|aportar|deposita|depositas|depositar|pon|pones|poner|con|desde|minimo)\s+(?:solo\s+|tan solo\s+|unos\s+)?(\d[\d.,]*)\s*(mil\b|k\b)?(?!\s*(%|por ?ciento|dias|meses|semanas|personas|amigos))/g, currency: '' }
  ];

  function detectAmount(idx) {
    var best = null;
    AMOUNT_PATTERNS.forEach(function (p) {
      p.re.lastIndex = 0;
      var m;
      while ((m = p.re.exec(idx.norm))) {
        var after = idx.norm.slice(m.index + m[0].length, m.index + m[0].length + 3);
        if (/^\s*%/.test(after)) continue;
        var multiplier = m[2] ? 1000 : 0;
        var value = parseAmount(m[1], multiplier);
        if (!(value > 0)) continue;
        if (!best || m.index < best.index) best = { value: value, currency: p.currency, index: m.index, length: m[0].length };
        break;
      }
    });
    return best;
  }

  var PRESSURE = ['solo hoy', 'solo por hoy', 'hoy mismo', 'ultimos cupos', 'ultimo cupo', 'pocos cupos', 'cupos limitados', 'quedan \\d+ cupos', 'quedan pocos',
    'tiempo limitado', 'ultima oportunidad', 'no te lo pierdas', 'no lo pienses', 'decide ya', 'decidir hoy', 'decide hoy', 'urgente', 'ya mismo',
    'antes de que se acabe', 'se acaba', 'se cierra', 'cierra hoy', 'hasta (el )?(lunes|martes|miercoles|jueves|viernes|sabado|domingo)', 'hasta manana',
    'solo hasta', 'date prisa', 'apurate', 'decide rapido', 'responde rapido', 'oferta (valida|vigente) (solo|hasta)'];
  var REFERRALS = ['traes? a ', 'traer a ', 'traigas', 'invita a ', 'invitas a ', 'invitar a ', 'invites', 'refiere', 'referid', 'por cada (persona|amigo|invitado|referido)',
    'bono por (invitar|referir|traer)', 'comision por (cada|invitar|traer|referir)', 'gana mas si', 'ganas mas si', 'arma tu equipo', 'arma tu red', 'tu red de',
    'multinivel', 'patrocina', 'reclut', 'sumas personas', 'sumar personas'];
  var GUARANTEED = ['garantizad', 'garantia de (ganancia|retorno|pago)', 'ganancia segura', 'inversion segura', 'dinero seguro', '100 ?% segur', 'sin riesgo', 'cero riesgo',
    'libre de riesgo', 'riesgo cero', 'no pierdes', 'no vas a perder', 'no hay forma de perder', 'imposible perder', 'asegurad', 'ganancia fija', 'ganancias fijas',
    'retorno fijo', 'pago fijo', 'utilidad fija', 'te devolvemos (todo|tu dinero)'];
  var NO_CONTRACT = ['sin contrato', 'no hay contrato', 'no necesitas? contrato', 'no hace falta (un )?contrato', 'no firmas', 'no se firma', 'sin papeles',
    'sin firmar', 'de palabra', 'no hay papeles'];
  var CONTRACT = ['contrato'];
  var REG_CLAIM = ['(registrad|autorizad|supervisad|regulad|inscrit)[a-z]* (en|por|ante) (la )?(smv|sbs)', '(smv|sbs)'];
  var REG_DENY = ['no (necesita|necesitamos|necesitas|esta|estamos|requiere|requerimos) (estar )?(registrad|regulad|autorizad|en la (smv|sbs))', 'no regulad', 'sin regulacion', 'no estamos en la (smv|sbs)'];

  var TOPICS = [
    { id: 'criptomonedas', re: /(cripto|bitcoin|btc|usdt|ethereum|token|binance|blockchain)/, note: 'Menciona criptomonedas o tokens. La SMV advierte que en el Perú no hay una regulación específica que respalde su oferta.' },
    { id: 'forex_trading', re: /(forex|trading|trader|robot|bot de|opciones binarias|binarias|cfd)/, note: 'Menciona trading, Forex o robots. La SMV indica que ninguna empresa está autorizada en el Perú para ofrecer Forex o CFD al público.' },
    { id: 'esquema_piramidal', re: /(multinivel|piramide|patrocina|niveles de ganancia|matriz)/, note: 'Menciona niveles o reclutamiento: es la base de los esquemas piramidales.' }
  ];

  function emptyAnswers() {
    return { amount: '', rate: '', period: '', name: '', ruc: '', registered: '', pressure: '', referrals: '', guaranteed: '', contract: '' };
  }

  /* ---------- Solo ofertas de inversión ----------
     El asistente no responde preguntas ni analiza textos de otros temas. */

  var OFF_TOPIC_MSG = 'Este texto no parece una oferta de inversión. El asistente solo analiza ofertas de inversión y sus riesgos: pega el mensaje donde te proponen invertir o ganar dinero.';
  var ON_TOPIC = /(invert|inversion|invier|ganancia|\bganas?\b|\bganar|rentab|retorno|\binteres(es)?\b|rendimiento|\brinde\b|\butilidad(es)?\b|dividend|\bsoles\b|s\/|dolares|us\$|\busd\b|\bplata\b|dinero|ahorro|deposit|negocio|oportunidad|cripto|bitcoin|\btoken|trading|forex|\bfondos?\b|\bacciones\b|\bsocios?\b|prestamo|\baport[ae]s?\b|multinivel|piramide|\d\s?%|por ?ciento)/;

  function isOnTopic(text) {
    return ON_TOPIC.test(normalize(text));
  }

  function offTopic(source) {
    return { source: source, answers: emptyAnswers(), findings: [], notes: [], missing: REQUIRED.slice(), explanation: OFF_TOPIC_MSG, fueraDeTema: true };
  }

  /* La explicación de la IA nunca puede recomendar invertir o no invertir, ni calificar la oferta como segura */
  var UNSAFE_EXPLANATION = /(te recomiendo|te recomendamos|recomendamos|deberias|debes|te conviene|conviene que) (invertir|no invertir|aceptar|rechazar|entrar)|es (una )?(inversion|oferta|opcion) (segura|confiable|legitima)|es (100 ?% )?segur[oa]\b|no tiene riesgo|sin ningun riesgo|es (una )?estafa segura/;

  function safeExplanation(text) {
    var t = typeof text === 'string' ? text.replace(/\s+/g, ' ').trim().slice(0, 600) : '';
    if (!t || UNSAFE_EXPLANATION.test(normalize(t))) return '';
    return t;
  }

  function detectName(text) {
    var m = /\b(?:empresa|compa[ñn][ií]a|fondo|club|plataforma|grupo)\s+(?:de\s+inversi[oó]n(?:es)?\s+)?["“']?([A-ZÁÉÍÓÚÑ][\wÁÉÍÓÚÑáéíóúñ&.\-]*(?:\s+[A-ZÁÉÍÓÚÑ0-9][\wÁÉÍÓÚÑáéíóúñ&.\-]*){0,3})/.exec(text);
    if (!m) m = /([A-ZÁÉÍÓÚÑ][\wÁÉÍÓÚÑáéíóúñ&\-]*(?:\s+[A-ZÁÉÍÓÚÑ][\wÁÉÍÓÚÑáéíóúñ&\-]*){0,3})\s+(?:S\.?A\.?C\.?|E\.?I\.?R\.?L\.?|S\.?A\.?A\.?|S\.?R\.?L\.?)(?![A-Za-z])/.exec(text);
    return m ? m[1].replace(/["”'.,]+$/, '').slice(0, 80) : '';
  }

  /* Analiza el texto con reglas. Devuelve respuestas propuestas, hallazgos con su cita y notas. */
  function analyze(rawText) {
    var text = String(rawText || '').slice(0, MAX_TEXT);
    if (!isOnTopic(text)) return offTopic('reglas');
    var idx = buildIndex(text);
    var answers = emptyAnswers();
    var findings = [];
    var notes = [];

    function add(field, value, hit, detail) {
      answers[field] = value;
      findings.push({ field: field, label: LABELS[field], value: value, quote: hit ? quote(idx, hit.index, hit.length) : '', detail: detail || '' });
    }

    var amount = detectAmount(idx);
    if (amount) {
      add('amount', numberText(amount.value), amount);
      if (amount.currency === 'USD') notes.push('El monto parece estar en dólares. La evaluación lo muestra en soles: revisa la cifra antes de continuar.');
    }

    var rate = detectRate(idx);
    if (rate) {
      var period = rate.period;
      var value = rate.value;
      var detail = '';
      if (period === 'semanal' || period === 'diario' || period === 'trimestral') {
        value = toMonthly(rate.value, period);
        detail = 'Te prometen ' + numberText(rate.value) + ' % ' + period + ': equivale a cerca de ' + (Math.round(value * 10) / 10) + ' % mensual.';
        period = 'mensual';
      }
      add('rate', numberText(value), rate, detail);
      if (period) answers.period = period;
    }

    var ruc = /\b(10|15|16|17|20)\d{9}\b/.exec(text);
    if (ruc) add('ruc', ruc[0], { index: idx.map.indexOf(ruc.index), length: 11 });

    var name = detectName(text);
    if (name) answers.name = name;

    var hit;
    if ((hit = findFirst(idx, PRESSURE))) add('pressure', 'si', hit);
    if ((hit = findFirst(idx, REFERRALS))) add('referrals', 'si', hit);
    if ((hit = findFirst(idx, GUARANTEED))) add('guaranteed', 'si', hit);

    var noContract = findFirst(idx, NO_CONTRACT);
    if (noContract) add('contract', 'no', noContract);
    else if ((hit = findFirst(idx, CONTRACT))) add('contract', 'si', hit, 'Mencionan un contrato. Pídelo y léelo completo: tener contrato tampoco basta.');

    var deny = findFirst(idx, REG_DENY);
    var claim = findFirst(idx, REG_CLAIM);
    if (deny) add('registered', 'no', deny);
    else if (claim) add('registered', 'nose', claim, 'Dicen que está registrada o mencionan a la SMV o la SBS. Compruébalo tú en los registros oficiales antes de marcar “Sí”.');
    else add('registered', 'nose', null, 'El mensaje no dice si figura en la SMV o la SBS. Verifícalo antes de responder.');

    TOPICS.forEach(function (t) { if (t.re.test(idx.norm)) notes.push(t.note); });

    return finish(answers, findings, notes, 'reglas', '');
  }

  /* Rentabilidad irreal: desde 2 % mensual (mismo umbral que risk.js), con su equivalente anual */
  var UNREALISTIC_MONTHLY = 2;
  function rateWarning(answers) {
    var rate = Number(answers.rate);
    if (!(rate > 0) || !answers.period) return '';
    var monthly = answers.period === 'anual' ? (Math.pow(1 + rate / 100, 1 / 12) - 1) * 100 : rate;
    if (monthly < UNREALISTIC_MONTHLY) return '';
    var annual = (Math.pow(1 + monthly / 100, 12) - 1) * 100;
    return 'La rentabilidad prometida es irreal: ' + numberText(rate) + ' % ' + answers.period +
      ' equivale a cerca de ' + (Math.round(annual * 10) / 10) + ' % al año. Los depósitos y fondos regulados rinden mucho menos.';
  }

  function finish(answers, findings, notes, source, explanation) {
    var missing = REQUIRED.filter(function (f) { return !answers[f]; });
    var text = explanation || summary(findings, missing);
    var warning = rateWarning(answers);
    if (warning) {
      var rateFinding = findings.filter(function (f) { return f.field === 'rate'; })[0];
      if (rateFinding) rateFinding.detail = (rateFinding.detail ? rateFinding.detail + ' ' : '') + warning.replace('La rentabilidad prometida es irreal: ', 'Es irreal: ');
      text = warning + ' ' + text;
    }
    return { source: source, answers: answers, findings: findings, notes: notes, missing: missing, explanation: text, fueraDeTema: false };
  }

  function summary(findings, missing) {
    var signals = findings.filter(function (f) {
      return (f.field === 'pressure' || f.field === 'referrals' || f.field === 'guaranteed') && f.value === 'si' || (f.field === 'contract' && f.value === 'no') || (f.field === 'registered' && f.value === 'no');
    });
    var parts = [];
    if (signals.length) parts.push('Encontramos ' + signals.length + (signals.length === 1 ? ' frase que coincide' : ' frases que coinciden') + ' con señales de alerta.');
    else parts.push('No encontramos frases típicas de presión, referidos o ganancia garantizada, pero revisa cada respuesta.');
    if (missing.length) parts.push('Completa lo que falta en el formulario: el mensaje no lo dice.');
    parts.push('Tú confirmas cada respuesta antes de ver el resultado.');
    return parts.join(' ');
  }

  /* ---------- Respuesta de la IA (función de Netlify) ---------- */

  function oneOf(v, list, fallback) { return list.indexOf(v) > -1 ? v : fallback; }

  /* Convierte la salida estructurada de la IA al mismo formato que analyze().
     Las citas que no aparecen tal cual en el mensaje se descartan. */
  function fromModel(obj, rawText) {
    var text = String(rawText || '').slice(0, MAX_TEXT);
    var normText = normalize(text);
    var o = obj && typeof obj === 'object' ? obj : {};
    if (o.es_oferta === false || !isOnTopic(text)) return offTopic('ia');
    var answers = emptyAnswers();
    var findings = [];
    var notes = [];

    var quotes = {};
    (Array.isArray(o.evidencias) ? o.evidencias : []).slice(0, 12).forEach(function (e) {
      if (!e || typeof e.cita !== 'string' || typeof e.senal !== 'string') return;
      var cita = e.cita.trim().slice(0, 240);
      if (cita.length < 3 || normText.indexOf(normalize(cita)) === -1) return;
      if (!quotes[e.senal]) quotes[e.senal] = cita;
    });

    function add(field, value, senal, detail) {
      answers[field] = value;
      findings.push({ field: field, label: LABELS[field], value: value, quote: quotes[senal] || '', detail: detail || '' });
    }

    if (typeof o.monto === 'number' && o.monto > 0 && o.monto < 1e9) {
      add('amount', numberText(o.monto), 'monto');
      if (o.moneda === 'USD') notes.push('El monto parece estar en dólares. La evaluación lo muestra en soles: revisa la cifra antes de continuar.');
    }
    if (typeof o.rentabilidad === 'number' && o.rentabilidad > 0 && o.rentabilidad < 10000) {
      var period = oneOf(o.periodo, ['mensual', 'anual', 'semanal', 'diario', 'trimestral'], '');
      var value = o.rentabilidad;
      var detail = '';
      if (period === 'semanal' || period === 'diario' || period === 'trimestral') {
        value = toMonthly(o.rentabilidad, period);
        detail = 'Te prometen ' + numberText(o.rentabilidad) + ' % ' + period + ': equivale a cerca de ' + (Math.round(value * 10) / 10) + ' % mensual.';
        period = 'mensual';
      }
      add('rate', numberText(value), 'rentabilidad', detail);
      if (period) answers.period = period;
    }
    if (typeof o.empresa === 'string' && o.empresa.trim()) answers.name = o.empresa.trim().slice(0, 80);
    if (typeof o.ruc === 'string' && /^(10|15|16|17|20)\d{9}$/.test(o.ruc.trim())) add('ruc', o.ruc.trim(), 'ruc');

    if (o.presion === 'si') add('pressure', 'si', 'presion');
    if (o.referidos === 'si') add('referrals', 'si', 'referidos');
    if (o.garantia === 'si') add('guaranteed', 'si', 'garantia');
    if (o.contrato === 'dice_sin_contrato') add('contract', 'no', 'contrato');
    else if (o.contrato === 'menciona_contrato') add('contract', 'si', 'contrato', 'Mencionan un contrato. Pídelo y léelo completo: tener contrato tampoco basta.');

    if (o.registro === 'niega_registro') add('registered', 'no', 'registro');
    else if (o.registro === 'afirma_registrado') add('registered', 'nose', 'registro', 'Dicen que está registrada. Compruébalo tú en los registros oficiales antes de marcar “Sí”.');
    else add('registered', 'nose', 'registro', 'El mensaje no dice si figura en la SMV o la SBS. Verifícalo antes de responder.');

    (Array.isArray(o.temas) ? o.temas : []).forEach(function (t) {
      TOPICS.forEach(function (topic) { if (topic.id === t && notes.indexOf(topic.note) === -1) notes.push(topic.note); });
    });

    return finish(answers, findings, notes, 'ia', safeExplanation(o.explicacion));
  }

  function validText(text) {
    var t = String(text || '').trim();
    if (t.length < MIN_TEXT) return 'Pega o dicta el mensaje completo de la oferta (al menos unas palabras).';
    if (t.length > MAX_TEXT) return 'El mensaje es muy largo. Pega hasta ' + MAX_TEXT + ' caracteres.';
    return '';
  }

  return {
    analyze: analyze,
    fromModel: fromModel,
    validText: validText,
    isOnTopic: isOnTopic,
    offTopic: offTopic,
    safeExplanation: safeExplanation,
    OFF_TOPIC_MSG: OFF_TOPIC_MSG,
    normalize: normalize,
    toMonthly: toMonthly,
    parseAmount: parseAmount,
    LABELS: LABELS,
    REQUIRED: REQUIRED,
    MAX_TEXT: MAX_TEXT,
    MIN_TEXT: MIN_TEXT
  };
});
