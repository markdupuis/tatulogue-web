// The Spanish (Mexico) tattoo style quiz at /que-estilo-de-tatuaje-va-contigo,
// for tattoo fans in Mexico. The English quiz is /tattoo-style-quiz
// (lib/styleQuiz.js); the two name each other with hreflang, and so does each
// pair of result pages.
//
// Same questions, same answers, same points and same tie order as the English
// quiz: every option here is matched to the English option with the same id,
// and the score comes from lib/styleQuiz.js itself (resultFor), so the same
// answers land on the same style in both languages. Only the words are new.
// tests/styleQuizEs.test.mjs walks every answer path in both.
//
// Each result has its own Spanish address (/que-estilo-de-tatuaje-va-contigo/
// <slug-es>) with its own share title, description and card
// (public/images/share/quiz-es/<slug-es>.jpg, made from text, the brand
// colours and the site's own logo by scripts/quiz-share-cards.mjs: no AI).
//
// Style names are the app's own Spanish labels (Tat-logue lib/l10n/app_es.arb,
// tattooStyle*), so a reader who opens the app's Tattoo Style filter in Spanish
// sees the same words. `appName` is the English name the app stores and shows
// in English.

import {
  QUESTIONS as EN_QUESTIONS,
  SHARE_CARD,
  SITE_URL,
  resultFor as enResultFor,
  resultPath as enResultPath,
  resultUrl as enResultUrl,
  scoreAnswers as enScoreAnswers,
} from './styleQuiz.js';

export { SHARE_CARD, SITE_URL };

export const QUIZ_ES_PATH = '/que-estilo-de-tatuaje-va-contigo';
export const QUIZ_ES_URL = `${SITE_URL}${QUIZ_ES_PATH}`;
export const QUIZ_EN_PATH = '/tattoo-style-quiz';
export const QUIZ_EN_URL = `${SITE_URL}${QUIZ_EN_PATH}`;

/**
 * The /app smart link's src for every app link on the Spanish quiz (src/worker.js
 * logs it in app_link_visits), named like the other Spanish pages' srcs.
 */
export const QUIZ_ES_SRC = 'es_test_estilo_mx';

/** The App Store country for the Spanish pages: iPhones open the Mexican store. */
export const APP_CC = 'mx';

/** English result slug -> Spanish result slug. */
export const ES_SLUG = {
  traditional: 'tradicional',
  'neo-traditional': 'neotradicional',
  'black-and-grey': 'negro-y-gris',
  realism: 'realismo',
  portrait: 'retrato',
  illustrative: 'ilustrativo',
  blackwork: 'blackwork',
  'fine-line': 'linea-fina',
};

/** Spanish result slug -> English result slug. */
export const EN_SLUG = Object.fromEntries(Object.entries(ES_SLUG).map(([en, es]) => [es, en]));

/**
 * The words for each result, keyed by the Spanish slug. `name` is the app's
 * Spanish label for the style tag; `inSentence` follows "tatuador de" and
 * "trabajo de"; `blurb` says no more than the English
 * quiz's blurb and the style's own page; `suits` and `ask` follow the
 * English style page (lib/styles.ts) line for line.
 */
