import type { SupabaseClient } from '@supabase/supabase-js';

export interface BanResult {
  ok: boolean;
  error?: string;
}

export function fetchBannedUserIds(client: SupabaseClient): Promise<Set<string>>;
export function banUser(client: SupabaseClient, userId: string, reason: string): Promise<BanResult>;
export function unbanUser(client: SupabaseClient, userId: string): Promise<BanResult>;
