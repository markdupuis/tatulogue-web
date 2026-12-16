import type { Estimate } from './costEstimator';

export declare const MX_READ_ON: string;
export declare const SITE_URL: string;
export declare const COST_ES_PATH: string;
export declare const COST_ES_URL: string;
export declare const COST_EN_PATH: string;
export declare const COST_EN_URL: string;
export declare const COST_ES_SRC: string;
export declare const APP_HREF_ES: string;

export declare const SIZES_ES: { id: string; label: string; cm: string; examples: string }[];
export declare const PLACEMENTS_ES: { id: string; label: string }[];
export declare const FLOOR_ES: Record<string, string>;
export declare const DETAILS_ES: { id: string; label: string; hint: string }[];
export declare const STYLES_ES: { id: string; label: string; detail: string }[];

export interface Fuente {
  name: string;
  where: string;
  kind: string;
  dated: string;
  href: string;
  method?: string;
  /** Where a source's figures sit on several pages, each one. */
  pages?: string[];
}
export declare const FUENTES: Record<string, Fuente>;
export declare const ESTUDIOS: { source: string; prices: string[] }[];
export declare const PRENSA: { source: string; prices: string[] }[];
export declare const TARIFAS: { source: string; hora: string; dia: string }[];
export declare const ANTICIPOS: { source: string; monto: string; reglas: string }[];

export declare function readOnWords(date?: string): string;
export declare function pesos(n: number): string;
export declare function rango(low: number, high: number): string;
export declare function estimar(input: { size: string; placement: string; detail?: string; colour?: boolean }): Estimate;
export declare function sizeEs(id: string): { id: string; label: string; cm: string; examples: string } | undefined;
export declare function costFaqEs(): { q: string; a: string }[];
