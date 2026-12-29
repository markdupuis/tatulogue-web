// Copy for /alternative-social-media: what alternative social media is, who
// owns the main ones, and where TATULOGUE fits. Rendered by
// app/alternative-social-media/page.tsx; tests/altSocial.test.mjs reads it.
//
// Plain JavaScript so the tests can import it with Node. Inline links are
// written [text](/path) or [text](https://...).
//
// Every fact about another company was read on the page linked next to it on
// CHECKED_ON. Read the sources again before changing a line or the date.
//
// Wording rules for TATULOGUE itself:
// - TATULOGUE, LLC is a company with investors (tattoo artists and industry
//   partners, /investors). Say "no venture capital", never "no corporation" or
//   "no investors".
// - The app shows ads (Google Play labels it "Contains ads"). Say so.
// - It has a ranked For You feed as well as a Following feed. Say so.

export const PATH = '/alternative-social-media';
export const SRC = 'alternative_social_media';
export const CHECKED_ON = '2026-12-29';
export const CHECKED_LABEL = 'December 29, 2026';

export const TITLE = 'Alternative Social Media: Who Owns It and Which to Pick | TATULOGUE';
export const OG_TITLE = 'Alternative social media: who owns it and which to pick';
export const DESCRIPTION =
  'What alternative social media is, who owns Bluesky, Mastodon, Pixelfed, Cara and TATULOGUE, who pays for them, and which one fits you. Every claim is sourced.';

export const LEAD = [
  'Alternative social media, or alt social media, is any social app that isn’t run by one of the giant ad companies. Some are nonprofits. Some are small companies. Some have venture capital behind them, which surprises people.',
  'So before you move, ask two things: who owns it, and who pays for it. Here are the answers for the main ones, including ours.',
];

export const WHY_TITLE = 'Why people are looking for social media without a big corporation behind it';
export const WHY = [
  'Follow the money. Meta, which owns Instagram and Facebook, took in $200.97 billion in 2025, and $196.18 billion of that was advertising ([Meta’s 2025 results](https://investor.atmeta.com/investor-news/press-release-details/2026/Meta-Reports-Fourth-Quarter-and-Full-Year-2025-Results/default.aspx)). That’s about 98 cents of every dollar.',
  'The feed follows from that. Instagram says its Feed mixes posts from accounts you follow, posts from accounts you don’t, and ads, and that Reels is mostly accounts you don’t follow ([Instagram Ranking Explained](https://about.instagram.com/blog/announcements/instagram-ranking-explained)). You picked who to follow. The app picks what you see.',
  'An alternative doesn’t fix that by being small. It fixes it by having different owners, different rules, or both.',
];

/** @typedef {{ name: string, bestFor: string, owner: string, money: string, feed: string, url?: string, sources: { label: string, href: string }[] }} App */
/** @type {App[]} */
export const APPS = [
  {
    name: 'TATULOGUE',
    bestFor: 'Tattoo artists, collectors, and anyone who lives in tattoo culture',
    owner:
      'TATULOGUE, LLC, a Utah company. Its investors are tattoo artists and industry partners. No venture capital.',
    money: 'Free to use. The app shows some ads. The company has committed to giving 50% of all profits back to the tattoo community.',
    feed: 'A ranked For You feed and a separate Following feed. Search by style and location. AI content is banned.',
    sources: [
      { label: 'Our investors', href: '/investors' },
      { label: 'Why no venture capital', href: '/blog/tatulogue-no-vc-no-ai' },
    ],
  },
  {
    name: 'Bluesky',
    bestFor: 'News, conversation, and people leaving X',
    owner:
      'Bluesky Social, a public benefit corporation. It is backed by venture capital: a $100 million round in April 2025, led by Bain Capital Crypto.',
    money: 'Mostly investors so far.',
    feed: 'You choose. Anyone can build a feed, and there are more than 40,000 to pick from.',
    sources: [
      { label: 'Bluesky on its Series B', href: 'https://bsky.social/about/blog/03-19-2026-series-b' },
      { label: 'Bluesky FAQ', href: 'https://bsky.social/about/faq' },
      { label: 'Wikipedia', href: 'https://en.wikipedia.org/wiki/Bluesky' },
    ],
  },
  {
    name: 'Mastodon',
    bestFor: 'People who want no single company in charge',
    owner:
      'A nonprofit project run through a German company and a US charity, with a new Belgian nonprofit planned as its home. Thousands of separate servers, each with its own rules.',
    money: 'Donations and sponsors, plus some paid services.',
    feed: 'Depends on your server. You pick one when you join, which is the part newcomers trip on.',
    sources: [
      { label: 'Mastodon’s November 2025 update', href: 'https://blog.joinmastodon.org/2025/11/the-future-is-ours-to-build-together/' },
      { label: 'About Mastodon', href: 'https://joinmastodon.org/about' },
      { label: 'TechCrunch', href: 'https://techcrunch.com/2025/01/13/mastodon-announces-transition-to-non-profit-structure' },
    ],
  },
  {
    name: 'Pixelfed',
    bestFor: 'Photos, the way early Instagram did them',
    owner: 'An open source project. You join one of many servers, and you can follow people on Mastodon from it.',
    money: 'Donations and grants. It says it has no ads and won’t add them.',
    feed: 'Newest first, from people you follow. No ranking.',
    sources: [{ label: 'pixelfed.org', href: 'https://pixelfed.org/' }],
  },
  {
    name: 'Cara',
    bestFor: 'Illustrators, painters and concept artists showing a portfolio',
    owner: 'The Cara Project, founded by photographer Jingna Zhang.',
    money: 'Free, with in-app purchases. It has asked users for donations to cover hosting.',
    feed: 'Built around portfolios. It filters AI-generated images out of them.',
    sources: [
      { label: 'Cara on the App Store', href: 'https://apps.apple.com/app/cara-art-social/id6450934458' },
      { label: 'Fast Company', href: 'https://www.fastcompany.com/91157162/the-cara-app-went-viral-now-it-faces-new-challenges' },
    ],
  },
];

