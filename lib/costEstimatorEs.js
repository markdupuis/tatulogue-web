// The Spanish (Mexico) tattoo cost calculator at
// /calculadora-de-precio-de-tatuajes, for tattoo fans in Mexico. The English
// calculator is /tattoo-cost-calculator; the two name each other with hreflang.
//
// Same numbers, same formula: every peso range comes from estimate() in
// lib/costEstimator.js with region 'mx', the same function the English page's
// "México (MXN)" button uses, so both pages always show the same range for the
// same choices. This file only holds the Spanish words, and the prices that
// Mexican studios publish themselves, which the page shows beside the guides'
// range but never mixes into it.
//
// Every figure below was read on MX_READ_ON, twice, from the page named beside
// it, and is written down as the page prints it. To update: re-read the pages,
// change the figures and MX_READ_ON together, and run `npm test`.
//
// Style names are the app's own Spanish labels (Tat-logue lib/l10n/app_es.arb,
// tattooStyle*), as on the Spanish style quiz.

import { MEXICO, MX_READ_ON, PLACEMENTS, SIZES, SOURCES, STYLES, estimate } from './costEstimator.js';

export { MX_READ_ON };

export const SITE_URL = 'https://tatulogue.com';
export const COST_ES_PATH = '/calculadora-de-precio-de-tatuajes';
export const COST_ES_URL = `${SITE_URL}${COST_ES_PATH}`;
export const COST_EN_PATH = '/tattoo-cost-calculator';
export const COST_EN_URL = `${SITE_URL}${COST_EN_PATH}`;

/**
 * The /app smart link's src for every app link on this page (src/worker.js
 * logs it in app_link_visits), named like the other Spanish pages' srcs; cc=mx
 * opens the Mexican App Store on iPhones.
 */
export const COST_ES_SRC = 'es_calculadora_precio_mx';
export const APP_HREF_ES = `/app?src=${COST_ES_SRC}&cc=mx`;

/** Sizes in centimetres (the English page's inches: under 2, 2 to 4, 4 to 6, 6 to 10). */
const SIZE_ES = {
  tiny: { label: 'Mini', cm: 'menos de 5 cm', examples: 'una palabra, un símbolo, un contorno chico' },
  small: { label: 'Pequeño', cm: '5 a 10 cm, como la palma', examples: 'una flor chica, una daga, una frase corta' },
  medium: { label: 'Mediano', cm: '10 a 15 cm, como la mano', examples: 'un retrato, un animal con detalle, una pieza de antebrazo' },
  large: { label: 'Grande', cm: '15 a 25 cm', examples: 'una pieza en el muslo, una pieza grande en el pecho o la espalda' },
  'half-sleeve': { label: 'Medio brazo', cm: 'del hombro al codo, o del codo a la muñeca', examples: 'medio brazo o una pieza grande en el muslo' },
  'full-sleeve': { label: 'Brazo completo o espalda', cm: 'del hombro a la muñeca, o casi toda la espalda', examples: 'un brazo completo o una espalda' },
};

export const SIZES_ES = SIZES.map(s => ({ id: s.id, ...SIZE_ES[s.id] }));

const PLACEMENT_ES = {
  arm: 'Brazo, pierna u hombro',
  torso: 'Pecho o abdomen',
  back: 'Espalda',
  ribs: 'Costillas o costado',
  hands: 'Manos o dedos',
  feet: 'Pies',
  head: 'Cuello, cara o cabeza',
  joints: 'Codos o rodillas',
};

export const PLACEMENTS_ES = PLACEMENTS.map(p => ({ id: p.id, label: PLACEMENT_ES[p.id] }));

/** Cronoshare's spot figures, in Spanish words, for the spots that have one. */
export const FLOOR_ES = {
  hands: 'manos y dedos',
  feet: 'pies',
  head: 'cara y cuello',
};

