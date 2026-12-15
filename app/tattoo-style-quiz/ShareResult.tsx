'use client';

// Share buttons for a quiz result's own page. The phone's share sheet where
// there is one, else copy the link; plus plain share links that work without
// JavaScript. Every link shares the result's own address, whose title and
// card name the style. The Spanish result pages pass Spanish labels.

import { useState } from 'react';

const BTN =
  'inline-flex items-center rounded-full border border-white/15 bg-white/[0.04] px-4 py-2 text-sm text-white/85 transition-colors hover:border-white/35 hover:text-white';

export interface ShareLabels {
  share: string;
  copied: string;
  copyPrompt: string;
}

const EN_LABELS: ShareLabels = { share: 'Share my result', copied: 'Link copied', copyPrompt: 'Copy this link:' };

export default function ShareResult({ url, text, labels = EN_LABELS }: { url: string; text: string; labels?: ShareLabels }) {
  const [copied, setCopied] = useState(false);

  async function share() {
    const nav = typeof navigator !== 'undefined' ? navigator : null;
    if (nav && typeof nav.share === 'function') {
      try {
        await nav.share({ title: text, text, url });
        return;
      } catch {
        // Closed the sheet, or sharing isn't allowed: fall through to copying.
      }
    }
    try {
      await nav?.clipboard?.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      window.prompt(labels.copyPrompt, url);
    }
  }

  const enc = encodeURIComponent;
  return (
    <div className="flex flex-wrap items-center gap-2.5" data-quiz-share="">
      <button
        type="button"
        onClick={share}
        className="tl-btn-energy inline-flex rounded-full px-6 py-3 text-sm font-semibold text-black shadow-[0_0_40px_-8px_rgba(244,141,23,0.8)]"
      >
        {copied ? labels.copied : labels.share}
      </button>
      <a className={BTN} href={`https://wa.me/?text=${enc(`${text} ${url}`)}`} target="_blank" rel="noopener">
        WhatsApp
      </a>
      <a className={BTN} href={`https://twitter.com/intent/tweet?text=${enc(text)}&url=${enc(url)}`} target="_blank" rel="noopener">
        X
      </a>
      <a className={BTN} href={`https://www.facebook.com/sharer/sharer.php?u=${enc(url)}`} target="_blank" rel="noopener">
        Facebook
      </a>
    </div>
  );
}
