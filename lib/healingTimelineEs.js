// The Spanish (Mexico) tattoo healing timeline at
// /proceso-de-cicatrizacion-de-un-tatuaje, for tattoo fans in Mexico.
//
// Plain JavaScript so tests/healingTimelineEs.test.mjs can import it with Node.
//
// Same rules as the English timeline (lib/healingTimeline.js): every line names
// the public health pages it rests on, and says only what they say. The stages
// keep the English tool's day ranges. Where a source has a page in Spanish
// (Mayo Clinic, the FDA, KidsHealth) the line cites and follows that page;
// where it has none (Cleveland Clinic, the AAD, the NHS) the line is a faithful
// translation of the English page, and the page is marked "en inglés". Two
// Mexican government sources are added: the Estado de México health ministry's
// tattoo leaflet, and a federal report for Mexico's emergency number, 911,
// which stands in for the NHS's "call 999" (the UK number) and is credited on
// its own line. The day maths is the English tool's.
//
// To update: re-read the pages, change the lines and READ_ON together (drop a
// source's storedCopy once it has been read live), and run `npm test`.

import { daysSince, localToday, dateDaysBefore } from './healingTimeline.js';

export { daysSince, localToday, dateDaysBefore };

export const READ_ON = '2026-12-14';

/**
 * Where each line comes from. `short` is how a line cites it; `kind` is how
 * the page reads to a visitor; `dated` is the date the page itself shows;
 * `lang` is the page's own language ("en" pages are marked "en inglés").
 * `storedCopy` marks a source we could not read live on READ_ON and read from a
 * stored copy instead: `label` names it in a sentence, `date` is the copy's date.
 */
export const SOURCES = {
  cleveland: {
    short: 'Cleveland Clinic',
    name: 'Cleveland Clinic',
    title: 'Tattoo Aftercare Tips From a Dermatologist (Health Essentials)',
    kind: 'sitio de salud de un hospital de EE. UU.',
    dated: '20 de marzo de 2026',
    href: 'https://health.clevelandclinic.org/tattoo-aftercare',
    lang: 'en',
  },
  clevelandInfection: {
    short: 'Cleveland Clinic, infección',
    name: 'Cleveland Clinic',
    title: 'Tattoo infection',
    kind: 'biblioteca de salud de un hospital de EE. UU., con revisión médica',
    dated: 'actualizada el 20 de junio de 2022',
    href: 'https://my.clevelandclinic.org/health/diseases/23295-tattoo-infection',
    lang: 'en',
  },
  aadCare: {
    short: 'AAD',
    name: 'Academia Estadounidense de Dermatología (AAD)',
    title: 'Caring for tattooed skin',
    kind: 'asociación de dermatólogos de EE. UU.',
    dated: 'sin fecha visible',
    href: 'https://www.aad.org/public/everyday-care/skin-care-basics/tattoos/caring-for-tattooed-skin',
    lang: 'en',
  },
  aadReactions: {
    short: 'AAD, reacciones',
    name: 'Academia Estadounidense de Dermatología (AAD)',
    title: 'Tattoos: 7 unexpected skin reactions and what to do about them',
    kind: 'asociación de dermatólogos de EE. UU.',
    dated: 'sin fecha visible',
    href: 'https://www.aad.org/public/everyday-care/skin-care-basics/tattoos/tattoo-skin-reactions',
    lang: 'en',
  },
  fda: {
    short: 'FDA',
    name: 'Administración de Alimentos y Medicamentos de EE. UU. (FDA)',
    title: 'Piense antes de tatuarse: la seguridad de los tatuajes',
    kind: 'gobierno de EE. UU.',
    dated: 'contenido actual al 12 de junio de 2023',
    storedCopy: { label: 'la FDA', date: 'del 15 de noviembre de 2026' },
    href: 'https://www.fda.gov/consumers/articulos-para-el-consumidor-en-espanol/piense-antes-de-tatuarse-la-seguridad-de-los-tatuajes',
    lang: 'es',
  },
  mayo: {
    short: 'Mayo Clinic',
    name: 'Mayo Clinic',
    title: 'Tatuajes: conocer los riesgos y las precauciones',
    kind: 'sitio de salud de un hospital de EE. UU.',
    dated: '23 de mayo de 2026',
    href: 'https://www.mayoclinic.org/es/healthy-lifestyle/adult-health/in-depth/tattoos-and-piercings/art-20045067',
    lang: 'es',
  },
  kidshealth: {
    short: 'KidsHealth',
    name: 'Nemours KidsHealth',
    title: 'Tatuajes (para adolescentes)',
    kind: 'sistema de salud infantil de EE. UU., con revisión médica',
    dated: 'fecha de revisión: enero de 2022',
    href: 'https://www.nemours.org/es/kidshealth/teens/articles/tattoos.html',
    lang: 'es',
  },
  nhs: {
    short: 'NHS',
    name: 'NHS (Servicio Nacional de Salud del Reino Unido)',
    title: 'Cellulitis',
    kind: 'servicio de salud público del Reino Unido',
    dated: 'revisada el 18 de abril de 2024',
    href: 'https://www.nhs.uk/conditions/cellulitis/',
    lang: 'en',
  },
  cevece: {
    short: 'Salud Edomex',
    name: 'Secretaría de Salud del Estado de México (CEVECE)',
    title: 'Tatuajes, perforaciones y micropigmentación (tríptico)',
    kind: 'gobierno del Estado de México',
    dated: '2022, semana 34 (comunicado del 3 de agosto de 2022)',
    href: 'https://cevece.edomex.gob.mx/sites/cevece.edomex.gob.mx/files/files/docs/tripticos/2022/Semana34.pdf',
    lang: 'es',
  },
  gob911: {
    short: 'Gobierno de México, 911',
    name: 'Gobierno de México (COMPREVNNA y Secretaría Ejecutiva del SIPINNA)',
    title: 'Yo AYUDO al 9-1-1 (reporte)',
    kind: 'gobierno federal de México',
    dated: 'sin fecha visible; datos de enero a junio de 2022',
    storedCopy: { label: 'el reporte del 911 del Gobierno de México', date: 'sin fecha' },
    href: 'https://www.gob.mx/cms/uploads/attachment/file/831549/Reporte_Yo_AYUDO_al_9-1-1.pdf',
    lang: 'es',
  },
};

