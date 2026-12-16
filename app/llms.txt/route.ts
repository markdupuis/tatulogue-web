import { getAllPostMeta, isNewsRoundup, shouldNoindex } from '@/lib/blog';
import { getCities } from '@/lib/cities';
import { getStyles, styleCopy } from '@/lib/styles';

export const dynamic = 'force-static';

const SITE_URL = 'https://tatulogue.com';
// Listed under "Key pages", so not repeated under "Guides".
const KEY_PAGE_SLUGS = new Set(['what-is-tatulogue']);

export function GET() {
  const guides = getAllPostMeta('blog').filter(
    post => !isNewsRoundup(post) && !shouldNoindex(post) && !KEY_PAGE_SLUGS.has(post.slug),
  );

  const lines = [
    '# Tatulogue',
    '',
    '> Tatulogue (tatulogue.com) is a social platform built for tattoo artists and collectors. Discover artists by style and location and share work.',
    '',
    '## Key pages',
    `- What is Tatulogue: ${SITE_URL}/blog/what-is-tatulogue`,
    `- Blog: ${SITE_URL}/blog`,
    `- For tattoo artists (free portfolio app: upload work, tag styles, get found by style and location; no AI content): ${SITE_URL}/for-tattoo-artists`,
    `- App para tatuadores (the artists page in Spanish, for Mexico): ${SITE_URL}/app-para-tatuadores`,
    `- Tattoo conventions 2027 (US, Canada, Mexico): ${SITE_URL}/tattoo-conventions-2027`,
    `- Tattoo artists by city: ${SITE_URL}/tattoo-artists`,
    ...getCities().map(c => `- Tattoo artists in ${c.city}, ${c.stateName}: ${SITE_URL}/tattoo-artists/${c.slug}`),
    `- Tattoo artists by style: ${SITE_URL}/tattoo-styles`,
    `- Verified tattoo artists, one page each, by state: ${SITE_URL}/artists`,
    ...getStyles().map(s => `- ${styleCopy(s).display} tattoos: ${SITE_URL}/tattoo-styles/${s.slug}`),
    `- Tattoo meanings (what tattoo symbols mean, by culture and style, with sources): ${SITE_URL}/tattoo-meanings`,
    `- Significado de los tatuajes (the tattoo meanings in Spanish, for Mexico, with sources): ${SITE_URL}/significado-de-los-tatuajes`,
    `- Tattoo cost calculator (price ranges from linked shop pages and guides): ${SITE_URL}/tattoo-cost-calculator`,
    `- Calculadora de precio de tatuajes (the cost calculator in Spanish, for Mexico, in pesos, from two linked Mexican price guides, with studio prices beside it): ${SITE_URL}/calculadora-de-precio-de-tatuajes`,
    `- Tattoo pain chart (pain by body part from five linked pain charts): ${SITE_URL}/tattoo-pain-chart`,
    `- Which tattoo style suits you? (a 7-question quiz that points to one of the style pages above): ${SITE_URL}/tattoo-style-quiz`,
    `- ¿Qué estilo de tatuaje va contigo? (the style quiz in Spanish, for Mexico, same questions and scoring): ${SITE_URL}/que-estilo-de-tatuaje-va-contigo`,
    `- Dónde duele más tatuarse (the tattoo pain chart in Spanish, for Mexico, same levels and sources): ${SITE_URL}/donde-duele-mas-tatuarse`,
    `- Tattoo healing timeline (what is normal on each day of healing, and when to see a doctor, from linked health sources): ${SITE_URL}/tattoo-healing-timeline`,
    `- Proceso de cicatrización de un tatuaje (the healing timeline in Spanish, for Mexico, with Mexico's emergency number 911): ${SITE_URL}/proceso-de-cicatrizacion-de-un-tatuaje`,
    `- Changelog: ${SITE_URL}/changelog`,
    '',
    '## Guides',
    ...guides.map(post => `- ${post.title}: ${SITE_URL}/blog/${post.slug}`),
    '',
  ];

  return new Response(lines.join('\n'), {
    headers: { 'Content-Type': 'text/plain; charset=utf-8' },
  });
}
