# InvestCheck — revisa antes de invertir

Plataforma educativa que ayuda a personas sin formación financiera avanzada a evaluar el riesgo de una oportunidad de inversión antes de comprometer su dinero. No es un bróker ni recomienda productos: su valor es la claridad.

Curso **1ASI0385 – IHC y Tecnologías Móviles** (NRC 6373, ciclo 2026-10) · Universidad Peruana de Ciencias Aplicadas.

## Equipo

- Aguirre Gereda, Dylan José
- Llamocca Pachas, Amir Efraín
- Orellana Gutiérrez, Daniel Esteban
- Rada Orellana, Fernando Julián
- Rojas Camán, Christopher

## Componentes del proyecto

| Componente | Descripción |
|---|---|
| Design system | Tokens (`tokens.css` / `tokens.json`), marca, fuentes e íconos según las Style Guidelines |
| Landing Page | Sitio web responsivo (mobile-first) |
| Web app | Evaluación de ofertas por pasos, resultado de riesgo y lecciones |
| App móvil | Android (Material Design 3) como plataforma principal |
| Documentación | Informes del trabajo final (TB) |

## Sitio web

Sitio estático (HTML, CSS y JavaScript, sin paso de compilación). Las funciones que necesitan servidor (cuentas e IA) son opcionales y corren como funciones de Netlify; sin ellas, el sitio funciona igual en GitHub Pages.

| Página | Qué hace |
|---|---|
| `index.html` | Landing Page: hero, problema, cómo funciona, ejemplo de resultado, señales, FAQ |
| `evaluar.html` | Evaluación en 4 pasos, resultado de riesgo con 6 señales e historial local |
| `aprende.html` | 8 lecciones con progreso y quiz de autoevaluación |
| `senales.html` | Las 6 señales: qué son, por qué importan y qué hacer |
| `verificar.html` | Cómo verificar al emisor en SMV, SBS y SUNAT, y revisor de formato de RUC |
| `nosotros.html` | Misión, visión, valores, hallazgos de entrevistas y equipo |
| `cuenta.html` | Cuenta opcional: registro, inicio de sesión, historial en la nube, cerrar sesión y eliminar la cuenta |
| `apoyar.html` | Apoya el proyecto: pasarela de pago en modo de prueba (no cobra nada) |

```
assets/css/        tokens.css · base.css · components.css
assets/js/         main.js · risk.js · evaluar.js · verificar.js · aprende.js · voz.js · asistente*.js · senales3d.js · cuenta.js · pago*.js
assets/img/        isotipo, logotipo, favicon e íconos PNG de la app
manifest.webmanifest · sw.js   app instalable y uso sin conexión (PWA)
netlify/functions/ API: estado, registro, login, cuenta, apoyos y asistente
netlify/lib/       lógica de cuentas, conexión con la IA y utilidades
scripts/build.mjs  copia el sitio a dist/ para Netlify
tokens.json        mismos tokens que tokens.css, para Figma y las apps
tests/             pruebas con node:test
```

**Probar en local:** `npm start` y abrir http://localhost:8000 (solo el sitio). Para probar también las cuentas y la IA: `npm run dev` y abrir http://localhost:8888 (descarga la herramienta de Netlify la primera vez). **Pruebas:** `npm test` (Node 20 o superior).

**Publicar en Netlify (recomendado):** importar el repositorio en Netlify; `netlify.toml` ya define el build (`npm run build`), la carpeta `dist` y las funciones. Las cuentas usan Netlify Blobs y no necesitan configuración. Variables de entorno opcionales (*Site configuration → Environment variables*):

| Variable | Para qué |
|---|---|
| `IA_API_URL` | Dirección del endpoint de *chat completions* del proveedor de IA (cualquier proveedor compatible con ese formato) |
| `IA_API_KEY` | Clave del proveedor de IA |
| `IA_MODEL` | Nombre del modelo, según la documentación del proveedor |
| `IA_MAX_POR_HORA` / `IA_MAX_POR_DIA` | Límite de análisis con IA por persona y hora (20) y total por día (300), para cuidar el costo |
| `AUTH_SECRET` | Opcional. Secreto para firmar las sesiones; si no se define, se genera uno y se guarda en Netlify Blobs |