export const DETAILS_ES = [
  { id: 'simple', label: 'Sencillo', hint: 'Líneas limpias, poca sombra' },
  { id: 'typical', label: 'Normal', hint: 'Algo de sombra o relleno' },
  { id: 'detailed', label: 'Detallado', hint: 'Mucha sombra, realismo, mezcla de colores' },
];

/** The app's Spanish style labels (app_es.arb), for the English page's style ids. */
const STYLE_ES = {
  'fine-line': 'Línea fina',
  traditional: 'Tradicional (Old School)',
  'neo-traditional': 'Neotradicional',
  blackwork: 'Blackwork',
  'black-grey': 'Negro y gris',
  realism: 'Realismo',
  'micro-realism': 'Microrrealismo',
  lettering: 'Lettering',
  minimalist: 'Minimalista',
  japanese: 'Irezumi (japonés)',
  watercolor: 'Acuarela',
  geometric: 'Geométrico',
  other: 'Otro',
};

export const STYLES_ES = STYLES.map(s => ({ id: s.id, label: STYLE_ES[s.id], detail: s.detail }));

// ---------------------------------------------------------------------------
// Sources, in Spanish. The guides' links come from SOURCES, so the two pages
// can't drift apart.

export const FUENTES = {
  cronoshare: {
    name: 'Cronoshare',
    where: 'todo México',
    kind: 'guía de precios de una plataforma de cotizaciones',
    dated: '9 de enero de 2026',
    href: SOURCES.cronoshare.href,
    method: 'Dice que da seguimiento a las cotizaciones que los profesionales envían por su plataforma.',
  },
  finan: {
    name: 'Finan.mx',
    where: 'todo México',
    kind: 'guía de un sitio de préstamos y finanzas personales',
    dated: 'publicada el 5 de septiembre de 2026, actualizada el 22 de octubre de 2026',
    href: SOURCES.finan.href,
    method: 'No dice de dónde salen sus cifras.',
  },
  poramoralarte: {
    name: 'Por Amor al Arte',
    where: 'San Nicolás de los Garza, N.L.',
    kind: 'estudio, en AgendaPro',
    dated: 'sin fecha',
    href: SOURCES.poramoralarte.href,
  },
  inksociety: {
    name: 'Ink Society Studio',
    where: 'Cancún, Q. Roo',
    kind: 'página de precios del estudio',
    dated: 'sin fecha',
    href: 'https://tatuajescancun.com/precios/',
  },
  moonsglare: {
    name: 'Moonsglare PDC',
    where: 'Quintana Roo',
    kind: 'estudio, en AgendaPro',
    dated: 'sin fecha',
    href: 'https://agendapro.com/mp/mx/tatuaje-grande-quintana-roo',
  },
  beatus: {
    name: 'Beatus Tattoo',
    where: 'Atemajac del Valle, Jal. (zona Guadalajara)',
    kind: 'estudio, en Fresha',
    dated: 'sin fecha',
    href: 'https://www.fresha.com/lp/en/bt/tattoo-and-piercing/in/mx-guadalajara',
  },
  goldline: {
    name: 'Anthrax 8:32, en Gold Line Tattoo Studio',
    where: 'Zapopan, Jal.',
    kind: 'página de citas y cotizaciones del tatuador, que agenda en ese estudio',
    dated: 'sin fecha',
    href: 'https://anthrax832.com.mx/cotiza/',
  },
  estudio6: {
    name: 'Estudio 6 Tatuajes',
    where: 'Ciudad de México',
    kind: 'página de reservas del estudio',
    dated: 'sin fecha',
    href: 'https://www.estudio6tatuajes.com/es-mx/experiences/estudio-6-tatuajes-tatuajes-y-piercings-mbmmkr/',
  },
  gar: {
    name: 'GAR Tattoo',
    where: 'Condesa, Ciudad de México',
    kind: 'página de contacto del estudio, en inglés',
    dated: 'sin fecha',
    href: 'https://gartattoo.com/contact/',
  },
  sss: {
    name: 'Sigue Sigue Sputnik Tatuajes',
    where: 'Col. Juárez, Ciudad de México',
    kind: 'preguntas frecuentes del estudio',
    dated: 'sin fecha',
    href: 'https://www.ssstatuajes.com/faqs',
  },
  comet: {
    name: 'Comet Tattoo Studio',
    where: 'Monterrey, N.L.',
    kind: 'páginas de precios del estudio',
    dated: 'sin fecha',
    href: 'https://www.comettattoo.mx/mini',
    // Its mini, medium and large prices are each on their own page.
    pages: ['https://www.comettattoo.mx/mini', 'https://www.comettattoo.mx/mediano', 'https://www.comettattoo.mx/grande'],
  },
  moonink: {
    name: 'Moon Ink',
    where: 'Cancún, Q. Roo',
    kind: 'página de precios del estudio, en inglés',
    dated: 'sin fecha (solo su promoción de los lunes dice que es válida del 2 de enero al 31 de diciembre de 2026)',
    href: 'https://moonink.com.mx/en/tattoos/',
  },
  meganoticias: {
    name: 'Meganoticias',
    where: 'todo México',
    kind: 'nota periodística, “Así funciona la industria del tatuaje en México”, con datos de Indeed México',
    dated: '3 de julio de 2025',
    href: 'https://www.meganoticias.mx/cdmx/noticia/asi-funciona-la-industria-del-tatuaje-en-mexico/639554',
  },
  xian: {
    name: 'Xian of the Death',
    where: 'su página no dice en qué ciudad tatúa',
    kind: 'página del tatuador',
    dated: 'sin fecha',
    href: 'https://www.xianofthedeath.com/pages/tatuajes',
  },
};

