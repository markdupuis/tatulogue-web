'use client';

import { useEffect, useState, type FormEvent } from 'react';
import { supabase } from '../../lib/supabase';
import { sendReporterMessage } from '../../lib/admin/reporterMessage';
import type { BugReport } from '../../lib/admin/types';

interface ReporterMessageModalProps {
  report: BugReport;
  onClose: () => void;
}

export default function ReporterMessageModal({ report, onClose }: ReporterMessageModalProps) {
  const [text, setText] = useState('');
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sentNote, setSentNote] = useState<string | null>(null);

  useEffect(() => {
    function handleKey(e: KeyboardEvent) {
      if (e.key === 'Escape') onClose();
    }
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [onClose]);

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setSending(true);
    setError(null);
    try {
      const result = await sendReporterMessage(supabase, report.reporter_id, text);
      if (result.ok) setSentNote(result.warning ?? 'Message sent.');
      else setError(result.error ?? 'Could not send. Please try again.');
    } catch {
      setError('Could not confirm the message was sent. Check Messages in the app before trying again.');
    }
    setSending(false);
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-black/70 p-4 backdrop-blur-sm sm:items-center"
      role="dialog"
      aria-modal="true"
      aria-label={`Message @${report.reporter_username}`}
      onMouseDown={(e) => {
        // Only an empty box closes on an outside click, so a draft isn't lost.
        if (e.target === e.currentTarget && (!text.trim() || sentNote)) onClose();
      }}
    >
      <div className="my-8 w-full max-w-lg rounded-2xl border border-white/8 bg-[#0c0c14] p-6 shadow-2xl">
        <h2 className="text-base font-semibold text-white">Message @{report.reporter_username}</h2>
        <p className="mt-1 truncate text-sm text-white/40">About: {report.title}</p>

        {sentNote ? (
          <div className="mt-5 space-y-4">
            <p role="status" className="text-sm text-white/70">
              {sentNote} Replies show up in Messages in the app.
            </p>
            <button
              type="button"
              autoFocus
              onClick={onClose}
              className="rounded-xl bg-violet-600 px-4 py-1.5 text-sm font-medium text-white transition-colors hover:bg-violet-500"
            >
              Done
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="mt-5 space-y-4">
            <textarea
              autoFocus
              aria-label="Message"
              value={text}
              onChange={(e) => setText(e.target.value)}
              rows={5}
              placeholder="Write a message"
              className="w-full rounded-lg border border-white/15 bg-white/[0.03] px-3 py-2 text-sm text-white placeholder:text-white/30 focus:border-violet-400 focus:outline-none"
            />
            {error && (
              <p role="alert" className="text-sm text-red-400">
                {error}
              </p>
            )}
            <div className="flex items-center gap-3">
              <button
                type="submit"
                disabled={sending || !text.trim()}
                className="rounded-xl bg-violet-600 px-4 py-1.5 text-sm font-medium text-white transition-colors hover:bg-violet-500 disabled:opacity-50"
              >
                {sending ? 'Sending…' : 'Send message'}
              </button>
              <button
                type="button"
                disabled={sending}
                onClick={onClose}
                className="rounded-xl border border-white/15 px-4 py-1.5 text-sm text-white/60 transition-colors hover:border-white/30 hover:text-white"
              >
                Cancel
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