Si faltan las tres variables `IA_*`, el asistente analiza el mensaje solo en el navegador, con reglas.

**Publicar en GitHub Pages:** Settings → Pages → *Deploy from a branch* → rama `main`, carpeta `/ (root)`. El sitio usa rutas relativas, así que funciona bajo `/Investcheck/`. Ahí no hay funciones: la página de cuenta lo explica y el asistente usa las reglas.

Notas para el equipo:

- El header y el footer están repetidos en cada `.html`. Si cambias un enlace de navegación, cámbialo en todas las páginas.
- Sin cuenta, los datos del usuario (borrador, historial, avance de lecciones, apoyos) viven solo en `localStorage`. Con cuenta, el historial y los apoyos se copian a Netlify Blobs; nunca se guardan datos de tarjetas.
- Tipografías e íconos se cargan desde Google Fonts (Plus Jakarta Sans, Inter y Material Symbols Rounded).
- `risk.js` define cómo se calcula el nivel de riesgo. Si se cambian los umbrales, actualizar también `senales.html` y `nosotros.html`.
- No hay fotografías de personas. Cuando el equipo tenga fotos propias o con licencia, agregarlas con texto alternativo (ver `assets/img/README.md`).

## Estrategia de ramas

Ver [CONTRIBUTING.md](CONTRIBUTING.md) para el flujo completo.

| Rama | Propósito |
|---|---|
| `main` | Versión estable, lista para entregar. Solo recibe merges desde `develop` |
| `develop` | Integración del trabajo del equipo |
| `feature/design-tokens` | `tokens.css` / `tokens.json`: color, tipografía, espaciado, radios |
| `feature/brand-assets` | Logotipo, isotipo, fuentes (Plus Jakarta Sans, Inter) e íconos |
| `feature/landing-page` | Landing Page web (hero, navegación, secciones) |
| `feature/web-evaluation-flow` | Formulario de evaluación por pasos y tarjeta de resultado de riesgo |
| `feature/web-learn` | Sección "Aprende": lecciones y señales de alerta |
| `feature/risk-scoring` | Lógica de puntuación de riesgo y señales de alerta |
| `feature/registry-verification` | Consulta/enlace a registros oficiales SMV y SBS |
| `feature/android-app` | App Android: navegación inferior, evaluación, resultado, historial, perfil |
| `docs/trabajo-final` | Informes y entregables del curso (TB1, TB2, …) |

## Funciones ampliadas (US24 a US48)

Además del flujo de evaluación, el sitio incluye (todo en el navegador, sin servidor):

- Evaluar: aviso de oferta parecida, comparar evaluaciones, recordatorios con fecha límite, exportar el historial (CSV o PDF), calificar el resultado y encuesta breve.
- Ajustes: alto contraste, reducir movimiento, idioma (español, inglés y quechua sureño), avisos y tutorial.
- Centro de ayuda (`ayuda.html`): buscador de preguntas y formulario de soporte.
- Aprende: pestaña “Casos recientes” con fuentes oficiales de la SMV y la SBS.
- Señales de alerta: compartir una señal (enlace o imagen).
- Verificar emisor: escaneo de QR con RUC, búsqueda por nombre en la SUNAT y enlace a las sanciones de la SMV.

No se implementan US26 (necesita servidor) ni las historias de visión a futuro (US41, US49, US50). El quechua (variante sureña Cusco-Collao) cubre el menú, la evaluación, el resultado, Aprende, Verificar, Ajustes y Ayuda; conviene que lo revise un hablante nativo.

## Funciones agregadas a pedido del docente