export const PICK_TITLE = 'Which alternative social media app should you pick?';
export const PICK = [
  { title: 'You want to talk and follow the news', body: 'Bluesky. Just know that it has venture capital investors, like most startups.' },
  { title: 'You want no company in charge at all', body: 'Mastodon or Pixelfed. Expect a little homework picking a server.' },
  { title: 'You draw, paint or do concept art', body: 'Cara. It was made for art portfolios and keeps AI images out of them.' },
  { title: 'You get tattooed, or you do the tattooing', body: 'TATULOGUE. It’s the one on this list built for tattooing, with search by tattoo style and location and artists whose documents we check before they get a Verified Artist badge.' },
];

export const OURS_TITLE = 'Where TATULOGUE fits';
export const OURS = [
  'TATULOGUE is alternative social media for tattoo culture. People over profit. Tattooers post their work, tag the style, and get found by people searching for that style in their city. Collectors follow artists, save pieces, watch short video in Bangers and message the artist straight from the profile.',
  'Two rules sit under it. No venture capital: the money comes from [people inside the tattoo industry](/investors), and that’s [written into our operator agreement](/blog/tatulogue-no-vc-no-ai). And no AI content. Protect the art, protect the artist.',
  'What we’re not: we’re not a nonprofit, we do show some ads, and we’re a lot smaller than Instagram. If you want a general app for everything, one of the others will suit you better. If you want tattoos, start here. You need to be 18 or older.',
  'Tattooer? Read [how it works for artists](/for-tattoo-artists). Looking for one? See [verified tattoo artists by city](/tattoo-artists).',
];

export const FAQ = [
  {
    q: 'What is alternative social media?',
    a: 'Alternative social media, often shortened to alt social media, means social apps outside the big ad-funded platforms such as Instagram, Facebook, TikTok and X. Examples are Bluesky, Mastodon, Pixelfed, Cara and TATULOGUE. They differ a lot in who owns them and who pays for them.',
  },
  {
    q: 'Is there social media that isn’t owned by a corporation?',
    a: 'Yes. Mastodon is run as a nonprofit project, and Pixelfed is open source and funded by donations and grants. Bluesky is a public benefit corporation with venture capital investors. TATULOGUE is an LLC, so it is a company, but it takes no venture capital and its investors come from the tattoo industry.',
  },
  {
    q: 'What is the best alternative to Instagram for photos?',
    a: 'For general photos, Pixelfed is the closest: free, no ads, newest posts first. For art portfolios, look at Cara. For tattoos, look at TATULOGUE, where you can search by tattoo style and location.',
  },
  {
    q: 'Is there an alternative social media app for tattoos?',
    a: 'Yes, TATULOGUE. It’s free on iPhone, Android and the web, for people 18 and older. You can search artists by style and location, follow them and message them. AI content is banned.',
  },
  {
    q: 'Does TATULOGUE have ads?',
    a: 'Yes, some. The app is free and shows ads. It takes no venture capital, and the company has committed to giving 50% of all profits back to the tattoo community.',
  },
];

export const READ = [
  { href: '/blog/what-is-tatulogue', text: 'What is TATULOGUE?' },
  { href: '/blog/tatulogue-no-vc-no-ai', text: 'Why TATULOGUE won’t take VC money, and has no AI' },
  { href: '/blog/instagram-failing-tattoo-artists', text: 'Instagram alternatives for tattoo artists' },
];