/**
 * What Mexican studios print on their own pages, as printed. Shown for
 * comparison only: none of it goes into the calculator's range.
 */
export const ESTUDIOS = [
  { source: 'sss', prices: ['Mínimo por algo pequeño de $1,500 a $2,500, según el artista; por lo general $1,500'] },
  {
    source: 'gar',
    prices: ['Mínimo del estudio $3,000', 'Flash mini $2,500 cada uno', 'Día completo (4 horas o más) $9,500', 'Proyecto de dos sesiones desde $19,000'],
  },
  {
    source: 'comet',
    prices: [
      'Mini (hasta 6 cm) $1,400',
      'Mediano (de 4 a 8 cm) $1,500',
      'Grande (más de 9 cm), como referencia: una sola sesión, $3,500 – $8,000',
      'Varias sesiones, como referencia: $4,800 – $6,500 por sesión',
    ],
  },
  {
    source: 'moonink',
    prices: [
      'Pequeño (hasta 6 cm, una tinta) desde $1,200',
      'Mediano (8 a 13 cm) $2,000 – $3,600 en negro; $2,600 – $4,100 a color',
      'Grande (15 a 20 cm) desde $6,500',
      'XL (25 a 35 cm) desde $7,500 – $11,000',
      'Día completo (6 a 7 horas) $15,500',
    ],
  },
  {
    source: 'inksociety',
    prices: [
      'Minimalista (2.5 a 5 cm) desde $1,800',
      'Pequeño (2.5 a 8 cm) $2,500 – $4,200',
      'Mediano (8 a 15 cm) $4,000 – $9,500',
      'Grande (20 cm o más) desde $8,800 – $13,000',
    ],
  },
  {
    source: 'moonsglare',
    prices: ['Mini a color hasta 5 cm $1,500', 'De 6 a 10 cm en blanco y negro $2,200', 'De 6 a 10 cm a color $2,800'],
  },
  {
    source: 'poramoralarte',
    prices: MEXICO.shop.map(p => `${p.as} ${p.text.replace(/^from /, 'desde ').replace(' MXN', '').replace(/ \((\d+) min\)$/, '')}`),
  },
  { source: 'beatus', prices: ['Tatuaje pequeño / flash desde $1,000'] },
  { source: 'goldline', prices: ['Costo mínimo $1,500'] },
  { source: 'xian', prices: ['Cotización aproximada de $3,000 a $5,000'] },
];

