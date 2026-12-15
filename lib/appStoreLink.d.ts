export declare const APP_STORE_ID: string;
export declare const IPHONE_WEB_FIRST: boolean;
export declare function srcTag(...parts: Array<string | number | null | undefined>): string;
export declare function appStoreHref(src: string, country?: string): string;
export declare function tagAppStoreLinks(html: string, src: string): string;
export declare function playStoreHref(src: string): string;
export declare function tagPlayStoreLinks(html: string, src: string): string;
export declare const WEB_APP_ORIGIN: string;
export declare function webAppSrc(
  tag: { medium?: string; campaign?: string; content?: string } | null | undefined,
  src?: string,
): string;
export declare function tagWebAppLinks(html: string, src: string): string;
