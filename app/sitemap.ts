import { execSync } from 'child_process';
import type { MetadataRoute } from 'next';

import { getAllPostMeta, lastModifiedIso, shouldNoindex } from '@/lib/blog';
import { AUTHORS } from '@/lib/authors';
import { getCities } from '@/lib/cities';
import { getStyles } from '@/lib/styles';
import { ARTISTS } from '@/lib/artists';
import { artistUrl, directoryCountedOn, getIndexableDirectoryArtists } from '@/lib/artistPages';

const BASE_URL = 'https://tatulogue.com';

type StaticRoute = {
  path: string;
  // Source files whose last commit date is the page's last content change.
  sources: string[];
  changeFrequency: MetadataRoute.Sitemap[number]['changeFrequency'];
  priority: number;
};

const STATIC_ROUTES: StaticRoute[] = [
  { path: '/', sources: ['app/page.tsx', 'app/HomeClient.tsx'], changeFrequency: 'weekly', priority: 1.0 },
  { path: '/about', sources: ['app/about/page.tsx'], changeFrequency: 'monthly', priority: 0.7 },
  {
    path: '/tattoo-conventions-2027',
    sources: ['app/tattoo-conventions-2027/page.tsx', 'lib/conventions.ts', 'content/conventions/conventions-2027.json'],
    changeFrequency: 'weekly',
    priority: 0.8,
  },
  {
    path: '/tattoo-artists',
    sources: ['app/tattoo-artists/page.tsx', 'lib/cities.ts', 'content/cities/cities.json'],
    changeFrequency: 'monthly',
    priority: 0.8,
  },
  ...getCities().map(
    (c): StaticRoute => ({
      path: `/tattoo-artists/${c.slug}`,
      sources: ['app/tattoo-artists/[city]/page.tsx', 'lib/cities.ts', 'content/cities/cities.json'],
      changeFrequency: 'monthly',
      priority: 0.8,
    }),
  ),
  {
    path: '/tattoo-styles',
    sources: ['app/tattoo-styles/page.tsx', 'lib/styles.ts', 'content/styles/styles.json'],
    changeFrequency: 'monthly',
    priority: 0.8,
  },
  ...getStyles().map(
    (s): StaticRoute => ({
      path: `/tattoo-styles/${s.slug}`,
      sources: ['app/tattoo-styles/[style]/page.tsx', 'lib/styles.ts', 'content/styles/styles.json'],
      changeFrequency: 'monthly',
      priority: 0.8,
    }),
  ),
  {
    path: '/tattoo-meanings',
    sources: ['app/tattoo-meanings/page.tsx', 'lib/tattooMeanings.js'],
    changeFrequency: 'monthly',
    priority: 0.8,
  },
  {
    path: '/significado-de-los-tatuajes',
    sources: ['app/significado-de-los-tatuajes/page.tsx', 'lib/tattooMeaningsEs.js'],
    changeFrequency: 'monthly',
    priority: 0.8,
  },
  {
    path: '/tattoo-cost-calculator',
    sources: ['app/tattoo-cost-calculator/page.tsx', 'app/tattoo-cost-calculator/CostCalculator.tsx', 'lib/costEstimator.js'],
    changeFrequency: 'monthly',
    priority: 0.8,
  },
  {
    path: '/calculadora-de-precio-de-tatuajes',
    sources: [
      'app/calculadora-de-precio-de-tatuajes/page.tsx',
      'app/calculadora-de-precio-de-tatuajes/CalculadoraDePrecio.tsx',
      'lib/costEstimator.js',
      'lib/costEstimatorEs.js',
    ],
    changeFrequency: 'monthly',
    priority: 0.8,
  },
  {
    path: '/tattoo-pain-chart',
    sources: ['app/tattoo-pain-chart/page.tsx', 'app/tattoo-pain-chart/PainChart.tsx', 'lib/painChart.js'],
    changeFrequency: 'monthly',
    priority: 0.8,
  },
  {
    path: '/tattoo-style-quiz',
    sources: ['app/tattoo-style-quiz/page.tsx', 'app/tattoo-style-quiz/StyleQuiz.tsx', 'lib/styleQuiz.js'],
    changeFrequency: 'monthly',
    priority: 0.8,
  },
  {
    path: '/que-estilo-de-tatuaje-va-contigo',
    sources: [
      'app/que-estilo-de-tatuaje-va-contigo/page.tsx',
      'app/que-estilo-de-tatuaje-va-contigo/TestDeEstilo.tsx',
      'lib/styleQuiz.js',
      'lib/styleQuizEs.js',
    ],
    changeFrequency: 'monthly',
    priority: 0.8,
  },
  {
    path: '/donde-duele-mas-tatuarse',
    sources: [
      'app/donde-duele-mas-tatuarse/page.tsx',
      'app/donde-duele-mas-tatuarse/MapaDelDolor.tsx',
      'app/tattoo-pain-chart/PainChart.tsx',
      'lib/painChart.js',
      'lib/painChartEs.js',
    ],
    changeFrequency: 'monthly',
    priority: 0.8,
  },
  {
    path: '/tattoo-healing-timeline',
    sources: [
      'app/tattoo-healing-timeline/page.tsx',
      'app/tattoo-healing-timeline/HealingTimeline.tsx',
      'app/tattoo-healing-timeline/SourcedList.tsx',
      'lib/healingTimeline.js',
    ],
    changeFrequency: 'monthly',
    priority: 0.8,
  },
  {
    path: '/proceso-de-cicatrizacion-de-un-tatuaje',
    sources: [
      'app/proceso-de-cicatrizacion-de-un-tatuaje/page.tsx',
      'app/proceso-de-cicatrizacion-de-un-tatuaje/LineaDeTiempo.tsx',
      'app/proceso-de-cicatrizacion-de-un-tatuaje/ListaConFuentes.tsx',
      'lib/healingTimelineEs.js',
    ],
    changeFrequency: 'monthly',
    priority: 0.8,
  },
  {
    path: '/for-tattoo-artists',
    sources: ['app/for-tattoo-artists/page.tsx', 'components/site/ForArtists.tsx', 'lib/forArtists.js'],
    changeFrequency: 'monthly',
    priority: 0.9,
  },
  {
    path: '/app-para-tatuadores',
    sources: ['app/app-para-tatuadores/page.tsx', 'components/site/ForArtists.tsx', 'lib/forArtists.js'],
    changeFrequency: 'monthly',
    priority: 0.8,
  },
  { path: '/contact', sources: ['app/contact/page.tsx'], changeFrequency: 'monthly', priority: 0.6 },
  { path: '/shop-kit', sources: ['app/shop-kit/page.tsx', 'lib/shopKit/art.js'], changeFrequency: 'monthly', priority: 0.6 },
  { path: '/privacy', sources: ['app/privacy/page.tsx'], changeFrequency: 'yearly', priority: 0.3 },
  { path: '/terms', sources: ['app/terms/page.tsx'], changeFrequency: 'yearly', priority: 0.3 },
];

