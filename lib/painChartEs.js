// The Spanish (Mexico) tattoo pain chart at /donde-duele-mas-tatuarse, for
// tattoo fans in Mexico. The English chart is /tattoo-pain-chart; the two name
// each other with hreflang.
//
// Plain JavaScript so tests/painChartEs.test.mjs can import it with Node.
//
// Same data as the English chart (lib/painChart.js): every spot keeps the same
// ratings, from the same five published pain charts read on the same day, and
// the same rule turns them into a level, so both pages always show the same
// levels. Only the words are Spanish. The sources are all in English, so the
// way each one prints a rating is shown in its own words, in quotes, beside
// what it means in Spanish (its least, middle or most painful group, or its
// number out of 10). Each spot's "why" says, in Spanish, what the English one
// says and no more. Nothing is invented.
//
// To update: change lib/painChart.js (the ratings and READ_ON), then the
// Spanish words here if a spot's "why" changed, and run `npm test`.

import {
  READ_ON,
  SOURCES as EN_SOURCES,
  RATING_SOURCES,
  VOTE_RULE,
  VOTES,
  LEVELS as EN_LEVELS,
  SPOTS as EN_SPOTS,
  AREAS as EN_AREAS,
  vote,
  median,
  scoreSpread,
  disagree,
  unanimous,
} from './painChart.js';

export { READ_ON, RATING_SOURCES, VOTE_RULE, VOTES, vote, median, scoreSpread, disagree, unanimous };

/** The sources, as the English chart lists them, described in Spanish. All are in English. */
const SOURCE_ES = {
  healthline: {
    kind: 'sitio de salud, con revisión médica',
    dated: 'página actualizada el 23 de diciembre de 2024',
    scale: 'dos grupos: “high to severe” (alto a severo) y “low to moderate” (bajo a moderado)',
  },
  mnt: {
    kind: 'sitio de salud, con revisión médica',
    dated: 'página actualizada el 14 de febrero de 2023',
    scale: 'dos grupos: “may be more painful” (pueden doler más) y “seem to hurt less” (parecen doler menos)',
  },
  removery: {
    kind: 'empresa de remoción de tatuajes, con revisión médica',
    dated: 'página actualizada el 8 de abril de 2024',
    scale: 'un número sobre 10',
  },
  zensa: {
    kind: 'fabricante de crema anestésica',
    dated: '18 de junio de 2026',
    scale: 'un número o un rango sobre 10',
  },
  kingpin: {
    kind: 'proveedor de material para tatuar',
    dated: '19 de julio de 2024',
    scale: 'tres grupos: zonas menos, moderadamente y más dolorosas',
  },
  witkos: {
    kind: 'estudio con revisión por pares, Int. J. Environ. Res. Public Health',
    dated: '17 de diciembre de 2020',
    scale: 'encuesta a 1,092 adultos tatuados en Polonia, dolor calificado del 0 al 10',
  },
};

/** Where each rating or fact comes from: the English chart's sources, with Spanish descriptions. */
export const SOURCES = Object.fromEntries(
  Object.entries(EN_SOURCES).map(([id, s]) => [id, { ...s, ...SOURCE_ES[id], lang: 'en' }]),
);

/** The five levels, in Spanish. Same medians and colours as the English chart. */
const LEVEL_ES = {
  low: 'Bajo',
  'low-moderate': 'Bajo a moderado',
  moderate: 'Moderado',
  'moderate-high': 'Moderado a alto',
  high: 'Alto',
};
export const LEVELS = EN_LEVELS.map(l => ({ ...l, label: LEVEL_ES[l.id] }));

/** A vote, in a word: 1 bajo, 2 medio, 3 alto. */
export const VOTE_WORDS = { 1: 'bajo', 2: 'medio', 3: 'alto' };

/** The reasons the sources give, as short tags. */
export const REASONS = {
  bone: 'Hueso justo debajo de la piel',
  nerves: 'Muchas terminaciones nerviosas',
  thin: 'Piel delgada',
  padding: 'Grasa o músculo que amortigua',
  fewerNerves: 'Menos terminaciones nerviosas',
  thick: 'Piel más gruesa',
};

const AREA_ES = {
  'Head and neck': 'Cabeza y cuello',
  'Chest and stomach': 'Pecho y abdomen',
  'Arms and hands': 'Brazos y manos',
  Back: 'Espalda',
  'Hips and legs': 'Cadera y piernas',
};
export const AREAS = EN_AREAS.map(a => AREA_ES[a]);

