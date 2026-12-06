/* InvestCheck — idiomas (US42 inglés, US43 quechua).
   El texto base está en español. Se traduce por coincidencia exacta de cada texto; lo que no esté en el
   diccionario se queda en español. Así nunca se muestra un texto roto ni inventado.
   QUECHUA: quechua sureño (Cusco-Collao). Cubre las pantallas principales; conviene la revisión de un hablante nativo. */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.InvestCheckI18n = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  var LANGS = [
    { code: 'es', label: 'Español (Perú)' },
    { code: 'en', label: 'English' },
    { code: 'qu', label: 'Runasimi (quechua)' }
  ];

  var EN = {
    /* Navegación y pie */
    'Saltar al contenido': 'Skip to content',
    'Evaluar oferta': 'Check an offer',
    'Aprende': 'Learn',
    'Señales de alerta': 'Warning signs',
    'Verificar emisor': 'Verify the issuer',
    'Nosotros': 'About us',
    'Ayuda': 'Help',
    'Escuchar': 'Listen',
    'Detener': 'Stop',
    'En video': 'On video',
    'Conoce InvestCheck en dos minutos': 'Meet InvestCheck in two minutes',
    'El problema que atendemos, cómo funciona la evaluación y qué muestra el resultado.': 'The problem we address, how the check works and what the result shows.',
    '¿Prefieres leer? ': 'Prefer to read? ',
    'Conoce al equipo y el proyecto': 'Meet the team and the project',
    'Conoce al equipo': 'Meet the team',
    'Ajustes': 'Settings',
    'Iniciar evaluación': 'Start check',
    'Iniciar': 'Start',
    'Plataforma': 'Platform',
    'Proyecto': 'Project',
    'Centro de ayuda': 'Help center',
    'Contacto': 'Contact',
    'Código en GitHub': 'Code on GitHub',
    'Revisa antes de invertir. Una plataforma educativa para entender el riesgo de una oferta antes de comprometer tu dinero.': 'Check before you invest. An educational platform to understand the risk of an offer before you commit your money.',
    'InvestCheck es educativa. No es un bróker, no recomienda invertir ni dejar de invertir y no reemplaza a un asesor regulado. Tus respuestas se guardan solo en tu navegador.': 'InvestCheck is educational. It is not a broker, it does not recommend investing or not investing, and it does not replace a regulated advisor. Your answers are saved only in your browser.',
    /* Inicio */
    'Educación sobre riesgo de inversión': 'Investment risk education',
    'Antes de invertir tus ahorros, revisa la oferta.': 'Before you invest your savings, check the offer.',
    'Responde unas preguntas y descubre si una oportunidad muestra señales de alerta. Gratis, en 5 minutos y sin conocimientos financieros.': 'Answer a few questions and find out whether an opportunity shows warning signs. Free, in 5 minutes, no financial knowledge needed.',
    '¿Cómo funciona?': 'How does it work?',
    'Señales que revisamos': 'Signs we check',
    'Rentabilidad prometida': 'Promised return',
    'Registro en SMV / SBS': 'SMV / SBS registration',
    'Presión para decidir rápido': 'Pressure to decide fast',
    'Captación por referidos': 'Referral recruiting',
    'Tres pasos para revisar una oferta': 'Three steps to check an offer',
    'Revisa antes de decidir': 'Check before you decide',
    'Lo que suelen preguntarnos': 'Frequently asked questions',
    /* Evaluar */
    'Evalúa una oferta de inversión': 'Check an investment offer',
    'Responde 4 pasos cortos. Revisamos 6 señales de alerta y te decimos qué verificar. No guardamos tus datos fuera de tu navegador.': 'Answer 4 short steps. We review 6 warning signs and tell you what to verify. We do not store your data outside your browser.',
    'Responde 4 pasos cortos. Revisamos 6 señales de alerta y te decimos qué verificar. Si no creas una cuenta, tus datos no salen de tu navegador.': 'Answer 4 short steps. We review 6 warning signs and tell you what to verify. If you do not create an account, your data stays in your browser.',
    'La oferta': 'The offer',
    'Quién la ofrece': 'Who is offering it',
    'Cómo te la presentan': 'How it is presented to you',
    'Documentos y revisión': 'Documents and review',
    'Continuar': 'Continue',
    'Atrás': 'Back',
    'Cambiar': 'Change',
    'Historial': 'History',
    'Borrar historial': 'Clear history',
    'Ver resultado': 'View result',
    'Eliminar': 'Delete',
    'Cancelar': 'Cancel',
    'Resultado de tu evaluación': 'Your check result',
    'Riesgo bajo': 'Low risk',
    'Riesgo medio': 'Medium risk',
    'Riesgo alto': 'High risk',
    'Ver qué verificar': 'See what to verify',
    'Iniciar otra evaluación': 'Start another check',
    'Guardar como PDF': 'Save as PDF',
    'Qué verificar antes de decidir': 'What to verify before you decide',
    'Cómo verificar al emisor': 'How to verify the issuer',
    'Entender las señales': 'Understand the signs',
    'Este resultado es educativo. No es una recomendación de inversión ni una opinión legal o financiera.': 'This result is educational. It is not investment advice nor a legal or financial opinion.',
    'Aún no tienes evaluaciones.': 'You have no checks yet.',
    'Iniciar la primera': 'Start the first one',
    'Comparar evaluaciones': 'Compare checks',
    'Exportar historial': 'Export history',
    'Recordarme': 'Remind me',
    '¿Te fue útil este resultado?': 'Was this result useful?',
    'Enviar': 'Send',
    'Gracias por tu opinión.': 'Thanks for your feedback.',
    "Recibe este resumen en tu correo": "Get this summary by email",
    "Te enviamos el nivel de riesgo, las señales y qué verificar. No guardamos tu correo.": "We send you the risk level, the signs and what to verify. We do not store your email.",
    "Tu correo": "Your email",
    "Enviar a mi correo": "Send to my email",
    "Enviando…": "Sending…",
    /* Aprende */
    'Entiende los términos antes de decidir': 'Understand the terms before you decide',
    'Tu avance': 'Your progress',
    'Lecciones': 'Lessons',
    'Casos recientes': 'Recent cases',
    'Marcar como completada': 'Mark as completed',
    'Pendiente': 'Pending',
    'Completada': 'Completed',
    /* Verificar */
    'Comprueba quién te ofrece la inversión': 'Check who is offering you the investment',
    'Paso a paso': 'Step by step',
    'Revisar RUC': 'Check RUC',
    'RUC de la empresa': 'Company RUC',
    'Escanear QR': 'Scan QR',
    'Nombre comercial': 'Business name',
    'Sanciones públicas': 'Public sanctions',
    /* Ajustes */
    'Idioma': 'Language',
    'Alto contraste': 'High contrast',
    'Reducir movimiento': 'Reduce motion',
    'Ver tutorial': 'View tutorial',
    'Cerrar': 'Close',
    'Mejora la lectura con colores más intensos (contraste mínimo 7:1).': 'Improves readability with stronger colors (minimum 7:1 contrast).',
    'Las transiciones aparecen de inmediato.': 'Transitions appear immediately.',
    'Accesibilidad': 'Accessibility',
    /* Ayuda */
    'Escríbenos': 'Write to us',
    'Enviar mensaje': 'Send message',
    'Siguiente': 'Next',
    'Saltar': 'Skip',
    'Comenzar': 'Get started'
  };

  /* Quechua sureño (Cusco-Collao), alfabeto oficial del Minedu (tres vocales).
     Cubre navegación, evaluación, resultado, Aprende, Verificar, Ajustes y Ayuda. Las siglas (SMV, SBS, RUC)
     y préstamos de uso común (oferta, riesgo, empresa) se mantienen como los usan los hablantes.
     Lo que no está aquí se muestra en español. Conviene que un hablante nativo lo revise. */
  var QU = {
    /* Navegación y pie */
    'Saltar al contenido': 'Willakuykunaman riy',
    'Evaluar oferta': 'Ofertata qhaway',
    'Aprende': 'Yachay',
    'Señales de alerta': 'Willakuq unanchakuna',
    'Verificar emisor': 'Empresata qhaway',
    'Nosotros': 'Ñuqayku',
    'Ayuda': 'Yanapay',
    'Escuchar': 'Uyariy',
    'Detener': 'Sayachiy',
    'Ajustes': 'Allichay',
    'Iniciar evaluación': 'Qhawayta qallariy',
    'Iniciar': 'Qallariy',
    'Proyecto': 'Ruraykuna',
    'Centro de ayuda': 'Yanapay wasi',
    'Contacto': 'Rimanakuy',
    'Código en GitHub': 'GitHub-pi código',
    'Revisa antes de invertir. Una plataforma educativa para entender el riesgo de una oferta antes de comprometer tu dinero.': 'Manaraq qullqiykita churachkaspa, qhaway. Yachachiq plataformam, huk ofertapa riesgonta hamut\'anaykipaq manaraq qullqiykita quchkaspa.',
    'InvestCheck es educativa. No es un bróker, no recomienda invertir ni dejar de invertir y no reemplaza a un asesor regulado. Tus respuestas se guardan solo en tu navegador.': 'InvestCheck yachachinallapaqmi. Manam brókerchu, manam qullqi churayta kamachinchu nitaq hark\'anchu, manataq kamachisqa yuyaychaqpa rantinchu. Kutichiyniykikunaqa navegadorniykillapim waqaychakun.',
    /* Inicio */
    'Educación sobre riesgo de inversión': 'Qullqi churaypa riesgonmanta yachachiy',
    'Antes de invertir tus ahorros, revisa la oferta.': 'Waqaychasqa qullqiykita manaraq churachkaspa, ofertata qhaway.',
    'Responde unas preguntas y descubre si una oportunidad muestra señales de alerta. Gratis, en 5 minutos y sin conocimientos financieros.': 'Wakin tapukuykunata kutichiy, hinaspa yachanki huk ofertapi willakuq unanchakuna kasqanta. Mana qullqiyuq, 5 minutollapi, mana qullqimanta yachaspapas.',
    '¿Cómo funciona?': '¿Imaynatam llamk\'an?',
    'Señales que revisamos': 'Qhawasqayku unanchakuna',
    'Rentabilidad prometida': 'Prometesqa miray',
    'Registro en SMV / SBS': 'SMV / SBS-pi qillqasqa',
    'Presión para decidir rápido': 'Utqaylla akllanaykipaq tanqasqa',
    'Captación por referidos': 'Riqsisqakunawan runa huñuy',
    'Tres pasos para revisar una oferta': 'Kimsa puriy huk ofertata qhawanapaq',
    'Revisa antes de decidir': 'Manaraq akllachkaspa qhaway',
    'Lo que suelen preguntarnos': 'Sapa kuti tapuwasqaykuna',
    /* Evaluar */
    'Evalúa una oferta de inversión': 'Qullqi churay ofertata qhaway',
    'Responde 4 pasos cortos. Revisamos 6 señales de alerta y te decimos qué verificar. No guardamos tus datos fuera de tu navegador.': '4 pisi puriykunata kutichiy. 6 willakuq unanchakunata qhawayku, hinaspa ima qhawanaykita willayku. Mana willakuyniykikunata navegadorniykimanta hawapi waqaychaykuchu.',
    'La oferta': 'Oferta',
    'Quién la ofrece': 'Pim ofrecesunki',
    'Cómo te la presentan': 'Imaynatam rikuchisunki',
    'Documentos y revisión': 'Qillqakuna, qhawaypas',
    'Continuar': 'Qatiy',
    'Atrás': 'Qhipaman',
    'Cambiar': 'Tikray',
    'Historial': 'Qhawasqakuna',
    'Borrar historial': 'Qhawasqakunata pichay',
    'Ver resultado': 'Lluqsisqanta qhaway',
    'Eliminar': 'Chinkachiy',
    'Cancelar': 'Saqiy',
    'Resultado de tu evaluación': 'Qhawasqaykip lluqsisqan',
    'Riesgo bajo': 'Pisi riesgo',
    'Riesgo medio': 'Chawpi riesgo',
    'Riesgo alto': 'Hatun riesgo',
    'Ver qué verificar': 'Ima qhawanaykita qhaway',
    'Iniciar otra evaluación': 'Huk qhawayta qallariy',
    'Guardar como PDF': 'PDF hina waqaychay',
    'Qué verificar antes de decidir': 'Manaraq akllachkaspa ima qhawanaykipaq',
    'Cómo verificar al emisor': 'Imaynatam empresata qhawanki',
    'Entender las señales': 'Unanchakunata hamut\'ay',
    'Este resultado es educativo. No es una recomendación de inversión ni una opinión legal o financiera.': 'Kay lluqsisqanqa yachachinallapaqmi. Manam qullqi churanapaq kamachiychu, manataq leypa nitaq qullqipa yuyaychakuyninchu.',
    'Aún no tienes evaluaciones.': 'Manaraqmi qhawasqayki kanchu.',
    'Iniciar la primera': 'Ñawpaq kaqta qallariy',
    'Comparar evaluaciones': 'Qhawasqakunata tupachiy',
    'Exportar historial': 'Qhawasqakunata urquy',
    'Recordarme': 'Yuyarichiway',
    '¿Te fue útil este resultado?': '¿Kay lluqsisqan yanapasunkichu?',
    'Enviar': 'Apachiy',
    'Gracias por tu opinión.': 'Yusulpayki yuyayniykimanta.',
    /* Aprende */
    'Entiende los términos antes de decidir': 'Manaraq akllachkaspa simikunata hamut\'ay',
    'Tu avance': 'Puriyniyki',
    'Lecciones': 'Yachaykuna',
    'Casos recientes': 'Kunan pasakusqankuna',
    'Marcar como completada': 'Tukusqa hina churay',
    'Pendiente': 'Manaraq',
    'Completada': 'Tukusqa',
    /* Verificar */
    'Comprueba quién te ofrece la inversión': 'Qhaway pim qullqi churayta ofrecesunki',
    'Paso a paso': 'Huk-hukmanta',
    'Revisar RUC': 'RUC-ta qhaway',
    'RUC de la empresa': 'Empresap RUC-nin',
    'Escanear QR': 'QR-ta qhaway',
    'Nombre comercial': 'Rantinakuy suti',
    'Sanciones públicas': 'Riqsisqa muchuchiykuna',
    /* Ajustes */
    'Idioma': 'Simi',
    'Tema': 'Llimp\'i',
    'Claro': 'K\'anchay',
    'Oscuro': 'Tutayaq',
    'Sistema': 'Equipop hina',
    'Alto contraste': 'Sinchi llimp\'ikuna',
    'Reducir movimiento': 'Kuyuyta pisiyachiy',
    'Avisos de ofertas parecidas': 'Kaqlla ofertakunamanta willay',
    'Lectura': 'Ñawinchay',
    'Modo dislexia': 'Dislexiapaq',
    'Tamaño del texto': 'Qillqap hatun-kaynin',
    'Guía de lectura': 'Ñawinchanapaq siq\'i',
    'Instalar la app': 'App-ta churay',
    'Ver tutorial': 'Yachachiyta qhaway',
    'Cerrar': 'Wichq\'ay',
    'Mejora la lectura con colores más intensos (contraste mínimo 7:1).': 'Sinchi llimp\'ikunawan aswan allinta ñawinchanki (pisillanpas 7:1).',
    'Las transiciones aparecen de inmediato.': 'Kuyuykuna chaylla rikhurinku.',
    'Accesibilidad': 'Llapanpaq',
    /* Inicio, señales y formulario de evaluación */
    "evaluación": "qhawayta",
    "Las 6 señales que revisamos": "6 unanchakuna qhawasqayku",
    "El problema": "Sasachakuy",
    "Cuesta distinguir una buena oferta de una trampa": "Sasam allin ofertata q'utuq ofertamanta t'aqay",
    "Cómo funciona": "Imaynatam llamk'an",
    "Cuéntanos la oferta": "Ofertata willawayku",
    "Revisamos 6 señales": "6 unanchakunata qhawayku",
    "Ves tu resultado": "Lluqsisqanta rikunki",
    "Ver las 6 señales": "6 unanchakunata qhaway",
    "Un resultado claro": "Sut'i lluqsisqa",
    "Lo que revisamos en cada oferta": "Sapa ofertapi qhawasqayku",
    "Qué hacer": "Imata ruranaykipaq",
    "Ver la señal completa": "Llapan unanchata qhaway",
    "Cómo verificar": "Imaynata qhawanapaq",
    "Para quién es": "Pikunapaq",
    "Elige por dónde empezar": "Maymanta qallarinaykita akllay",
    "Evaluar una oferta": "Huk ofertata qhaway",
    "Verificar un emisor": "Huk empresata qhaway",
    "Ir a las lecciones": "Yachaykunaman riy",
    "¿Cuánto cuesta?": "¿Hayk'ataq chanin?",
    "Una evaluación toma unos 5 minutos y te da más claridad antes de decidir.": "Huk qhawayqa 5 minutollam, manaraq akllachkaspa aswan sut'ita rikunki.",
    "Rentabilidad irreal": "Mana chiqap miray",
    "Emisor no regulado": "Mana kamachisqa empresa",
    "No regulada": "Mana kamachisqa",
    "Presión de tiempo": "Pacha tanqay",
    "Ganancia garantizada": "Garantizasqa miray",
    "Sin garantía de ganancia": "Mana miray garantizasqa",
    "Contrato por escrito": "Qillqasqa contrato",
    "Sin contrato por escrito": "Mana qillqasqa contratoyuq",
    "¿Te llegó la oferta por mensaje?": "¿Ofertaqa mensajepi chayamusunkichu?",
    "Pégala o díctala y el asistente te ayuda a llenar la evaluación.": "Churay utaq rimay, asistentetaq qhawayta hunt'achinaykipaq yanapasunki.",
    "Mensaje de la oferta": "Ofertap mensajen",
    "Retomamos tu evaluación donde la dejaste.": "Qhawayniykita saqisqaykimanta qatiyku.",
    "Empezar de nuevo": "Musuqmanta qallariy",
    "Paso": "Puriy",
    "Monto que te piden invertir": "Hayk'a qullqita churanaykita mañasunki",
    "Ingresa el monto total en soles.": "Llapan qullqita solespi qillqay.",
    "Ingresa un monto mayor a cero.": "Ch'usaqmanta aswan qullqita qillqay.",
    "¿Cuánto te dijeron que ganarías? La rentabilidad es lo que ganas por tu dinero, como porcentaje.": "¿Hayk'ata mirachinaykita nisunki? Mirayqa qullqiykimanta tarisqaykim, porcentaje hina.",
    "Ingresa un porcentaje mayor a cero.": "Ch'usaqmanta aswan porcentajeta qillqay.",
    "¿Cada cuánto te prometen esa ganancia?": "¿Hayk'a kutitam chay mirayta prometesunki?",
    "Elige el periodo.": "Pachata akllay.",
    "Mensual": "Sapa killa",
    "Anual": "Sapa wata",
    "Nombre de la empresa o persona": "Empresap utaq runap sutin",
    "Te ayuda a reconocer esta evaluación en tu historial.": "Kay qhawayta qhawasqaykikunapi riqsinaykipaq yanapasunki.",
    "Tener RUC no significa estar autorizado a captar dinero.": "RUC-yuq kayqa manam qullqi huñunapaq kamachisqa kaychu.",
    "El RUC debe tener 11 dígitos.": "RUC-qa 11 yupayniyuq kanan.",
    "¿Figura en los registros de la SMV o la SBS?": "¿SMV utaq SBS-pa qillqasqanpi kachkanchu?",
    "La SMV y la SBS son las entidades que supervisan quién puede captar dinero del público. Si no lo has verificado, elige “No sé”.": "SMV, SBS-pas qhawanku pikuna runakunamanta qullqi huñuyta atinkuman. Manaraq qhawasqa kaspaqa, “Mana yachanichu” akllay.",
    "Sí": "Arí",
    "No": "Manam",
    "No sé": "Mana yachanichu",
    "Elige una opción.": "Hukta akllay.",
    "Cómo verificar en la SMV y la SBS": "Imaynata SMV-pi SBS-pipas qhawanapaq",
    "¿Te piden decidir rápido?": "¿Utqaylla akllanaykita mañasunkichu?",
    "Por ejemplo: “solo hasta el viernes” o “quedan pocos cupos”.": "Ahinata: “viernes p'unchawkamalla” utaq “pisi cuposllaña kachkan”.",
    "¿Ganas más si traes a otras personas?": "¿Huk runakunata pusamuspa aswan mirachinkichu?",
    "Pagos o beneficios por invitar a familiares o amigos.": "Ayllukunata utaq amigokunata invitasqaykimanta pago utaq beneficio.",
    "¿Te aseguran que no hay riesgo de perder?": "¿Mana chinkachinaykipaq riesgo kasqanta nisunkichu?",
    "Frases como “ganancia garantizada” o “inversión 100 % segura”.": "“Ganancia garantizada” utaq “inversión 100 % segura” nisqa rimaykuna.",
    "¿Hay un contrato por escrito?": "¿Qillqasqa contrato kanchu?",
    "Un documento con las condiciones, firmado o enviado por la empresa.": "Condicionkunayuq qillqa, empresap firmasqan utaq apachisqan.",
    "Se guarda solo en este navegador. Aparecen tus últimas 20 evaluaciones.": "Kay navegadorllapim waqaychakun. Qhipa 20 qhawasqaykikuna rikhurin.",
    "¿Eliminar?": "¿Chinkachinkichu?",
    /* Resultado de la evaluación */
    "Responde 4 pasos cortos. Revisamos 6 señales de alerta y te decimos qué verificar. Si no creas una cuenta, tus datos no salen de tu navegador.": "4 pisi puriykunata kutichiy. 6 willakuq unanchakunata qhawayku, hinaspa ima qhawanaykita willayku. Mana cuentata ruraspaqa, willakuyniykikunaqa manam navegadorniykimanta lluqsinchu.",
    "Solo analiza ofertas de inversión. No incluyas nombres, teléfonos ni otros datos personales.": "Qullqi churay ofertakunallatam qhawan. Ama sutikunata, teléfonokunata nitaq huk willakuyniykikunata churaychu.",
    "El análisis se hace en tu navegador: el texto no sale de tu equipo.": "Qhawayqa navegadorniykipim ruwakun: qillqaqa manam equipoykimanta lluqsinchu.",
    "Señal de alerta.": "Willakuq unancha.",
    "Señal de alerta": "Willakuq unancha",
    "No figura en SMV ni SBS. Solo las entidades autorizadas pueden captar dinero del público.": "Manam SMV-pi nitaq SBS-pi kanchu. Kamachisqa entidadkunallam runakunamanta qullqita huñuyta atinku.",
    "Te piden decidir rápido. Es una táctica para que no verifiques.": "Utqaylla akllanaykita mañasunki. Chayqa mana qhawanaykipaq yuyaymi.",
    "Ganas más si traes a otras personas. Es típico de esquemas piramidales.": "Huk runakunata pusamuspa aswan mirachinki. Chayqa esquema piramidalpa ruranmi.",
    "Te aseguran que no hay riesgo. Toda inversión puede perder valor.": "Mana riesgo kasqanta nisunki. Llapan qullqi churaymi chaninta chinkachinman.",
    "Sin documento no hay condiciones claras ni dónde reclamar.": "Mana qillqayuq kaspaqa, manam sut'i condicionkuna kanchu, nitaq maypi reclamanaykipas.",
    "Consulta el registro de la SMV y de la SBS. Si no figura, solo una entidad autorizada puede captar tu dinero.": "SMV-pa SBS-pa qillqasqanta qhaway. Mana kaptinqa, yuyariy: kamachisqa entidadllam qullqiykita huñuyta atin.",
    "Pide por escrito de dónde sale la ganancia y compárala con depósitos a plazo o fondos regulados.": "Maymanta miray lluqsisqanta qillqapi mañakuy, hinaspa depósitos a plazowan utaq kamachisqa fondokunawan tupachiy.",
    "Tómate unos días. Una oferta legítima puede esperar a que verifiques.": "Wakin p'unchawkunata hap'ikuy. Chiqap ofertaqa qhawanaykikama suyanmanmi.",
    "Pregunta qué producto real se vende. Si ganas más por traer personas, es señal de esquema piramidal.": "Tapukuy ima chiqap productotam rantinku. Runakunata pusamusqaykimanta aswan mirachinki chayqa, esquema piramidalpa unanchanmi.",
    "Recuerda que toda inversión puede perder valor. Pide las condiciones por escrito.": "Yuyariy: llapan qullqi churaymi chaninta chinkachinman. Condicionkunata qillqapi mañakuy.",
    "Pide el contrato y léelo completo antes de transferir dinero.": "Contratota mañakuy, hinaspa manaraq qullqita apachichkaspa llapanta ñawinchay.",
    "Si tienes dudas, habla con alguien de confianza que no gane con tu decisión o con un asesor autorizado.": "Iskayrayaspaqa, confianzayuq runawan rimay, pichus akllasqaykiwan mana mirachinqachu, utaq kamachisqa asesorwan.",
    "1 = nada útil, 5 = muy útil. Se guarda solo en este navegador.": "1 = mana yanapanchu, 5 = anchata yanapan. Kay navegadorllapim waqaychakun.",
    /* Resumen por correo */
    "Recibe este resumen en tu correo": "Kay lluqsisqanta correoykipi chaskiy",
    "Te enviamos el nivel de riesgo, las señales y qué verificar. No guardamos tu correo.": "Riesgota, unanchakunata, ima qhawanaykitapas apachiyku. Manam correoykita waqaychaykuchu.",
    "Tu correo": "Correoyki",
    "Enviar a mi correo": "Correoyman apachiy",
    "Enviando…": "Apachichkan…",
    /* Ayuda */
    'Escríbenos': 'Qillqamuwayku',
    'Enviar mensaje': 'Willakuyta apachiy',
    'Siguiente': 'Qatiq',
    'Saltar': 'Phinkiy',
    'Comenzar': 'Qallariy'
  };

  var DICT = { en: EN, qu: QU };

  function translate(text, lang) {
    var d = DICT[lang];
    if (!d) return text;
    var trimmed = String(text).trim();
    if (!trimmed || !Object.prototype.hasOwnProperty.call(d, trimmed)) return text;
    return String(text).replace(trimmed, d[trimmed]);
  }

  /* ---------- DOM (solo en el navegador) ---------- */

  var originals = typeof WeakMap !== 'undefined' ? new WeakMap() : null;
  var attrOriginals = typeof WeakMap !== 'undefined' ? new WeakMap() : null;
  var current = 'es';
  var observer = null;
  var ATTRS = ['aria-label', 'placeholder', 'title'];

  function applyNode(node, lang) {
    if (node.nodeType === 3) {
      var p = node.parentNode;
      if (p && /^(SCRIPT|STYLE|TEXTAREA)$/.test(p.nodeName)) return;
      if (p && p.closest && p.closest('[data-no-i18n]')) return;
      if (lang === 'es') {
        if (originals.has(node)) { node.nodeValue = originals.get(node); originals.delete(node); }
        return;
      }
      var src = originals.has(node) ? originals.get(node) : node.nodeValue;
      var out = translate(src, lang);
      if (out !== src) {
        if (!originals.has(node)) originals.set(node, src);
        if (node.nodeValue !== out) node.nodeValue = out;
      } else if (originals.has(node)) {
        node.nodeValue = originals.get(node); originals.delete(node);
      }
    } else if (node.nodeType === 1) {
      if (node.closest && node.closest('[data-no-i18n]')) return;
      ATTRS.forEach(function (a) {
        if (!node.hasAttribute(a)) return;
        var store = attrOriginals.get(node) || {};
        var src = Object.prototype.hasOwnProperty.call(store, a) ? store[a] : node.getAttribute(a);
        var out = lang === 'es' ? src : translate(src, lang);
        if (out !== src) { store[a] = src; attrOriginals.set(node, store); }
        else if (Object.prototype.hasOwnProperty.call(store, a)) { delete store[a]; }
        if (node.getAttribute(a) !== out) node.setAttribute(a, out);
      });
      for (var c = node.firstChild; c; c = c.nextSibling) applyNode(c, lang);
    }
  }

  function apply(rootNode, lang) {
    if (typeof document === 'undefined') return;
    applyNode(rootNode || document.body, lang || current);
  }

  function setLang(lang) {
    if (!DICT[lang] && lang !== 'es') lang = 'es';
    current = lang;
    document.documentElement.lang = lang === 'qu' ? 'qu' : lang;
    if (observer) observer.disconnect();
    apply(document.body, lang);
    if (lang !== 'es') watch();
  }

  /* Traduce también lo que el sitio dibuja después (resultado, historial, diálogos) */
  function watch() {
    if (typeof MutationObserver === 'undefined') return;
    observer = new MutationObserver(function (muts) {
      muts.forEach(function (m) {
        Array.prototype.forEach.call(m.addedNodes, function (n) { applyNode(n, current); });
      });
    });
    observer.observe(document.body, { childList: true, subtree: true });
  }

  return { LANGS: LANGS, translate: translate, setLang: setLang, apply: apply, get lang() { return current; } };
});