/** Prices in the press, as printed, with the source the article names. Comparison only. */
export const PRENSA = [
  {
    source: 'meganoticias',
    prices: ['Pequeño (una palabra o símbolo) $800 – $2,000', 'Mediano $2,500 – $6,000', 'Grande (manga completa o espalda) puede superar los $7,000'],
  },
];

/** Hourly and day rates, as printed. */
export const TARIFAS = [
  { source: 'estudio6', hora: '$1,200 (el costo por hora se aplica a partir de 15 minutos, hasta completar una hora)', dia: 'no la publica' },
  { source: 'finan', hora: '$1,200 – $2,500, para un tatuador consolidado, con años de trayectoria', dia: '$6,000 – $14,000 por una sesión de 6 a 8 horas, para ese mismo tatuador' },
  { source: 'gar', hora: 'no la publica', dia: '$9,500 por 4 horas o más' },
  { source: 'comet', hora: 'no la publica', dia: '$4,800 – $6,500 por sesión, en proyectos de varias sesiones' },
  { source: 'moonink', hora: 'no la publica', dia: '$15,500 por una sesión de 6 a 7 horas' },
];

/** Deposits, as printed. */
export const ANTICIPOS = [
  { source: 'finan', monto: '$300 – $1,500', reglas: 'La gran mayoría de los estudios; se descuenta del total y por lo general no se regresa si cancelas con poco tiempo o no llegas' },
  { source: 'goldline', monto: '$500', reglas: 'No es reembolsable y se cuenta al costo total del tatuaje' },
  { source: 'estudio6', monto: '$600', reglas: 'Va a cuenta del total; su página no dice qué pasa si cancelas' },
  { source: 'gar', monto: '$2,000', reglas: 'Se descuenta del total de la pieza; no se regresa si no llegas a tu cita' },
  { source: 'xian', monto: '$1,000', reglas: 'Se descuenta del precio final; se pierde si no llegas, si no avisas de un cambio con dos días de anticipación o si cambias la cita por segunda vez' },
];

// ---------------------------------------------------------------------------
// Words.

const MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];

/** "15 de diciembre de 2026". */
export function readOnWords(date = MX_READ_ON) {
  const [y, m, d] = date.split('-').map(Number);
  return `${d} de ${MESES[m - 1]} de ${y}`;
}

/** "$1,500", as Mexican prices are written. */
export function pesos(n) {
  return `$${Math.round(n).toLocaleString('en-US')}`;
}

/** "$750 – $2,400". */
export function rango(low, high) {
  return `${pesos(low)} – ${pesos(high)}`;
}

/** The calculator, in pesos: estimate() with region 'mx'. */
export function estimar(input) {
  return estimate({ ...input, region: 'mx' });
}

export function sizeEs(id) {
  return SIZES_ES.find(s => s.id === id);
}

// ---------------------------------------------------------------------------
// FAQ: shown on the page and in its FAQPage JSON-LD from this one list, so the
// two always match word for word. Numbers come from the data above.

