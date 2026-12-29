import type { SupabaseClient } from '@supabase/supabase-js';

export interface BlockedInstagram {
  id: string;
  username: string;
  created_at: string;
}

export const TABLE: string;
export function cleanUsername(value: unknown): string;
export function fetchBlockedInstagram(client: SupabaseClient): Promise<{ rows: BlockedInstagram[]; error: string | null }>;
export function addBlockedInstagram(client: SupabaseClient, value: string): Promise<{ row: BlockedInstagram | null; error: string | null }>;
export function removeBlockedInstagram(client: SupabaseClient, id: string): Promise<{ error: string | null }>;