export const RESULTS_ES = {
  tradicional: {
    en: 'traditional',
    name: 'Tradicional (Old School)',
    short: 'Tradicional',
    inSentence: 'estilo tradicional',
    tagline: 'Líneas gruesas, pocos colores y hecho para durar.',
    blurb:
      'Contornos negros gruesos, unos cuantos colores fuertes e imágenes clásicas: águilas, rosas, golondrinas, dagas. Formas simples que se siguen distinguiendo desde el otro lado del cuarto veinte años después.',
    suits: 'quieres un diseño que se distinga desde el otro lado del cuarto y se siga viendo bien en veinte años.',
    ask: [
      '¿Me enseñas líneas ya sanadas, y piezas de hace unos años?',
      '¿Esto es de tu flash o es un diseño a la medida?',
      '¿Atiendes sin cita para flash, y qué días?',
      '¿Qué tan chico puede ser antes de que las líneas se encimen?',
    ],
  },
  neotradicional: {
    en: 'neo-traditional',
    name: 'Neotradicional',
    short: 'Neotradicional',
    inSentence: 'estilo neotradicional',
    tagline: 'La estructura del old school, con más color y detalle.',
    blurb:
      'El contorno grueso del tradicional, con líneas más finas por dentro, degradados de color y sombras en capas. Animales estilizados, objetos ornamentados y temas míticos son lo suyo.',
    suits: 'quieres la estructura fuerte del tradicional con más color, profundidad y variedad de temas.',
    ask: [
      '¿Me enseñas tu trabajo neotradicional ya sanado?',
      '¿Cómo cuidas que los degradados de color no se ensucien con el tiempo?',
      '¿Cómo equilibras el detalle con el contorno grueso a este tamaño?',
      '¿Redibujarías mis referencias en tu propio estilo?',
    ],
  },
  'negro-y-gris': {
    en: 'black-and-grey',
    name: 'Negro y gris',
    short: 'Negro y gris',
    inSentence: 'negro y gris',
    tagline: 'Sombras suaves en tonos de negro.',
    blurb:
      'Se sombrea solo con tinta negra y sus grises, de lo suave y oscuro a lo fotorrealista. Nació del tatuaje en las cárceles y del tatuaje chicano de Los Ángeles, y muchos retratos fotorrealistas se hacen así.',
    suits: 'quieres retratos con sombras suaves, animales o algo que se vea como una foto o un dibujo a lápiz.',
    ask: [
      '¿Me enseñas negro y gris ya sanado, no solo fotos de tatuajes recién hechos?',
      '¿Cómo vas a dejar suficiente contraste para que se siga viendo claro en diez años?',
      'Si es una pieza grande, ¿en cuántas sesiones la dividirías?',
      '¿Trabajas con mi foto de referencia o la redibujas?',
    ],
  },
  realismo: {
    en: 'realism',
    name: 'Realismo',
    short: 'Realismo',
    inSentence: 'realismo',
    tagline: 'Tatuajes que parecen de la vida real.',
    blurb:
      'Hecho de sombras, luces y contraste para que se vea como una foto, en negro y gris o a color. Necesita tamaño, tiempo y un tatuador que se haya formado en el estilo.',
    suits: 'quieres tatuarte un retrato, a tu mascota o algo que parezca foto, y puedes darle tamaño y tiempo.',
    ask: [
      '¿Me enseñas realismo ya sanado del tamaño que quiero, no solo fotos de tatuajes recién hechos?',
      '¿Mi foto de referencia sirve? ¿Qué hace que una funcione en la piel?',
      '¿Negro y gris o color para este tema, y por qué?',
      '¿Cuántas sesiones va a llevar, y cada cuánto?',
    ],
  },
  retrato: {
    en: 'portrait',
    name: 'Retrato',
    short: 'Retrato',
    inSentence: 'retratos',
    tagline: 'Una cara, en la piel, bien hecha.',
    blurb:
      'El retrato de alguien que quieres o de tu ídolo, hiperrealista o más suelto y artístico según el tatuador. En una cara no hay dónde esconder un error, así que lo que más importa son sus retratos ya sanados.',
    suits: 'quieres llevar en la piel a alguien que amas, a tu mascota o a tu ídolo, y puedes darle al tatuador una buena foto, tamaño y tiempo.',
    ask: [
      '¿Me enseñas retratos tuyos ya sanados, no solo fotos de tatuajes recién hechos?',
      '¿Mi foto de referencia sirve? ¿Qué la haría mejor?',
      '¿Negro y gris o color para esta cara, y por qué?',
      '¿Qué tan grande tiene que ser, y cuántas sesiones va a llevar?',
    ],
  },
  ilustrativo: {
    en: 'illustrative',
    name: 'Ilustrativo',
    short: 'Ilustrativo',
    inSentence: 'estilo ilustrativo',
    tagline: 'El tatuaje que parece dibujado, no fotografiado.',
    blurb:
      'Se siente hecho a mano, como un grabado o una ilustración impresa: líneas, tramas y puntillismo. Criaturas míticas, calaveras y escenas de cuento son lo suyo.',
    suits: 'quieres algo que se vea dibujado: como grabado, boceto o ilustración de cuento, con una textura que se nota de cerca.',
    ask: [
      '¿Me enseñas piezas con tramas o dotwork ya sanadas, de un año o más?',
      '¿Lo dibujas a la medida o trabajas con flash?',
      '¿Qué tan grande tiene que ser para que el detalle de las líneas aguante?',
      '¿Tu trabajo ilustrativo es casi todo en negro, o le pones color?',
    ],
  },
  blackwork: {
    en: 'blackwork',
    name: 'Blackwork',
    short: 'Blackwork',
    inSentence: 'blackwork',
    tagline: 'Negro sólido, formas fuertes y piel sin tinta a propósito.',
    blurb:
      'Solo con tinta negra: contornos gruesos y negro sólido contra la piel que queda sin tinta entre ellos. Gráfico y oscuro, y todo en negro, la tinta de tatuaje más estable que hay.',
    suits: 'quieres un trabajo gráfico y fuerte que se distinga desde lejos y se mantenga oscuro por años.',
    ask: [
      '¿Me enseñas negro sólido tuyo ya sanado, sin partes disparejas?',
      '¿Cómo usarías los espacios sin tinta en este diseño?',
      'Para una pieza grande o un blackout, ¿cuántas sesiones llevaría?',
      '¿Esto podría tapar un tatuaje viejo, y cómo lo planearías?',
    ],
  },
  'linea-fina': {
    en: 'fine-line',
    name: 'Línea fina',
    short: 'Línea fina',
    inSentence: 'línea fina',
    tagline: 'Líneas delicadas, en chiquito y muy personales.',
    blurb:
      'Líneas muy finas, con una sola aguja o con unas pocas agujas pequeñas: letras, flores y plantas, dibujos pequeños de línea. Sutil y personal, y pide cuidarlo del sol y algún retoque de vez en cuando para que se mantenga nítido.',
    suits: 'quieres letras delicadas, flores o dibujos pequeños de línea, y no te molesta cuidarlo del sol y hacerte algún retoque.',
    ask: [
      '¿Me enseñas línea fina tuya ya sanada, de un año o más?',
      '¿Una sola aguja o un grupo pequeño para este diseño, y por qué?',
      '¿Qué tan grande tiene que ser para que las líneas no se cierren?',
      '¿Haces retoques, y cuánto cuestan?',
    ],
  },
};