/** Mexico's emergency number, as the federal source above gives it. */
export const EMERGENCY_NUMBER = '911';

/**
 * The stages, in order, on the English tool's day ranges. `from` and `to` are
 * days since the tattoo, where day 0 is the day you got it; the last stage has
 * no end. Each line has `text` and `src`, the ids of the SOURCES it rests on.
 */
export const STAGES = [
  {
    id: 'primer-dia',
    from: 0,
    to: 1,
    label: 'Días 0 a 1',
    name: 'Recién hecho',
    summary: 'Tapado al principio, y adolorido. Ahora toca la primera lavada.',
    normal: [
      { text: 'Algo de enrojecimiento e hinchazón, y quizá algo de calor en la piel.', src: ['aadReactions', 'fda'] },
      { text: 'Dolor, y un líquido transparente que sale del tatuaje.', src: ['aadReactions'] },
    ],
    todo: [
      {
        text: 'Deja el vendaje el tiempo que te diga tu tatuador. Cleveland Clinic dice que quizá tengas que dejarlo al menos tres horas o más, según el tamaño del tatuaje; KidsHealth dice 24 horas o el tiempo que te indiquen.',
        src: ['cleveland', 'kidshealth'],
      },
      { text: 'Lávate las manos primero. Remoja el vendaje con agua tibia para aflojarlo y quítalo con cuidado.', src: ['cleveland'] },
      {
        text: 'Lava el tatuaje con suavidad, con jabón suave sin perfume y agua tibia, no caliente. Sécalo a toquecitos con una toalla de papel limpia.',
        src: ['cleveland'],
      },
      { text: 'Ponte un humectante sencillo o la pomada que te recomienden. Pregúntale a tu tatuador cuál.', src: ['cleveland'] },
    ],
    avoid: [
      { text: 'Tallarlo o frotarlo.', src: ['cleveland', 'kidshealth'] },
      {
        text: 'La vaselina. KidsHealth dice que no la uses; Cleveland Clinic dice que puede tapar los poros de la piel, y la AAD que los productos a base de petróleo pueden hacer que la tinta se destiña.',
        src: ['kidshealth', 'cleveland', 'aadCare'],
      },
      {
        text: 'Remojarlo: nada de tina, alberca ni jacuzzi. KidsHealth dice que bañarte en regadera está bien.',
        src: ['cleveland', 'kidshealth', 'mayo'],
      },
    ],
  },
  {
    id: 'primera-semana',
    from: 2,
    to: 6,
    label: 'Días 2 a 6',
    name: 'La primera semana',
    summary: 'Lávalo, huméctalo, y mantenlo lejos del sol y del agua.',
    normal: [
      {
        text: 'Algo de enrojecimiento, hinchazón y dolor. Cleveland Clinic dice que en los tatuajes grandes el enrojecimiento y la hinchazón pueden durar más.',
        src: ['aadReactions', 'cleveland'],
      },
    ],
    todo: [
      { text: 'Lávalo dos veces al día, con suavidad, y sécalo a toquecitos.', src: ['cleveland', 'mayo'] },
      {
        text: 'Huméctalo. Cada cuánto cambia según la fuente: Cleveland Clinic dice dos veces al día; KidsHealth, 2 o 3 veces al día durante una semana; Mayo Clinic y la Secretaría de Salud del Estado de México, varias veces al día. Pregúntale a tu tatuador.',
        src: ['cleveland', 'kidshealth', 'mayo', 'cevece'],
      },
      { text: 'Usa ropa holgada y que deje respirar la piel sobre el tatuaje.', src: ['cleveland'] },
    ],
    avoid: [
      {
        text: 'El sol sobre el tatuaje hasta que sane. Cleveland Clinic también dice que no le pongas protector solar hasta que haya sanado por completo.',
        src: ['mayo', 'kidshealth', 'cleveland'],
      },
      {
        text: 'Nadar. Mayo Clinic dice que no te metas en albercas, jacuzzis, ríos, lagos ni otros cuerpos de agua mientras el tatuaje sana.',
        src: ['mayo', 'kidshealth', 'cevece'],
      },
      { text: 'Que el chorro de la regadera le pegue directo al tatuaje.', src: ['mayo', 'cevece'] },
      {
        text: 'La ropa apretada, que menciona Cleveland Clinic, y cualquier cosa que se pueda pegar al tatuaje, como dicen Mayo Clinic, KidsHealth y la Secretaría de Salud del Estado de México.',
        src: ['cleveland', 'mayo', 'kidshealth', 'cevece'],
      },
    ],
  },
  {
    id: 'segunda-semana',
    from: 7,
    to: 14,
    label: 'Días 7 a 14',
    name: 'Comezón y descamación',
    summary: 'Puede empezar la comezón y la piel se puede pelar. No lo toques y sigue con la rutina.',
    normal: [
      {
        text: 'Comezón y descamación en el tatuaje y alrededor, y se pueden formar costras. Cleveland Clinic dice que es normal; la AAD dice que la piel puede dar comezón y descamarse mientras sana.',
        src: ['cleveland', 'aadReactions'],
      },
      { text: 'El tatuaje puede supurar un poco, una mezcla de sangre y tinta, y puede doler y verse rojo.', src: ['cleveland'] },
      {
        text: 'Mayo Clinic dice que para la mayoría de los tatuajes la recuperación lleva aproximadamente dos semanas, y KidsHealth que suelen tardar unas 2 semanas en curarse; Cleveland Clinic dice que la capa de arriba de la piel suele sanar hacia los dos meses, y las capas de abajo pueden tardar varios meses más.',
        src: ['mayo', 'kidshealth', 'cleveland'],
      },
    ],
    todo: [
      {
        text: 'Sigue lavándolo y humectándolo dos veces al día. Cleveland Clinic dice que esto ayuda a evitar las costras y a calmar la comezón.',
        src: ['cleveland'],
      },
      { text: 'Deja las costras en paz: Cleveland Clinic dice que se caen solas.', src: ['cleveland'] },
    ],
    avoid: [
      {
        text: 'Rascarte, quitarte las costras o arrancarte la piel que se pela. Cleveland Clinic dice que quitarte las costras o arrancarte la piel que se pela puede irritar la zona o causar una infección; KidsHealth también dice que no te arranques las costras, y la Secretaría de Salud del Estado de México, que quitarlas aumenta el riesgo de infección y puede dañar el diseño y dejar cicatrices.',
        src: ['cleveland', 'kidshealth', 'cevece'],
      },
      { text: 'El sol, remojarlo y exfoliarlo.', src: ['cleveland'] },
    ],
  },
  {
    id: 'semanas-tres-y-cuatro',
    from: 15,
    to: 28,
    label: 'Días 15 a 28',
    name: 'Se va calmando',
    summary: 'Hacia las tres semanas las costras sanan y se pela menos. Puede que todavía no haya sanado del todo.',
    normal: [
      { text: 'Después de unas tres semanas las costras van sanando y la piel se pela menos.', src: ['cleveland'] },
      {
        text: 'Cleveland Clinic dice que la capa de arriba de la piel suele sanar hacia los dos meses, así que quizá todavía no ha sanado por completo.',
        src: ['cleveland'],
      },
    ],
    todo: [
      { text: 'Sigue humectándolo, y mantenlo lejos del sol hasta que sane por completo.', src: ['cleveland', 'mayo', 'kidshealth'] },
      {
        text: 'Sigue los cuidados que te dé tu tatuador. La FDA dice que tu tatuador debe aconsejarte cómo cuidar un área recién tatuada; KidsHealth dice que sigas las instrucciones que te den en el estudio.',
        src: ['fda', 'kidshealth'],
      },
    ],
    avoid: [
      {
        text: 'Remojarlo hasta que sane por completo: tina, alberca y jacuzzi. Mayo Clinic agrega ríos, lagos y otros cuerpos de agua.',
        src: ['cleveland', 'kidshealth', 'mayo'],
      },
      {
        text: 'Hasta que sane por completo, la lista de Cleveland Clinic sigue en pie: nada de vaselina, nada de protector solar sobre el tatuaje, nada de exfoliar, nada de ropa apretada.',
        src: ['cleveland'],
      },
    ],
  },
  {
    id: 'segundo-mes',
    from: 29,
    to: 59,
    label: 'Días 29 a 59',
    name: 'El segundo mes',
    summary: 'Lo que tarda en sanar cambia según el tamaño y la zona del tatuaje.',
    normal: [
      { text: 'Hacia los dos meses, Cleveland Clinic dice que la capa de arriba de la piel ya suele haber sanado.', src: ['cleveland'] },
      {
        text: 'Los tatuajes grandes pueden tardar unos meses en sanar por completo. Los chicos en manos, muñecas o brazos probablemente sanen más rápido que los que cubren el pecho o la espalda.',
        src: ['cleveland'],
      },
    ],
    todo: [
      { text: 'Sigue usando humectante cuando lo necesites.', src: ['cleveland'] },
      { text: 'Ya que haya sanado por completo, usa protector solar siempre que le dé el sol.', src: ['aadCare', 'kidshealth'] },
    ],
    avoid: [
      {
        text: 'El sol y remojarlo, hasta que sane por completo. Cleveland Clinic también dice que no le pongas protector solar hasta entonces.',
        src: ['mayo', 'kidshealth', 'cleveland'],
      },
    ],
  },
  {
    id: 'dos-meses-y-mas',
    from: 60,
    to: null,
    label: 'Día 60 en adelante',
    name: 'Dos meses y más',
    summary: 'La capa de arriba normalmente ya sanó. La piel de abajo puede tardar varios meses más.',
    normal: [
      {
        text: 'Cleveland Clinic dice que la capa de arriba de la piel suele sanar hacia los dos meses, y que las capas de abajo pueden tardar varios meses más en sanar por completo.',
        src: ['cleveland'],
      },
      { text: 'Los tatuajes grandes pueden tardar unos meses en sanar por completo.', src: ['cleveland'] },
    ],
    todo: [
      {
        text: 'Ya sanado, KidsHealth dice que te pongas siempre sobre el tatuaje un protector solar con un FP mínimo de 30. La AAD recomienda un protector solar de amplio espectro, resistente al agua, con FPS 30 o más, que te pongas 15 minutos antes de salir y otra vez por lo menos cada dos horas.',
        src: ['kidshealth', 'aadCare'],
      },
      { text: 'Ve con un dermatólogo certificado si la piel tatuada cambia de cualquier forma.', src: ['aadCare'] },
    ],
    avoid: [
      {
        text: 'El sol y remojarlo, si todavía no sana por completo. Cleveland Clinic también dice que no le pongas protector solar hasta entonces.',
        src: ['cleveland', 'mayo', 'kidshealth'],
      },
      { text: 'Camas de bronceado y lámparas solares.', src: ['aadCare'] },
    ],
  },
];

