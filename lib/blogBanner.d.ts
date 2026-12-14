export declare const BLOG_BANNER_SRC: 'blog_banner';
export declare const PHONE_MAX_WIDTH: number;
export declare function isBlogPostPath(pathname: string | null | undefined): boolean;
export declare function blogBannerHref(): string;
export declare function showsBlogBanner(input: {
  pathname: string;
  platform: 'ios' | 'android' | 'desktop';
  viewportWidth: number;
}): boolean;
