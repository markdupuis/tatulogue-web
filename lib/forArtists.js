// Copy for the "For tattoo artists" pages: /for-tattoo-artists (English) and
// /app-para-tatuadores (Spanish, Mexico). Both pages render it through
// components/site/ForArtists.tsx; tests/forArtists.test.mjs reads it.
//
// Plain JavaScript so the tests can import it with Node.
//
// Every line here was checked against the app (Tat-logue main, 2026-12-14) and
// the live database. Keep it that way: before adding a claim, find it in the
// app's code and its .arb strings. What the owner's artist pitch says that the
// app does not do yet is left out or softened, on purpose:
// - The For You feed has a location boost, but posts are saved with no
//   location (0 of 1,174 on 2026-12-14), so it never applies. Local reach is
//   claimed only for search (style, city, "Artists Near Me").
// - Travel Mode shows "Visiting <city> · <dates>" on the artist's profile. It
//   does not put the artist in other cities' searches, so the page doesn't say so.
// - Topics have an "Artists only" setting, but the app's article editor leaves
//   those topics out (Tat-logue article_editor_screen.dart), so nobody can post
//   in one. The page says nothing about artist-only topics until that ships.
// - The automatic AI check (#323) is not running on the live database; the
//   page names the rule and the "AI-generated content" report, not a scanner.
// - Artist sign-up asks for a valid bloodborne pathogen certificate; the page
//   says so in both languages.
//
// Inline links are written [text](/path).

export const SITE_URL = 'https://tatulogue.com';
export const EN_PATH = '/for-tattoo-artists';
export const ES_PATH = '/app-para-tatuadores';

/** @typedef {{ title: string, body: string }} Item */