export const RESULT_SLUGS_ES = Object.keys(RESULTS_ES);

/** Spanish words for each question and answer, by the English ids. */
const WORDS = {
  wall: {
    q: '¿Cuál de estos colgarías en tu pared?',
    options: {
      flash: 'Una hoja de flash: águilas, rosas, dagas',
      photo: 'Una foto que parece casi real',
      etching: 'Un grabado antiguo o un dibujo de cuento',
      print: 'Un póster gráfico en negro, bien marcado',
      sketch: 'Unas cuantas líneas delicadas a lápiz',
    },
  },
  colour: {
    q: '¿Con color o sin color?',
    options: {
      bright: 'Vivo y fuerte: rojo, amarillo, verde',
      blends: 'Color intenso que se difumina y brilla',
      grey: 'Tonos de gris',
      black: 'Solo tinta negra',
    },
  },
  lines: {
    q: '¿Qué tipo de líneas?',
    options: {
      thick: 'Gruesas y marcadas',
      thin: 'Finas y delicadas',
      none: 'Casi ninguna: mejor sombras suaves',
      mix: 'Contorno grueso con detalle fino adentro',
    },
  },
  subject: {
    q: '¿Qué te quieres tatuar?',
    options: {
      face: 'Una cara: alguien que quieres, o un ídolo',
      classic: 'Un clásico: ancla, golondrina, corazón',
      nature: 'Animales, flores, naturaleza',
      myth: 'Algo mítico, raro o salido de un cuento',
      pattern: 'Patrones, figuras, ornamentos',
      small: 'Una palabra, una fecha o un símbolo mini',
    },
  },
  size: {
    q: '¿De qué tamaño lo quieres?',
    options: {
      tiny: 'Mini: muñeca, tobillo, detrás de la oreja',
      palm: 'Del tamaño de tu palma, en brazo o pierna',
      big: 'Grande: media manga, muslo o espalda',
      cover: 'Grande y oscuro: mucho negro sólido',
    },
  },
  vibe: {
    q: 'Elige una vibra.',
    options: {
      timeless: 'Atemporal: se distingue desde lejos',
      moody: 'Suave y melancólico',
      dark: 'Oscuro y gráfico',
      subtle: 'Sutil y personal',
      storybook: 'De cuento, un poco raro',
      lush: 'Lleno de detalle y ornamento',
    },
  },
  sitting: {
    q: '¿Cuánto tiempo aguantas en la silla?',
    options: {
      quick: 'Rapidito: una sesión corta',
      afternoon: 'Una tarde, sin problema',
      sessions: 'Varias sesiones largas, si hace falta',
    },
  },
};