/**
 * When to get help, shown at every stage; the same shape as the English
 * WARNINGS. A group under `more` may carry `local`: a line for Mexico with a
 * source of its own (Mexico's 911, beside the NHS's UK advice).
 */
export const WARNINGS = [
  {
    level: 'now',
    title: 'Busca atención de emergencia ya',
    lead: 'La AAD dice que busques atención médica inmediata si ves una reacción en tu tatuaje y tienes cualquiera de estos:',
    leadSrc: ['aadReactions'],
    items: [
      {
        text: 'Dificultad para respirar, el corazón acelerado, opresión en el pecho, mareo o aturdimiento, dolor de estómago, hinchazón intensa, dolor fuerte, rubor o ronchas.',
        src: ['aadReactions'],
      },
    ],
    more: [
      {
        lead: 'Para la celulitis, una infección de las capas profundas de la piel que puede empezar donde la piel está abierta, el NHS, el servicio de salud del Reino Unido, dice que llames a emergencias (allá, al 999) o vayas a urgencias si tienes cualquiera de estos. Dice que son síntomas de complicaciones graves, que pueden poner en riesgo la vida.',
        leadSrc: ['nhs'],
        local: {
          text: 'En México, el 911 es el número único de emergencias nacional: desde todo el país sirve para los servicios de emergencia de atención médica, protección civil y seguridad pública.',
          src: ['gob911'],
        },
        items: [
          { text: 'Temperatura muy alta, o sientes calor, frío o escalofríos.', src: ['nhs'] },
          { text: 'El corazón o la respiración muy rápidos.', src: ['nhs'] },
          { text: 'Manchas moradas en la piel, que pueden notarse menos en piel morena o negra.', src: ['nhs'] },
          { text: 'Mareo o sensación de desmayo.', src: ['nhs'] },
          { text: 'Confusión o desorientación.', src: ['nhs'] },
          { text: 'Piel fría, sudorosa y pegajosa, o pálida.', src: ['nhs'] },
          { text: 'No responder o perder el conocimiento.', src: ['nhs'] },
          {
            text: 'El NHS dice que no manejes tú: pide que alguien te lleve, o pide una ambulancia.',
            src: ['nhs'],
          },
        ],
      },
    ],
  },
  {
    level: 'doctor',
    title: 'Busca atención médica de inmediato',
    lead: 'La AAD dice que veas a tu médico o a un dermatólogo certificado de inmediato si tienes cualquier signo o síntoma de infección, y Cleveland Clinic dice que busques tratamiento médico de inmediato. Los signos que mencionan:',
    leadSrc: ['aadReactions', 'clevelandInfection', 'cleveland'],
    items: [
      {
        text: 'Enrojecimiento que se oscurece o se extiende en lugar de irse, o que se aleja cada vez más del tatuaje.',
        src: ['aadReactions', 'cleveland'],
      },
      { text: 'Líneas rojas que van del tatuaje hacia el centro del cuerpo.', src: ['cleveland'] },
      { text: 'Fiebre, escalofríos o temblores, o sudoración.', src: ['aadReactions', 'cleveland', 'clevelandInfection'] },
      { text: 'Pus o llagas abiertas en el tatuaje.', src: ['aadReactions', 'clevelandInfection'] },
      { text: 'Mal olor, o mucho líquido que sale del tatuaje.', src: ['cleveland'] },
      { text: 'Dolor que sigue o empeora en lugar de calmarse.', src: ['aadReactions', 'cleveland', 'clevelandInfection'] },
      { text: 'Piel caliente al tacto.', src: ['cleveland'] },
      { text: 'Un sarpullido de bultitos rojos, que dan comezón y duelen, en el tatuaje.', src: ['aadReactions'] },
      {
        text: 'Si la piel está adolorida, caliente e hinchada, el NHS dice que pidas una cita urgente con un médico (en el Reino Unido, con el médico de cabecera o el servicio NHS 111), y que el tratamiento temprano con antibióticos puede evitar que la celulitis se vuelva más grave.',
        src: ['nhs'],
      },
    ],
    note: {
      text: 'La FDA dice que las infecciones más agresivas pueden causar fiebre alta, temblores, escalofríos y sudoración, y que tratarlas podría requerir una variedad de antibióticos, posiblemente durante meses, o incluso hospitalización o cirugía.',
      src: ['fda'],
    },
  },
  {
    level: 'check',
    title: 'Llama a tu tatuador y a un médico',
    lead: 'Si además tienes alguno de los signos de arriba, sigue ese consejo.',
    leadSrc: [],
    items: [
      {
        text: 'La zona parece no estar sanando, o notas un sarpullido, enrojecimiento o bultos cerca del tatuaje. La FDA dice que te comuniques con tu tatuador y con tu profesional de atención médica, sobre todo si tienes fiebre.',
        src: ['fda'],
      },
      {
        text: 'Si crees que tu tatuaje podría estar infectado o te preocupa que no esté sanando bien, Mayo Clinic y la Secretaría de Salud del Estado de México dicen que te comuniques con tu médico.',
        src: ['mayo', 'cevece'],
      },
      {
        text: 'KidsHealth dice que llames a tu médico si tienes sangrado, más dolor o cualquier otro signo de infección.',
        src: ['kidshealth'],
      },
      {
        text: 'Una reacción alérgica a la tinta puede aparecer en cualquier momento: la AAD dice que de inmediato, semanas o años después, o décadas después. El rojo suele ser el culpable, dice, pero cualquier color puede causar una reacción alérgica.',
        src: ['aadReactions'],
      },
      {
        text: 'Para una reacción leve o moderada, la AAD dice que le cuentes a tu tatuador de la reacción y le preguntes si hay algo que debas hacer, y que veas a un dermatólogo certificado si dura más de 1 o 2 semanas.',
        src: ['aadReactions'],
      },
    ],
  },
];

