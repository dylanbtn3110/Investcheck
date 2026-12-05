/* InvestCheck — interfaz por voz.
   Leer en voz alta (síntesis de voz del navegador, funciona sin internet en la mayoría de equipos)
   y dictar texto (reconocimiento de voz: Chrome, Edge y Safari; en otros navegadores se oculta). */
(function () {
  'use strict';

  var synth = window.speechSynthesis;
  var Recognition = window.SpeechRecognition || window.webkitSpeechRecognition;
  var store = window.InvestCheckStorage;
  var queue = [];
  var onDone = null;

  function lang() {
    var s = store ? store.get('investcheck.settings', {}) : {};
    return s && s.lang === 'en' ? 'en-US' : 'es-PE';
  }

  function pickVoice(code) {
    if (!synth) return null;
    var voices = synth.getVoices() || [];
    var base = code.slice(0, 2);
    return voices.filter(function (v) { return v.lang === code; })[0] ||
      voices.filter(function (v) { return v.lang && v.lang.toLowerCase().indexOf(base) === 0 && /latin|419|mx|us|pe/i.test(v.lang + v.name); })[0] ||
      voices.filter(function (v) { return v.lang && v.lang.toLowerCase().indexOf(base) === 0; })[0] || null;
  }

  /* Algunos navegadores cortan las lecturas largas: se lee frase por frase */
  function chunks(text) {
    var parts = String(text || '').replace(/\s+/g, ' ').match(/[^.!?;:]+[.!?;:]*/g) || [];
    return parts.map(function (p) { return p.trim(); }).filter(Boolean);
  }

  function next() {
    if (!queue.length) {
      var done = onDone;
      onDone = null;
      if (done) done();
      return;
    }
    var u = new window.SpeechSynthesisUtterance(queue.shift());
    var code = lang();
    u.lang = code;
    var voice = pickVoice(code);
    if (voice) u.voice = voice;
    u.rate = 0.95;
    u.onend = next;
    u.onerror = function () { queue = []; next(); };
    synth.speak(u);
  }

  function speak(text, done) {
    stop();
    queue = chunks(text);
    onDone = done || null;
    next();
  }

  function stop() {
    queue = [];
    var done = onDone;
    onDone = null;
    if (synth && (synth.speaking || synth.pending)) synth.cancel();
    if (done) done();
  }

  function speaking() { return !!(synth && (synth.speaking || synth.pending)); }

  /* Dicta texto. opts: onresult(textoFinal, textoParcial), onend(textoFinal), onerror(codigo) */
  function listen(opts) {
    if (!Recognition) return null;
    opts = opts || {};
    var rec = new Recognition();
    rec.lang = lang();
    rec.interimResults = true;
    rec.continuous = true;
    rec.maxAlternatives = 1;
    var finalText = '';
    rec.onresult = function (e) {
      var interim = '';
      for (var i = e.resultIndex; i < e.results.length; i++) {
        var t = e.results[i][0].transcript;
        if (e.results[i].isFinal) finalText += t.trim() + ' ';
        else interim += t;
      }
      if (opts.onresult) opts.onresult(finalText.trim(), interim.trim());
    };
    rec.onerror = function (e) { if (opts.onerror) opts.onerror(e.error || 'error'); };
    rec.onend = function () { if (opts.onend) opts.onend(finalText.trim()); };
    try { rec.start(); } catch (err) { if (opts.onerror) opts.onerror('start'); return null; }
    return { stop: function () { try { rec.stop(); } catch (err) { /* ya terminó */ } } };
  }

  var ERRORS = {
    'not-allowed': 'Permite el uso del micrófono para dictar, o escribe el mensaje.',
    'service-not-allowed': 'Este navegador no permite dictar. Escribe o pega el mensaje.',
    'no-speech': 'No escuchamos nada. Toca “Dictar” y vuelve a intentarlo.',
    'audio-capture': 'No encontramos un micrófono en este equipo.',
    network: 'El dictado necesita conexión a internet y no funciona en todos los navegadores. Escribe o pega el mensaje.'
  };
  function errorText(code) {
    return ERRORS[code] || 'No pudimos usar el micrófono. Escribe o pega el mensaje.';
  }

  if (synth) {
    // Las voces se cargan después en Chrome; se piden una vez para tenerlas listas
    synth.getVoices();
    window.addEventListener('pagehide', stop);
  }

  window.InvestCheckVoice = {
    canSpeak: !!(synth && window.SpeechSynthesisUtterance),
    canListen: !!Recognition,
    speak: speak,
    stop: stop,
    speaking: speaking,
    listen: listen,
    errorText: errorText
  };
})();