export const EN = {
  lang: 'en-US',
  path: EN_PATH,
  // The /app smart link's src for every app link on the page (src/worker.js).
  src: 'for_tattoo_artists',
  title: 'The App for Tattoo Artists: Your Profile Is Your Portfolio | TATULOGUE',
  ogTitle: 'TATULOGUE for tattoo artists: your profile is your portfolio',
  description:
    'TATULOGUE is a free tattoo portfolio app. Upload your work, tag the styles, and get found by people searching for those styles in your city. No AI content. Tattoo artist and industry owned.',
  breadcrumb: 'For tattoo artists',
  kicker: 'FOR TATTOO ARTISTS · FREE · NO AI',
  h1: 'Your profile is your portfolio.',
  lead: [
    'We made TATULOGUE to be far more than a tattoo app. It’s a social platform built so tattooers can treat their profile like a portfolio. Upload your work, tag the styles in each piece, and people looking for those styles can find you by style and location.',
    'And it’s completely tattoo artist and industry owned.',
  ],
  heroApp: 'Get the app',
  heroWeb: 'Join free on the web',
  heroHow: 'How it works',
  getTitle: 'What you get',
  get: [
    {
      title: 'A portfolio that works like a profile',
      body: 'Your posts live on your profile next to your city, the styles you specialize in and how clients should book you. People see the work first.',
    },
    {
      title: 'Found by style and location',
      body: 'People search by style, by city, or with Artists Near Me. Tag the styles in every piece and pick up to five specialties, and your work shows up in those searches.',
    },
    {
      title: 'A page of your own on tatulogue.com',
      body: 'Verified artists get a public page on tatulogue.com with their styles, city and shop, listed on our city and style pages, so people searching the web for a tattoo artist can find you. Share the link anywhere.',
    },
    {
      title: 'Travel Mode for guest spots',
      body: 'Heading out for a guest spot? Add the trip in Travel Mode and your profile shows the city and the dates you’ll be there.',
    },
    {
      title: 'No AI. Permanently.',
      body: 'AI content is banned on TATULOGUE, and that isn’t changing. See it, report it as AI-generated content, and our team reviews it. Protect the art, protect the artist.',
    },
    {
      title: 'Free. Always.',
      body: 'Making a profile, posting your work and being found costs nothing. TATULOGUE is and will always be free.',
    },
  ],
  stepsTitle: 'How it works',
  stepsLead: 'Five steps, about as long as a sit-down consult.',
  steps: [
    {
      title: 'Get the app and pick Artist',
      body: 'It’s free on iPhone and Android, and on the web at app.tatulogue.com. When you sign up, choose an Artist account.',
    },
    {
      title: 'Set up your profile',
      body: 'Add your city, up to five styles you specialize in, and how clients should book you.',
    },
    {
      title: 'Upload at least 5 pieces',
      body: 'Five posts give people enough to judge your work. Tag the styles in each piece: that’s how style searches find it.',
    },
    {
      title: 'Get verified',
      body: 'Send your government ID, bloodborne pathogen certificate and tattoo license in the app. Our team checks them and adds the Verified Artist badge to your profile.',
    },
    {
      title: 'Get found',
      body: 'People find you by style and location, and Travel Mode shows where you’ll be next.',
    },
  ],
  ownedTitle: 'Owned by the industry',
  owned: [
    'TATULOGUE is tattoo artist and industry owned, with no venture capital. Our goal is to solve problems tattooers and collectors face everywhere, starting with how hard it is to find the right artist. Meet the [tattoo artists and industry partners](/investors) behind it, and read [why we built it with no AI](/blog/tatulogue-no-vc-no-ai).',
  ],
  readTitle: 'Worth a read',
  read: [
    { href: '/blog/instagram-failing-tattoo-artists', text: 'Instagram alternatives for tattoo artists' },
    { href: '/blog/what-is-tatulogue', text: 'What is TATULOGUE?' },
    { href: '/blog/artist-spotlight-series', text: 'The Artist Spotlight series, and how to get featured' },
    { href: '/artists', text: 'The verified artists who already have a page' },
  ],
  faqTitle: 'Questions artists ask',
  faq: [
    {
      q: 'Is TATULOGUE free for tattoo artists?',
      a: 'Yes. Making a profile, posting your work and being found in search are free, and TATULOGUE will always be free.',
    },
    {
      q: 'What do I need to sign up as a tattoo artist?',
      a: 'You need to be 18 or older. Artist sign-up asks whether you hold a valid bloodborne pathogen certificate. For the Verified Artist badge, the app asks for your government ID, that certificate and your tattoo license, and our team checks them.',
    },
    {
      q: 'How do people find my work?',
      a: 'They search by tattoo style, by city, or with Artists Near Me. Pick up to five specialties on your profile and tag the styles in every piece, so your work shows up in those searches.',
    },
    {
      q: 'Can people see where I’m guest spotting?',
      a: 'Yes. Add the trip in Travel Mode and your profile shows the city and the dates you’ll be there.',
    },
    {
      q: 'Does TATULOGUE allow AI art?',
      a: 'No. AI content is banned on TATULOGUE, permanently. Anyone can report a post as AI-generated content, and our team reviews it.',
    },
    {
      q: 'How is TATULOGUE different from Instagram?',
      a: 'It’s built only for tattoo work. People search it by style and location, AI content is banned, and it’s owned by tattoo artists and the industry, not by an ad company.',
    },
    {
      q: 'Where can I use TATULOGUE?',
      a: 'On iPhone and Android in the United States, Canada and Mexico, and in any browser at app.tatulogue.com. The app is in English and Spanish.',
    },
  ],
  ctaHeading: 'Make your profile. Upload 5 pieces.',
  ctaBody: 'Free on iPhone, Android and the web. Pick Artist when you sign up, and the people searching for your styles can find you.',
  ctaWeb: 'Join free on the web',
  otherLang: { label: 'En español:', text: 'app para tatuadores', href: ES_PATH, hrefLang: 'es-MX' },
};

