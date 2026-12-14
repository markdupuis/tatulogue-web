export declare const BLOG_BANNER_SRC: 'blog_banner';
export declare const BLOG_BANNER_SRC_ES: 'blog_banner_es';
export declare const PHONE_MAX_WIDTH: number;
export interface BlogBannerText {
  label: string;
  title: string;
  sub: string;
  button: string;
  dismiss: string;
}
export declare const BLOG_BANNER_TEXT: { en: BlogBannerText; es: BlogBannerText };
export declare function isSpanishLang(lang: string | null | undefined): boolean;
export declare function blogBannerLang(lang: string | null | undefined): 'en' | 'es';
export declare function blogBannerSrc(lang?: string | null): 'blog_banner' | 'blog_banner_es';
export declare function blogBannerText(lang?: string | null): BlogBannerText;
export declare function isBlogPostPath(pathname: string | null | undefined): boolean;
export declare function blogBannerHref(lang?: string | null): string;
export declare function showsBlogBanner(input: {
  pathname: string;
  platform: 'ios' | 'android' | 'desktop';
  viewportWidth: number;
  /** The page's content language, from its <article lang>, if any. */
  lang?: string | null;
}): boolean;

export declare const APP_CARD_SRC: 'app_bar';
export declare const APP_CARD_SRC_ES: 'app_bar_es';
export declare const APP_CARD_CAMPAIGN: 'sticky_app_bar';
export declare const APP_CARD_CAMPAIGN_ES: 'sticky_app_bar_es';
export interface AppCardText {
  label: string;
  title: string;
  sub: string;
  shortTitle: string;
  shortSub: string;
  web: string;
  shortWeb: string;
  dismiss: string;
  qr: string;
}
export declare const APP_CARD_TEXT: { en: AppCardText; es: AppCardText };
export declare function appCardText(lang?: string | null): AppCardText;
export declare function appCardSrc(lang?: string | null): 'app_bar' | 'app_bar_es';
export declare function appCardCampaign(lang?: string | null): 'sticky_app_bar' | 'sticky_app_bar_es';
export declare function appCardQrLink(base: string, lang?: string | null): string;
export declare const APP_CARD_WIDTH: { full: number; compact: number };
export declare const APP_CARD_RIGHT: number;
export declare const APP_CARD_GAP: number;
export type AppCardLayout = 'full' | 'compact' | 'none';
export declare function appCardLayout(input: { viewportWidth: number; contentRight: number | null }): AppCardLayout;