/**
 * Each spot in Spanish: `label` for lists and headings, `the` with its article
 * for sentences ("las costillas"), and `why`, which says what the English
 * chart's why says, naming the same sources.
 */
const SPOT_ES = {
  head: {
    label: 'Cabeza y cara',
    the: 'la cabeza y la cara',
    why: 'Healthline pone el cráneo, y Medical News Today la cabeza, el cuello y la cara, en sus grupos más dolorosos. Ninguno da una razón solo para esta zona: sus razones para todo el grupo son las terminaciones nerviosas, el hueso con poca grasa encima o la piel delgada.',
  },
  neck: {
    label: 'Cuello',
    the: 'el cuello',
    why: 'Healthline y Medical News Today ponen el cuello en su grupo más doloroso, por las mismas razones del grupo: terminaciones nerviosas y piel delgada con poca grasa.',
  },
  collarbone: {
    label: 'Clavícula',
    the: 'la clavícula',
    why: 'Zensa pone la clavícula casi hasta arriba cuando el trabajo va justo sobre el hueso, donde hay poca o nada de grasa. Removery también señala la zona de la clavícula como sensible en su sección del pecho.',
  },
  chest: {
    label: 'Pecho',
    the: 'el pecho',
    why: 'Las fuentes no coinciden. Healthline pone el pecho en su grupo menos doloroso; Kingpin dice que es bastante doloroso para quien tiene poco músculo o grasa ahí; Removery le da 10 y señala la zona de la clavícula.',
  },
  sternum: {
    label: 'Esternón',
    the: 'el esternón',
    why: 'El esternón es el hueso del centro del pecho. Zensa dice que la piel es delgada, con poca o nada de grasa o músculo que amortigüe, y Removery que a algunas personas les parece una zona sensible.',
  },
  ribs: {
    label: 'Costillas',
    the: 'las costillas',
    why: 'Una de las tres zonas, con las manos y los pies, que las cinco fuentes ponen hasta arriba. Removery dice que los huesos están justo bajo la superficie, con nervios cerca de la piel; Zensa y Kingpin señalan la piel delgada sobre el hueso, con poca grasa o músculo que amortigüe.',
  },
  armpit: {
    label: 'Axila',
    the: 'la axila',
    why: 'Zensa dice que la axila junta piel delicada con muchas terminaciones nerviosas, y los dos sitios de salud la ponen en su grupo más doloroso.',
  },
  stomach: {
    label: 'Abdomen',
    the: 'el abdomen',
    why: 'Removery dice que el abdomen tiene más amortiguación de grasa o músculo que muchas otras zonas, y Zensa que no tiene partes huesudas. Aun así, Healthline lo pone en su grupo más doloroso.',
  },
  hip: {
    label: 'Cadera',
    the: 'la cadera',
    why: 'Zensa dice que los tatuajes en la cadera van sobre hueso, en una zona con muchas terminaciones nerviosas.',
  },
  groin: {
    label: 'Ingle',
    the: 'la ingle',
    why: 'Zensa dice que la ingle junta piel delicada con una gran concentración de terminaciones nerviosas, y los dos sitios de salud la ponen en su grupo más doloroso.',
  },
  shoulder: {
    label: 'Hombro',
    the: 'el hombro',
    why: 'Removery dice que el hombro tiene más amortiguación y menos terminaciones nerviosas que la mayoría de las zonas, y Zensa que la parte externa del brazo y el hombro tienen algo de grasa o músculo.',
  },
  'shoulder-blade': {
    label: 'Omóplato',
    the: 'el omóplato',
    why: 'Zensa pone el omóplato casi hasta arriba cuando el trabajo va justo sobre el hueso, donde hay poca o nada de grasa. El resto de la espalda alta queda con un nivel mucho más bajo.',
  },
  'upper-arm': {
    label: 'Parte externa del brazo (arriba del codo)',
    the: 'la parte externa del brazo',
    why: 'Removery dice que la parte externa del bíceps tiene algo de amortiguación sobre el hueso, y Zensa que la parte externa del brazo tiene algo de grasa o músculo que ayuda.',
  },
  'inner-arm': {
    label: 'Parte interna del brazo',
    the: 'la parte interna del brazo',
    why: 'Zensa dice que la parte interna del brazo tiene la piel más delgada, más terminaciones nerviosas y menos músculo que el bíceps de afuera, justo al lado.',
  },
  elbow: {
    label: 'Codo y parte interna del codo',
    the: 'el codo y la parte interna del codo',
    en: 'en el codo',
    why: 'Removery dice que en el codo el hueso está justo debajo de la piel, y Zensa que es huesudo, con muy poca carne y piel delgada.',
  },
  forearm: {
    label: 'Antebrazo',
    the: 'el antebrazo',
    why: 'Zensa dice que el antebrazo es bastante carnoso, con poco hueso o pocas terminaciones nerviosas debajo. Removery no está de acuerdo y le da 7: dice que puede doler más de lo que crees por el nervio radial que lo recorre.',
  },
  wrist: {
    label: 'Muñeca',
    the: 'la muñeca',
    why: 'Zensa dice que la parte de afuera de la muñeca es más llevadera que la de adentro, donde hay muchas terminaciones nerviosas y la piel es delgada.',
  },
  hands: {
    label: 'Manos y dedos',
    the: 'las manos y los dedos',
    en: 'en las manos o los dedos',
    why: 'Removery dice que las manos tienen muchos huesos finos cerca de la piel, y Zensa señala la piel delgada sobre una estructura huesuda.',
  },
  spine: {
    label: 'Columna',
    the: 'la columna',
    why: 'Kingpin dice que en la columna se tatúa justo sobre el hueso, en una zona llena de terminaciones nerviosas, y Zensa que es huesuda y llena de terminaciones nerviosas.',
  },
  'upper-back': {
    label: 'Espalda alta',
    the: 'la espalda alta',
    why: 'Removery y Zensa dicen que la espalda tiene menos terminaciones nerviosas y la piel más gruesa que la mayoría de las zonas. La columna y los omóplatos son la excepción.',
  },
  'lower-back': {
    label: 'Espalda baja',
    the: 'la espalda baja',
    why: 'Las mismas fuentes califican juntas la espalda alta y la baja: menos terminaciones nerviosas y piel bastante gruesa, dicen Removery y Zensa.',
  },
  buttocks: {
    label: 'Glúteos',
    the: 'los glúteos',
    why: 'Las fuentes no coinciden. Medical News Today pone los glúteos entre las zonas que parecen doler menos; Zensa les da 8 y dice que tienen una gran concentración de terminaciones nerviosas.',
  },
  'outer-thigh': {
    label: 'Parte externa del muslo',
    the: 'la parte externa del muslo',
    why: 'La calificación más baja que da cualquier fuente. Removery dice que la parte de arriba y de afuera del muslo tiene pocas terminaciones nerviosas y mucha grasa que amortigua, y todas las fuentes la ponen en su grupo menos doloroso.',
  },
  'inner-thigh': {
    label: 'Parte interna del muslo',
    the: 'la parte interna del muslo',
    why: 'Healthline pone la parte interna del muslo junto con la ingle en su grupo más doloroso, y Zensa dice que un tatuaje en la parte interna del muslo duele más que uno sobre el cuádriceps.',
  },
  knee: {
    label: 'Rodilla',
    the: 'la rodilla',
    why: 'Las cuatro fuentes que califican la rodilla la ponen en su grupo más doloroso. Zensa señala la piel delgada, y Healthline menciona tanto la rótula como la parte de atrás de la rodilla.',
  },
  'back-of-knee': {
    label: 'Parte de atrás de la rodilla',
    the: 'la parte de atrás de la rodilla',
    en: 'detrás de la rodilla',
    why: 'Removery dice que la parte de atrás de la rodilla es muy sensible porque tiene más terminaciones nerviosas, y Zensa señala la piel delgada del hueco de la rodilla.',
  },
  calf: {
    label: 'Pantorrilla',
    the: 'la pantorrilla',
    why: 'Aquí es donde más difieren las fuentes. Kingpin dice que la pantorrilla tiene suficiente músculo para amortiguar la aguja; Removery le da 10 y dice que la parte de atrás duele mucho más que el costado, con muchas más terminaciones nerviosas.',
  },
  shin: {
    label: 'Espinilla',
    the: 'la espinilla',
    why: 'Zensa dice que las espinillas son muy huesudas, con piel delgadísima y casi nada de grasa sobre el hueso.',
  },
  ankle: {
    label: 'Tobillo',
    the: 'el tobillo',
    why: 'Zensa dice que los tobillos son muy huesudos, con piel delgadísima, varias terminaciones nerviosas y casi nada de grasa sobre el hueso.',
  },
  feet: {
    label: 'Pies y dedos de los pies',
    the: 'los pies y los dedos de los pies',
    en: 'en los pies o los dedos de los pies',
    why: 'Removery dice que los pies tienen muchos huesos finos cerca de la piel, y Zensa agrega piel delgadísima, varias terminaciones nerviosas y casi nada de grasa sobre el hueso.',
  },
};

