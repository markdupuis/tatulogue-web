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
}): boolean;