function lastCommitDate(file: string): Date | null {
  try {
    const out = execSync(`git log -1 --format=%cI -- "${file}"`, {
      cwd: process.cwd(),
      stdio: ['ignore', 'pipe', 'ignore'],
    })
      .toString()
      .trim();
    const date = new Date(out);
    return Number.isNaN(date.getTime()) ? null : date;
  } catch {
    return null;
  }
}

function newest(dates: Array<Date | null>, fallback: Date): Date {
  const valid = dates.filter((d): d is Date => d !== null);
  if (valid.length === 0) return fallback;
  return valid.reduce((a, b) => (a.getTime() > b.getTime() ? a : b));
}

export default function sitemap(): MetadataRoute.Sitemap {
  const blog = getAllPostMeta('blog').filter(post => !shouldNoindex(post));
  const changelog = getAllPostMeta('changelog');

  const newestBlog = newest(blog.map(p => new Date(lastModifiedIso(p))), new Date(0));
  const newestChangelog = newest(changelog.map(p => new Date(lastModifiedIso(p))), new Date(0));

  const staticRoutes: MetadataRoute.Sitemap = STATIC_ROUTES.map(route => ({
    url: `${BASE_URL}${route.path}`,
    lastModified: newest(route.sources.map(lastCommitDate), newestBlog),
    changeFrequency: route.changeFrequency,
    priority: route.priority,
  }));

  const sectionIndexes: MetadataRoute.Sitemap = [
    { url: `${BASE_URL}/blog`, lastModified: newestBlog, changeFrequency: 'weekly', priority: 0.9 },
    { url: `${BASE_URL}/changelog`, lastModified: newestChangelog, changeFrequency: 'monthly', priority: 0.4 },
  ];

  const authorRoutes: MetadataRoute.Sitemap = Object.values(AUTHORS).map(author => ({
    url: `${BASE_URL}/authors/${author.slug}`,
    lastModified: newest(
      blog.filter(p => p.author === author.name).map(p => new Date(lastModifiedIso(p))),
      newestBlog,
    ),
    changeFrequency: 'monthly',
    priority: 0.5,
  }));

  const blogRoutes: MetadataRoute.Sitemap = blog.map(post => ({
    url: `${BASE_URL}/blog/${post.slug}`,
    lastModified: new Date(lastModifiedIso(post)),
    changeFrequency: 'monthly',
    priority: 0.8,
  }));

  const changelogRoutes: MetadataRoute.Sitemap = changelog.map(entry => ({
    url: `${BASE_URL}/changelog/${entry.slug}`,
    lastModified: new Date(lastModifiedIso(entry)),
    changeFrequency: 'yearly',
    priority: 0.3,
  }));

  // Artist pages: the hand-made ones in lib/artists.ts, then one per verified
  // artist from the directory snapshot (content/artists/directory.json), dated
  // by the day that snapshot was read. Pages with no bio and no posts stay out
  // (isIndexable in lib/artistDirectory.js) until the artist adds one.
  const directoryDate = new Date(`${directoryCountedOn()}T00:00:00Z`);
  const artistIndex: MetadataRoute.Sitemap = [
    {
      url: `${BASE_URL}/artists`,
      lastModified: newest([lastCommitDate('app/artists/page.tsx')], directoryDate),
      changeFrequency: 'weekly',
      priority: 0.7,
    },
  ];
  const curatedArtistRoutes: MetadataRoute.Sitemap = Object.values(ARTISTS)
    .filter(a => a.enabled !== false)
    .map(a => ({
      url: `${BASE_URL}/artists/${a.slug}`,
      lastModified: newest([lastCommitDate('lib/artists.ts'), lastCommitDate('app/artists/[slug]/page.tsx')], newestBlog),
      changeFrequency: 'monthly',
      priority: 0.6,
    }));
  const directoryArtistRoutes: MetadataRoute.Sitemap = getIndexableDirectoryArtists()
    .filter(a => !Object.prototype.hasOwnProperty.call(ARTISTS, a.slug))
    .map(a => ({
      url: artistUrl(a),
      lastModified: directoryDate,
      changeFrequency: 'weekly',
      priority: 0.6,
    }));

  return [
    ...staticRoutes,
    ...sectionIndexes,
    ...authorRoutes,
    ...blogRoutes,
    ...changelogRoutes,
    ...artistIndex,
    ...curatedArtistRoutes,
    ...directoryArtistRoutes,
  ];
}
