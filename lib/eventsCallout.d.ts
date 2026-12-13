export declare const EVENTS_IN_STORE_APPS: boolean;
export declare const EVENTS_CALLOUT_SRC: Record<string, string>;
export declare function eventsCalloutHref(page: string): string | null;
export declare function eventsCalloutFor(page: string, enabled?: boolean): string | null;
export declare function splitForCallout(html: string): [string, string];