const GROUP_ES = {
  lower: 'en su grupo menos doloroso',
  middle: 'en su grupo intermedio',
  higher: 'en su grupo más doloroso',
};

/**
 * How a source prints a rating, in Spanish, keeping the source's own English
 * words in quotes: 'en su grupo más doloroso (“high to severe”), donde dice “rib cage”'
 * or '10/10, en su sección “Ribcage”'. Built from the English chart's `as`.
 */
export function ratingAs(rating) {
  const en = rating.as;
  if (rating.group) {
    const m = /^"([^"]+)"(?: group)?(?:, as "([^"]+)")?$/.exec(en);
    if (!m) throw new Error(`painChartEs: can't read "${en}"`);
    return `${GROUP_ES[rating.group]} (“${m[1]}”)${m[2] ? `, donde dice “${m[2]}”` : ''}`;
  }
  const printed = Array.isArray(rating.score) ? rating.score.join('-') : String(rating.score);
  const m = /^(.+): (?:Pain Level [\d.]+|[\d.-]+\/10)$/.exec(en);
  if (!m) throw new Error(`painChartEs: can't read "${en}"`);
  return `${printed}/10, en su sección “${m[1]}”`;
}

/** Body spots, in Spanish: the English chart's spots with the same ids, views and ratings. */
export const SPOTS = EN_SPOTS.map(s => {
  const es = SPOT_ES[s.id];
  return {
    ...s,
    label: es.label,
    the: es.the,
    en: es.en ?? `en ${es.the}`,
    area: AREA_ES[s.area],
    why: es.why,
    ratings: s.ratings.map(r => ({ ...r, as: ratingAs(r) })),
  };
});

