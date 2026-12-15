import type { SupabaseClient } from '@supabase/supabase-js';

export const ID_CHUNK_SIZE: number;
export const PAGE_SIZE: number;
export function fetchPrivateNames(client: SupabaseClient, ids?: readonly string[]): Promise<Map<string, string>>;
export function nameFor(
  names: ReadonlyMap<string, string>,
  id: string,
  usersFullName: string | null | undefined,
  fallback?: string | null
): string | null;
export function withPrivateName<T extends { id: string; full_name: string | null }>(
  row: T,
  names: ReadonlyMap<string, string>
): T;
export function searchPrivateNameIds(client: SupabaseClient, term: string, limit: number): Promise<string[]>;