export const ES = {
  lang: 'es-MX',
  path: ES_PATH,
  src: 'es_para_tatuadores_mx',
  title: 'App para tatuadores: tu perfil es tu portafolio | TATULOGUE',
  ogTitle: 'TATULOGUE para tatuadores: tu perfil es tu portafolio',
  description:
    'TATULOGUE es una app gratis para tatuadores: sube tu trabajo, etiqueta los estilos y deja que te encuentren por estilo y ubicación. Sin contenido de IA. Es de tatuadores y de la industria del tatuaje.',
  breadcrumb: 'App para tatuadores',
  kicker: 'PARA TATUADORES · GRATIS · SIN IA',
  h1: 'Tu perfil es tu portafolio.',
  lead: [
    'Hicimos TATULOGUE para que fuera mucho más que una app de tatuajes. Es una red social pensada para que los tatuadores usen su perfil como portafolio. Sube tu trabajo, etiqueta los estilos de cada pieza y la gente que busca esos estilos te encuentra por estilo y ubicación.',
    'Y es completamente de tatuadores y de la industria del tatuaje.',
  ],
  heroApp: 'Descarga la app',
  heroWeb: 'Únete gratis en la web',
  heroHow: 'Cómo funciona',
  mexico:
    'La app ya está en México, en español, en iPhone y Android. La comunidad aquí apenas empieza. Para registrarte como artista, la app te pregunta si tienes un certificado de patógenos transmitidos por sangre vigente; si todavía no lo tienes, puedes entrar como aficionado.',
  getTitle: 'Lo que te llevas',
  get: [
    {
      title: 'Un portafolio que funciona como perfil',
      body: 'Tus publicaciones viven en tu perfil junto a tu ciudad, los estilos en los que te especializas y cómo te pueden agendar. La gente ve primero tu trabajo.',
    },
    {
      title: 'Te encuentran por estilo y ubicación',
      body: 'La gente busca por estilo, por ciudad o con Artistas cerca de mí. Etiqueta los estilos de cada pieza y elige hasta cinco especialidades, y tu trabajo aparece en esas búsquedas.',
    },
    {
      title: 'Tu propia página en tatulogue.com',
      body: 'Los artistas verificados tienen una página pública en tatulogue.com con sus estilos, su ciudad y su estudio, enlazada desde nuestras páginas por ciudad y por estilo, para que quien busca un tatuador en internet te encuentre. Comparte el enlace donde quieras.',
    },
    {
      title: 'Modo viaje para tus guest spots',
      body: '¿Te vas de guest spot? Agrega el viaje en Modo viaje y tu perfil muestra la ciudad y las fechas en que vas a estar ahí.',
    },
    {
      title: 'Sin IA. Para siempre.',
      body: 'El contenido hecho con IA está prohibido en TATULOGUE, y eso no va a cambiar. Si lo ves, repórtalo como contenido generado con IA y nuestro equipo lo revisa. Protege el arte, protege al artista.',
    },
    {
      title: 'Gratis. Siempre.',
      body: 'Crear tu perfil, subir tu trabajo y que te encuentren no cuesta nada. TATULOGUE es y siempre va a ser gratis.',
    },
  ],
  stepsTitle: 'Cómo funciona',
  stepsLead: 'Cinco pasos, más o menos lo que dura una cita de valoración.',
  steps: [
    {
      title: 'Descarga la app y elige Artista',
      body: 'Es gratis en iPhone y Android, y en la web en app.tatulogue.com. Al registrarte, elige una cuenta de Artista.',
    },
    {
      title: 'Arma tu perfil',
      body: 'Agrega tu ciudad, hasta cinco estilos en los que te especializas y cómo te pueden agendar tus clientes.',
    },
    {
      title: 'Sube al menos 5 piezas',
      body: 'Con cinco publicaciones la gente ya puede juzgar tu trabajo. Etiqueta los estilos de cada pieza: así es como te encuentran las búsquedas por estilo.',
    },
    {
      title: 'Verifícate',
      body: 'Manda en la app tu identificación oficial, tu certificado de patógenos transmitidos por sangre y tu licencia de tatuaje. Nuestro equipo los revisa y agrega la insignia de Artista verificado a tu perfil.',
    },
    {
      title: 'Deja que te encuentren',
      body: 'La gente te encuentra por estilo y ubicación, y Modo viaje muestra dónde vas a estar.',
    },
  ],
  ownedTitle: 'De la industria del tatuaje',
  owned: [
    'TATULOGUE es de tatuadores y de la industria del tatuaje, sin capital de riesgo. Queremos resolver los problemas que tienen tatuadores y coleccionistas en todo el mundo, empezando por lo difícil que es encontrar al artista indicado. Conoce a los [tatuadores y socios de la industria](/investors) que están detrás (en inglés).',
  ],
  readTitle: 'Para leer',
  read: [
    { href: '/blog/cuanto-cuesta-un-tatuaje-en-mexico', text: 'Cuánto cuesta un tatuaje en México' },
    { href: '/blog/cuidados-de-un-tatuaje-nuevo', text: 'Cuidados de un tatuaje nuevo, para compartir con tus clientes' },
    { href: '/proceso-de-cicatrizacion-de-un-tatuaje', text: 'Proceso de cicatrización de un tatuaje, día por día' },
    { href: '/artists', text: 'Los artistas verificados que ya tienen su página (en inglés)' },
  ],
  faqTitle: 'Lo que preguntan los tatuadores',
  faq: [
    {
      q: '¿TATULOGUE es gratis para tatuadores?',
      a: 'Sí. Crear tu perfil, subir tu trabajo y aparecer en las búsquedas es gratis, y TATULOGUE siempre va a ser gratis.',
    },
    {
      q: '¿Qué necesito para registrarme como tatuador?',
      a: 'Tener 18 años o más. Al registrarte como artista, la app te pregunta si tienes un certificado de patógenos transmitidos por sangre vigente; si todavía no lo tienes, puedes entrar como aficionado. Para la insignia de Artista verificado te pide tu identificación oficial, ese certificado y tu licencia de tatuaje, y nuestro equipo los revisa.',
    },
    {
      q: '¿Cómo encuentra la gente mi trabajo?',
      a: 'Buscan por estilo de tatuaje, por ciudad o con Artistas cerca de mí. Elige hasta cinco especialidades en tu perfil y etiqueta los estilos de cada pieza para salir en esas búsquedas.',
    },
    {
      q: '¿La gente puede ver dónde voy a hacer guest spot?',
      a: 'Sí. Agrega el viaje en Modo viaje y tu perfil muestra la ciudad y las fechas en que vas a estar ahí.',
    },
    {
      q: '¿TATULOGUE permite arte hecho con IA?',
      a: 'No. El contenido hecho con IA está prohibido en TATULOGUE, para siempre. Cualquiera puede reportar una publicación como contenido generado con IA, y nuestro equipo la revisa.',
    },
    {
      q: '¿En qué se diferencia de Instagram?',
      a: 'Está hecha solo para el trabajo de tatuaje. La gente busca por estilo y ubicación, el contenido con IA está prohibido y es de tatuadores y de la industria, no de una empresa de publicidad.',
    },
    {
      q: '¿TATULOGUE está en México?',
      a: 'Sí. Está en iPhone y Android en México, Estados Unidos y Canadá, y en cualquier navegador en app.tatulogue.com. La app está en español.',
    },
  ],
  ctaHeading: 'Crea tu perfil. Sube 5 piezas.',
  ctaBody: 'Gratis en iPhone, Android y la web, y en español. Elige Artista al registrarte y la gente que busca tus estilos te va a poder encontrar.',
  ctaWeb: 'Únete gratis en la web',
  otherLang: { label: 'In English:', text: 'the app for tattoo artists', href: EN_PATH, hrefLang: 'en' },
};

/** Splits "see [this](/x) now" into text and link parts. */
export function linkParts(text) {
  const parts = [];
  const re = /\[([^\]]+)\]\(([^)\s]+)\)/g;
  let last = 0;
  let m;
  while ((m = re.exec(text))) {
    if (m.index > last) parts.push({ text: text.slice(last, m.index) });
    parts.push({ text: m[1], href: m[2] });
    last = m.index + m[0].length;
  }
  if (last < text.length) parts.push({ text: text.slice(last) });
  return parts;
}

/** The page's /app smart link: its src, plus cc=mx on the Spanish page. */
export function appHref(copy) {
  return copy.lang === 'es-MX' ? `/app?src=${copy.src}&cc=mx` : `/app?src=${copy.src}`;
}