/**
 * The questions in Spanish: the English questions' ids and points, with the
 * words above. Built from EN_QUESTIONS so the points can never drift apart.
 */
export const QUESTIONS_ES = EN_QUESTIONS.map(question => {
  const words = WORDS[question.id];
  if (!words) throw new Error(`No Spanish words for question ${question.id}`);
  return {
    id: question.id,
    q: words.q,
    options: question.options.map(o => {
      const label = words.options[o.id];
      if (!label) throw new Error(`No Spanish words for answer ${question.id}/${o.id}`);
      return { id: o.id, label, points: o.points };
    }),
  };
});

/** The Spanish result slug a list of answers lands on: the English quiz's own score. */
export function resultForEs(answers) {
  return ES_SLUG[enResultFor(answers)];
}

/** Points per Spanish result, for the same answers. */
export function scoreAnswersEs(answers) {
  const en = enScoreAnswers(answers);
  return Object.fromEntries(Object.entries(en).map(([slug, pts]) => [ES_SLUG[slug], pts]));
}

export function resultPathEs(slug) {
  return `${QUIZ_ES_PATH}/${slug}`;
}

export function resultUrlEs(slug) {
  return `${SITE_URL}${resultPathEs(slug)}`;
}

/** The English result page that pairs with a Spanish one (hreflang). */
export function enResultUrlFor(slugEs) {
  const en = EN_SLUG[slugEs];
  return en ? enResultUrl(en) : null;
}

/** The English result path that pairs with a Spanish one. */
export function enResultPathFor(slugEs) {
  const en = EN_SLUG[slugEs];
  return en ? enResultPath(en) : null;
}

/** The Spanish result page that pairs with an English one (hreflang). */
export function esResultUrlFor(slugEn) {
  const es = ES_SLUG[slugEn];
  return es ? resultUrlEs(es) : null;
}

/** The Spanish result path that pairs with an English one. */
export function esResultPathFor(slugEn) {
  const es = ES_SLUG[slugEn];
  return es ? resultPathEs(es) : null;
}

/** The share card for a Spanish result, served from public/. */
export function shareImagePathEs(slug) {
  return `/images/share/quiz-es/${slug}.jpg`;
}

/** The Spanish quiz page's own share card. */
export const QUIZ_ES_SHARE_IMAGE = '/images/share/quiz-es/test.jpg';

/** The /app src for a Spanish result's own page, so app visits from shared results count apart. */
export function resultSrcEs(slug) {
  return `es_test_estilo_${slug.replace(/-/g, '_')}_mx`;
}

/** The /app link for a src, with the Mexican App Store for iPhones (as on the other Spanish pages). */
export function appHrefEs(src) {
  return `/app?src=${encodeURIComponent(src)}&cc=${APP_CC}`;
}

/** Title, description and share card for a Spanish result's own page. */
export function resultMetaEs(slug) {
  const r = RESULTS_ES[slug];
  if (!r) return null;
  return {
    title: `Mi estilo de tatuaje es ${r.short} | ¿Qué estilo de tatuaje va contigo? | Tatulogue`,
    ogTitle: `Mi estilo de tatuaje es ${r.short}. ¿Y el tuyo?`,
    description: `${r.tagline} ${r.blurb.split('. ')[0].replace(/\.$/, '')}. Haz el test gratis de ${QUESTIONS_ES.length} preguntas y descubre tu estilo.`,
    url: resultUrlEs(slug),
    image: `${SITE_URL}${shareImagePathEs(slug)}`,
    imageAlt: `Resultado del test de estilo de tatuaje de Tatulogue: ${r.short}. ${r.tagline}`,
  };
}