export function getSpot(id) {
  return SPOTS.find(s => s.id === id) || null;
}

/** The spot's level: the median of its votes, as one of LEVELS. */
export function levelOf(spot) {
  const m = median(spot.ratings.map(vote));
  return LEVELS.find(l => l.median === m) || null;
}

/** Spots from most to least painful; ties keep the order of SPOTS (as in the English chart). */
export function rankedSpots() {
  return SPOTS.map((s, i) => ({ s, i, m: levelOf(s).median }))
    .sort((a, b) => b.m - a.m || b.s.ratings.length - a.s.ratings.length || a.i - b.i)
    .map(x => x.s);
}

/** "14 de diciembre de 2026". */
export function readOnWords() {
  return new Intl.DateTimeFormat('es-MX', { month: 'long', day: 'numeric', year: 'numeric', timeZone: 'UTC' }).format(
    new Date(`${READ_ON}T00:00:00Z`),
  );
}

/** "a, b y c"; with a comma before "y" when an item has its own "y" (las manos y los dedos). */
export function listWords(items) {
  if (items.length <= 1) return items.join('');
  const comma = items.length > 2 && items.some(i => / y /.test(i)) ? ',' : '';
  return `${items.slice(0, -1).join(', ')}${comma} y ${items[items.length - 1]}`;
}

const WORDS = ['ninguna', 'una', 'dos', 'tres', 'cuatro', 'cinco', 'seis', 'siete', 'ocho', 'nueve', 'diez'];

const cap = s => s.charAt(0).toUpperCase() + s.slice(1);

// ---------------------------------------------------------------------------
// FAQ: shown on the page and in its FAQPage JSON-LD from this one list, so the
// two always match word for word. It says what the English chart's FAQ says;
// spot names and numbers come from the data.

