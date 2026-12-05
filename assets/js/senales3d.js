/* InvestCheck — tarjetas 3D de las señales de alerta (inicio).
   Cada tarjeta gira para mostrar "qué hacer" y se inclina en 3D al mover el mouse.
   La cara oculta queda inerte (no recibe foco ni la lee el lector de pantalla).
   Con "Reducir movimiento" el giro es inmediato y no hay inclinación. */
(function () {
  'use strict';

  var cards = document.querySelectorAll('.flip-card');
  if (!cards.length) return;
  var html = document.documentElement;

  function reduced() {
    return html.classList.contains('reduce-motion') ||
      (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  }

  function hide(face, hidden) {
    if (hidden) { face.setAttribute('inert', ''); face.setAttribute('aria-hidden', 'true'); }
    else { face.removeAttribute('inert'); face.removeAttribute('aria-hidden'); }
  }

  Array.prototype.forEach.call(cards, function (card) {
    var front = card.querySelector('.flip-front');
    var back = card.querySelector('.flip-back');
    var buttons = card.querySelectorAll('.flip-btn');
    if (!front || !back) return;

    var flipping = false;

    function set(flipped, moveFocus) {
      // Durante el giro se pausa la inclinación para que la animación sea completa
      flipping = true;
      card.classList.remove('is-tilting');
      window.setTimeout(function () { flipping = false; }, 600);
      card.classList.toggle('is-flipped', flipped);
      hide(front, flipped);
      hide(back, !flipped);
      Array.prototype.forEach.call(buttons, function (b) { b.setAttribute('aria-expanded', String(flipped)); });
      if (moveFocus) {
        var target = (flipped ? back : front).querySelector('.flip-btn');
        if (target) target.focus({ preventScroll: true });
      }
    }

    Array.prototype.forEach.call(buttons, function (b) {
      b.addEventListener('click', function () { set(!card.classList.contains('is-flipped'), true); });
    });
    card.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && card.classList.contains('is-flipped')) set(false, true);
    });

    /* Inclinación 3D siguiendo el puntero (solo mouse o lápiz, no táctil) */
    card.addEventListener('pointermove', function (e) {
      if (e.pointerType === 'touch' || reduced() || flipping) return;
      var r = card.getBoundingClientRect();
      var x = (e.clientX - r.left) / r.width - 0.5;
      var y = (e.clientY - r.top) / r.height - 0.5;
      card.style.setProperty('--tilt-y', (x * 12).toFixed(2) + 'deg');
      card.style.setProperty('--tilt-x', (-y * 12).toFixed(2) + 'deg');
      card.classList.add('is-tilting');
    });
    card.addEventListener('pointerleave', function () {
      card.style.setProperty('--tilt-y', '0deg');
      card.style.setProperty('--tilt-x', '0deg');
      card.classList.remove('is-tilting');
    });

    set(false, false);
  });

  Array.prototype.forEach.call(document.querySelectorAll('.flip-grid'), function (g) { g.classList.add('flip-ready'); });
  Array.prototype.forEach.call(document.querySelectorAll('.flip-hint'), function (h) { h.hidden = false; });
})();