- **Versión mobile instalable (PWA):** `manifest.webmanifest`, íconos y `sw.js`. Se instala desde Ajustes → “Instalar la app” (o el menú del navegador; en iPhone, Compartir → “Agregar a inicio”) y abre sin conexión.
- **Interfaz por voz (`voz.js`):** “Escuchar resultado” lee en voz alta el nivel de riesgo, las señales y qué verificar. En el asistente, “Dictar” permite dictar el mensaje de la oferta (Chrome, Edge y Safari; en otros navegadores el botón no aparece).
- **Interactividad 3D (`senales3d.js`):** en el inicio, las 6 señales son tarjetas que giran para mostrar “qué hacer” y se inclinan al mover el mouse. Respeta “Reducir movimiento” y funciona con teclado y lector de pantalla.
- **Agente IA (`asistente-core.js`, `asistente.js`, `netlify/functions/asistente.mjs`):** en Evaluar, la persona pega o dicta el mensaje que recibió; el asistente propone las respuestas con la frase del mensaje que las respalda y llena el formulario para que ella lo revise. Solo analiza ofertas de inversión: los textos de otros temas se rechazan antes de llegar a la IA, la IA tiene instrucciones de no responder nada más, y se descartan las citas que no están en el mensaje y las explicaciones que recomiendan invertir o califican una oferta como segura. Sin IA configurada, analiza con reglas en el navegador.
- **Login y registro (`cuenta.html`, US36–US38):** cuenta opcional con contraseña cifrada con scrypt, sesión firmada que vence en 7 días, bloqueo temporal tras 5 intentos fallidos, historial sincronizado entre dispositivos, cerrar sesión (con opción de borrar los datos del navegador) y eliminar la cuenta.
- **Pasarela de pago en modo de prueba (`apoyar.html`):** aporte voluntario con validación de tarjeta (Luhn, vencimiento, código), tarjetas de prueba para los caminos aprobado, rechazado y verificación del banco, y comprobante. Una tarjeta real nunca se procesa y el número no sale del navegador.
- **Resumen por correo (`netlify/functions/enviar-reporte.mjs`):** al terminar una evaluación, la persona puede recibir el resultado en su correo (nivel de riesgo, señales y qué verificar). El navegador envía solo las respuestas; el servidor las valida, recalcula el riesgo con `risk.js` y arma el correo, así no se puede usar para enviar otro contenido. Límite de 5 envíos por hora por IP y 3 por destinatario. No se guarda el correo. Se envía con una cuenta de Gmail del proyecto mediante una contraseña de aplicación: variables `CORREO_USUARIO` y `CORREO_CLAVE` en Netlify. Sin ellas, la opción no aparece.

## Accesibilidad e inclusión

Todo se configura en Ajustes (ícono de controles en el encabezado) y se guarda en el navegador:

- **Modo dislexia:** fuente Atkinson Hyperlegible, más espacio entre letras, palabras y líneas, y sin cursivas.
- **Tamaño del texto:** A−, A, A+ y A++ escalan todo el sitio; con texto grande el escritorio usa el menú desplegable.
- **Guía de lectura:** una franja resalta la línea donde está el cursor o el dedo.
- **Tema:** Claro, Oscuro o Sistema (sigue la configuración del equipo). El alto contraste tiene prioridad.
- **Escuchar (`escuchar.js`):** cada lección de Aprende, cada señal de alerta y cada pregunta frecuente tiene un botón para oírla en voz alta.
- **Glosario emergente (`glosario.js`):** la primera vez que aparecen SMV, SBS, SUNAT, RUC, rentabilidad, liquidez, esquema piramidal, emisor, diversificación, comisiones o interés compuesto, se subrayan; al tocarlos se muestra una definición corta (solo en español).

Pruebas: `npm test` (75 pruebas unitarias: riesgo, RUC, funciones ampliadas, asistente, IA, cuentas, pagos, glosario y correo). La prueba de extremo a extremo está en `tests/e2e/e2e.js` y necesita Playwright y un servidor local (`npm start`).