/** The stage a day falls in, or null for a day before the tattoo. */
export function stageFor(day) {
  if (typeof day !== 'number' || !Number.isFinite(day) || day < 0) return null;
  const d = Math.floor(day);
  return STAGES.find(s => d >= s.from && (s.to === null || d <= s.to)) || null;
}

/** How a day reads to a visitor, e.g. "Día 9" or "Semana 3, día 16". */
export function dayLabel(day) {
  if (day === 0) return 'Día 0: te tatuaste hoy';
  if (day < 7) return `Día ${day}`;
  if (day < 120) return `Semana ${Math.floor(day / 7) + 1}, día ${day}`;
  return `Día ${day}, unos ${Math.floor(day / 30)} meses después`;
}

/** Every line in the warning lists, groups under `more` (and their local lines) included. */
export function warningLines() {
  return WARNINGS.flatMap(w => [
    ...w.items,
    ...(w.more || []).flatMap(g => [...(g.local ? [g.local] : []), ...g.items]),
    ...(w.note ? [w.note] : []),
  ]);
}

/** Every source a warning lead cites. */
function warningLeadSources() {
  return WARNINGS.flatMap(w => [...w.leadSrc, ...(w.more || []).flatMap(g => g.leadSrc)]);
}

/** Every source a line cites, in the order SOURCES lists them. */
export function citedSources() {
  const lines = [
    ...STAGES.flatMap(s => [...s.normal, ...s.todo, ...s.avoid]),
    ...warningLines(),
  ];
  const used = new Set([...lines.flatMap(l => l.src), ...warningLeadSources()]);
  return Object.keys(SOURCES).filter(id => used.has(id));
}