export function painFaq() {
  const allFive = SPOTS.filter(s => s.ratings.length === RATING_SOURCES.length && unanimous(s, 'higher'));
  const alsoTop = SPOTS.filter(s => unanimous(s, 'higher') && !allFive.includes(s));
  const bottom = SPOTS.filter(s => unanimous(s, 'lower'));
  const low = SPOTS.filter(s => levelOf(s).id === 'low' && !bottom.includes(s));
  const words = list => listWords(list.map(s => s.the));
  const nums = SPOTS.flatMap(s => {
    const sp = scoreSpread(s);
    return sp ? [sp.low, sp.high] : [];
  });
  const lowest = Math.min(...nums);
  const highest = Math.max(...nums);
  const at = n => SPOTS.filter(s => scoreSpread(s)?.low === n || scoreSpread(s)?.high === n);
  const bottomScore = Math.min(...bottom.flatMap(s => [scoreSpread(s)?.low ?? Infinity]));
  return [
    {
      q: '¿Dónde duele más tatuarse?',
      a: `Las cinco tablas de dolor que leímos ponen las mismas ${WORDS[allFive.length]} zonas en su grupo más doloroso: ${words(allFive)}. Todas las tablas que las califican también ponen ${words(alsoTop)} en su grupo más doloroso. Las razones que dan las fuentes son el hueso justo debajo de la piel, la piel delgada y las muchas terminaciones nerviosas.`,
    },
    {
      q: '¿Dónde duele menos un tatuaje?',
      a: `${cap(words(bottom))} es la única zona que todas las fuentes ponen en su grupo menos doloroso, y Removery le da la calificación más baja que da cualquier fuente: ${bottomScore} de 10. Las otras zonas que salen bajas en este mapa son ${words(low)}. Las fuentes señalan ahí la grasa o el músculo que amortigua, menos terminaciones nerviosas o la piel más gruesa.`,
    },
    {
      q: '¿Cuánto duele un tatuaje del 1 al 10?',
      a: `Depende de la zona y de ti. Las dos fuentes que leímos que dan números van de ${lowest} de 10, para ${words(at(lowest))}, a ${highest} de 10, para zonas como ${words(at(highest).filter(s => allFive.includes(s)))}. En un estudio de 2020 con 1,092 adultos tatuados en Polonia, que calificaron su propio dolor del 0 al 10, lo que aumentó el dolor durante el tatuaje fue un mayor nivel de estudios, el tiempo, el estrés y haber tomado analgésicos antes de la sesión. Los autores también incluyen el sangrado, aunque ese resultado quedó en el límite (p = 0.052).`,
    },
    {
      q: '¿A las mujeres les duelen más los tatuajes que a los hombres?',
      a: 'Durante el tatuaje no, según el único estudio que encontramos que lo midió. Un estudio de 2020 de Witkoś y Hartman-Petrycka con 1,092 adultos tatuados no encontró diferencia entre mujeres y hombres en el dolor durante el tatuaje. Las mujeres sí reportaron más dolor después.',
    },
    {
      q: '¿Cuánto dura el dolor de un tatuaje?',
      a: 'Medical News Today dice que el dolor es peor mientras trabaja la aguja, y que la molestia, los moretones y la hinchazón pueden durar hasta una semana, o más si el tatuaje se infecta. Si el dolor sigue o empeora, ve al médico.',
    },
    {
      q: '¿Cómo hago que me duela menos un tatuaje?',
      a: 'Zensa dice que llegues después de dormir bien toda la noche y de hacer una comida completa; Removery, que comas bien y tomes descansos en una sesión larga; Removery, Zensa y Kingpin dicen que no tomes alcohol: Removery y Zensa porque puede hacer la sangre más líquida, Kingpin porque puede aumentar el sangrado. Healthline agrega que distraerte ayuda. Kingpin comenta que algunos locales de tatuaje ofrecen crema anestésica para ponerse en la piel antes de tatuar. Nuestro consejo: pregúntale a tu tatuador antes de usar cualquiera. Y si te dan nervios, empieza por una zona con más grasa o músculo.',
    },
    {
      q: '¿Cómo se hizo este mapa del dolor?',
      a: `Sin IA y sin una encuesta propia. El ${readOnWords()} leímos cinco tablas de dolor de tatuajes publicadas y anotamos cómo califica cada una cada zona. Un número menor a 5 de 10 cuenta como voto bajo, de 5 a 7 como voto medio, y 7.5 o más como voto alto; una página que solo ordena las zonas en grupos da el voto de su grupo. El nivel de una zona es el punto medio de sus votos. Cada calificación y cada fuente están en la página.`,
    },
  ];
}
