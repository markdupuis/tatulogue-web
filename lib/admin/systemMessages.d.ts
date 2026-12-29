import type { SupabaseClient } from '@supabase/supabase-js';

export interface SystemMessage {
  id: string;
  title: string;
  body: string;
  created_at: string;
  ended_at: string | null;
  /** Who sent it, as they were called at the time. */
  sent_by_name: string;
  audience_count: number;
  ok_count: number;
}

export interface SystemMessageResult {
  ok: boolean;
  error?: string;
}

export const TITLE_MAX: number;
export const BODY_MAX: number;
export function fetchSystemMessages(client: SupabaseClient): Promise<{ messages: SystemMessage[]; error: string | null }>;
export function countAccounts(client: SupabaseClient): Promise<number | null>;
export function sendSystemMessage(client: SupabaseClient, title: string, body: string): Promise<SystemMessageResult>;
export function endSystemMessage(client: SupabaseClient, id: string): Promise<SystemMessageResult>;