/** The questions on the page, also used for its FAQPage JSON-LD. */
export function healingFaq() {
  return [
    {
      q: '¿Cuánto tarda en sanar un tatuaje?',
      a: 'Depende del tamaño y de la zona. Mayo Clinic dice que para la mayoría de los tatuajes la recuperación lleva aproximadamente dos semanas, y KidsHealth que suelen tardar unas 2 semanas en curarse. Cleveland Clinic dice que la capa de arriba de la piel suele sanar hacia los dos meses, que las capas de abajo pueden tardar varios meses más, y que los tatuajes grandes pueden tardar unos meses en sanar por completo.',
    },
    {
      q: '¿Es normal que un tatuaje nuevo supure, dé comezón y se pele?',
      a: 'Sí, hasta cierto punto. La AAD dice que es normal ver algo de enrojecimiento e hinchazón después de tatuarte, que la piel se sentirá adolorida y puede salir un líquido transparente, y que mientras sana puede dar comezón y descamarse. Cleveland Clinic dice que la comezón y la descamación en las primeras dos semanas son normales, y que se pueden formar costras. El enrojecimiento que se extiende, el pus o la fiebre no son normales: la AAD los menciona entre los signos de infección y dice que veas a tu médico o a un dermatólogo certificado de inmediato. Cleveland Clinic también menciona las líneas rojas que salen del tatuaje como signo de infección.',
    },
    {
      q: '¿Cuándo puedo nadar después de tatuarme?',
      a: 'Hasta que haya sanado por completo. Mayo Clinic dice que no te metas en albercas, jacuzzis, ríos, lagos ni otros cuerpos de agua mientras el tatuaje sana, y KidsHealth que evites nadar y los baños de tina hasta que el tatuaje se haya curado por completo. KidsHealth dice que bañarte en regadera está bien; Mayo Clinic dice que evites que el chorro de agua le pegue directo a la piel recién tatuada.',
    },
    {
      q: '¿Cuándo le puedo poner protector solar a un tatuaje nuevo?',
      a: 'Cuando haya sanado. Cleveland Clinic pone el protector solar entre lo que hay que evitar hasta que el tatuaje sane por completo, y Mayo Clinic y KidsHealth dicen que lo mantengas lejos del sol hasta que sane. Ya sanado, KidsHealth dice que te pongas siempre un protector solar con un FP mínimo de 30, y la AAD recomienda uno de amplio espectro, resistente al agua, con FPS 30 o más.',
    },
    {
      q: '¿Cómo sé si mi tatuaje está infectado?',
      a: 'Entre los signos que mencionan la AAD y Cleveland Clinic están el enrojecimiento que se oscurece o se extiende, líneas rojas que salen del tatuaje, fiebre, escalofríos o sudoración, pus o llagas abiertas, mal olor o mucho líquido que sale, piel caliente y dolor que empeora en lugar de mejorar. La AAD dice que veas a tu médico o a un dermatólogo certificado de inmediato si tienes cualquier signo de infección. Para la celulitis, el NHS menciona signos que necesitan atención de emergencia, como temperatura muy alta, el corazón o la respiración muy rápidos, mareo o sensación de desmayo, o confusión: en México, llama al 911 o ve a urgencias. Esta página no puede decirte si tu tatuaje está infectado; un médico sí.',
    },
    {
      q: '¿Me puedo quitar las costras o pelar la piel?',
      a: 'No. Cleveland Clinic dice que las costras se caen solas, y que quitarlas o arrancarte la piel que se pela puede irritar la zona o causar una infección. KidsHealth también dice que no te arranques las costras.',
    },
  ];
}

/** The cited sources read from a stored copy rather than live on READ_ON. */
export function storedCopySources() {
  return citedSources().filter(id => SOURCES[id].storedCopy);
}

/**
 * Those sources in one phrase for the page, e.g. "la FDA (copia del 15 de
 * noviembre de 2026) y el reporte ... (copia sin fecha)"; "" when there are none.
 */
export function storedCopyPhrase() {
  const parts = storedCopySources().map(id => `${SOURCES[id].storedCopy.label} (copia ${SOURCES[id].storedCopy.date})`);
  if (parts.length <= 1) return parts.join('');
  return `${parts.slice(0, -1).join(', ')} y ${parts[parts.length - 1]}`;
}
