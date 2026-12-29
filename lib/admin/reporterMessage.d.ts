import type { SupabaseClient } from '@supabase/supabase-js';

export interface ReporterMessageResult {
  ok: boolean;
  error?: string;
  /** Set when the message was sent but a follow-up step failed. */
  warning?: string;
}

export function sendReporterMessage(
  client: SupabaseClient,
  recipientId: string,
  text: string
): Promise<ReporterMessageResult>;