export function costFaqEs() {
  const mini = estimar({ size: 'tiny', placement: 'arm' });
  const small = estimar({ size: 'small', placement: 'arm' });
  const full = estimar({ size: 'full-sleeve', placement: 'arm' });
  const half = estimar({ size: 'half-sleeve', placement: 'arm' });
  const back = estimar({ size: 'full-sleeve', placement: 'back' });
  const medBw = estimar({ size: 'medium', placement: 'arm' });
  const medColour = estimar({ size: 'medium', placement: 'arm', colour: true });
  const c = MEXICO.sizes;
  const f = MEXICO.finan;
  return [
    {
      q: '¿Cuánto cuesta un tatuaje pequeño en México?',
      a: `Un mini, de menos de 5 cm, sale en la calculadora entre ${pesos(mini.low)} y ${pesos(mini.high)} pesos, y uno pequeño, de 5 a 10 cm, entre ${pesos(small.low)} y ${pesos(small.high)}. Es el punto medio de dos guías nacionales: Cronoshare da ${rango(...c.small.bw)} para un tatuaje pequeño, y Finan.mx ${rango(...f.tiny.any)} para uno de 2 a 5 cm y ${rango(...f.small.any)} para uno de 6 a 15 cm. Los estudios de esta página cobran desde $1,000 por lo más chico, y algunos tienen un mínimo de $1,500.`,
    },
    {
      q: '¿Cuánto cuesta un brazo completo o una espalda tatuada?',
      a: `Aquí las guías no se ponen de acuerdo. Cronoshare da ${rango(...c['full-sleeve'].any)} por todo el brazo y ${rango(...MEXICO.back['full-sleeve'].colour)} por toda la espalda a color, y Finan.mx ${rango(...f['full-sleeve'].any)} o más por una manga o una espalda completa, así que la calculadora muestra ${rango(full.low, full.high)} por un brazo completo y ${rango(back.low, back.high)} por una espalda. Medio brazo sale en ${rango(half.low, half.high)}. Estas piezas casi siempre se hacen en varias sesiones, muchas veces cobradas por hora o por día.`,
    },
    {
      q: '¿Cuesta más un tatuaje a color?',
      a: `Por lo general, sí. Cronoshare da un rango a color más alto para los tamaños pequeño, mediano y grande: un mediano pasa de ${rango(...c.medium.bw)} a ${rango(...c.medium.colour)}. Finan.mx no separa el color. Con las dos guías, un mediano de detalle normal en el brazo sale en ${rango(medBw.low, medBw.high)} en negro y gris y en ${rango(medColour.low, medColour.high)} a color. En Quintana Roo, Moonsglare PDC cobra $2,200 una pieza de 6 a 10 cm en blanco y negro y $2,800 la misma a color.`,
    },
    {
      q: '¿Cuesta más tatuarse las manos, los pies o la cara?',
      a: `Según Cronoshare, un tatuaje en manos y dedos cuesta alrededor de ${pesos(MEXICO.floors.hands.min)}, en los pies desde ${pesos(MEXICO.floors.feet.min)}, y en cara y cuello desde ${pesos(MEXICO.floors.head.min)}, una zona que no todos los tatuadores trabajan. La calculadora nunca te da menos que esas cifras para esas zonas; la de cara y cuello la usa también para el resto de la cabeza, porque Cronoshare no da una cifra aparte. Para codos, rodillas y costillas no encontramos una fuente mexicana que les dé un precio o un recargo propio, así que el rango no cambia.`,
    },
    {
      q: '¿Cómo funciona esta calculadora?',
      a: `Sin IA y sin promedios inventados. Toma lo que publican dos guías de precios para todo México, Cronoshare y Finan.mx, que leímos dos veces el ${readOnWords()}, y te da el punto medio: el promedio de sus precios más bajos y el promedio de sus precios más altos para tu tamaño. Lo sencillo se queda con la mitad baja de ese rango y lo detallado con la mitad alta. Nunca baja de $${MEXICO.minimum}, el precio más bajo de Cronoshare, ni de lo que Cronoshare da para manos, pies o cara. Cada fuente tiene su liga en esta página.`,
    },
    {
      q: '¿Es el precio que voy a pagar?',
      a: 'No. Es un rango para hacer tu presupuesto, no una cotización. El precio lo pone tu tatuador según tu diseño, el tamaño, la zona y su propia tarifa, y cambia mucho de un tatuador a otro y de una ciudad a otra. Casi todos los estudios piden un anticipo para apartar la cita. En la app de Tatulogue buscas tatuadores por estilo y ubicación, ves su portafolio y les mandas mensaje para pedir cotización.',
    },
  ];
}
