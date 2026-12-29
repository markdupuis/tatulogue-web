'use client';

import Link from 'next/link';
import { useEffect, useRef } from 'react';

interface SidebarProps {
  active: string;
}

interface NavItem {
  key: string;
  label: string;
  href: string;
  icon: string;
}

// Overview stays pinned first (it's the dashboard landing page, not really
// part of the alphabetical list); everything else is alphabetized by label
// (#273).
const OVERVIEW_ITEM: NavItem = { key: 'overview', label: 'Overview', href: '/admin', icon: '📊' };

const NAV_ITEMS: NavItem[] = [
  OVERVIEW_ITEM,
  { key: 'affiliates', label: 'Affiliates', href: '/admin/affiliates', icon: '🔗' },
  { key: 'alt-influencers', label: 'Alt Influencers', href: '/admin/alt-influencers', icon: '🦇' },
  { key: 'analytics', label: 'Analytics', href: '/admin/analytics', icon: '📈' },
  { key: 'artists', label: 'Artist Approvals', href: '/admin/artists', icon: '🎨' },
  { key: 'blocked-instagram', label: 'Blocked Instagram', href: '/admin/blocked-instagram', icon: '🚫' },
  { key: 'blogs', label: 'Blogs', href: '/admin/blogs', icon: '📝' },
  { key: 'bugs', label: 'Bug Reports', href: '/admin/bugs', icon: '🐛' },
  { key: 'crm', label: 'CRM', href: '/admin/crm', icon: '🤝' },
  { key: 'instagram-artists', label: 'Instagram Artists', href: '/admin/instagram-artists', icon: '📸' },
  { key: 'roadmap', label: 'Roadmap', href: '/admin/roadmap', icon: '🗺️' },
  { key: 'system-messages', label: 'System Messages', href: '/admin/system-messages', icon: '📣' },
  { key: 'users', label: 'Users', href: '/admin/users', icon: '👥' },
  { key: 'waitlist', label: 'Waitlist', href: '/admin/waitlist', icon: '📋' },
];

export default function Sidebar({ active }: SidebarProps) {
  const navRef = useRef<HTMLElement>(null);
  const activeRef = useRef<HTMLAnchorElement>(null);

  // On phones the menu row scrolls sideways: bring the current page into view.
  // Only the row scrolls, never the page; on wider screens there is nothing to do.
  useEffect(() => {
    const nav = navRef.current;
    const item = activeRef.current;
    if (!nav || !item || nav.scrollWidth <= nav.clientWidth) return;
    if (item.offsetLeft + item.offsetWidth > nav.scrollLeft + nav.clientWidth || item.offsetLeft < nav.scrollLeft) {
      nav.scrollLeft = item.offsetLeft - 12;
    }
  }, [active]);

  return (
    // On phones the menu is a row across the top that scrolls sideways, so the
    // page keeps the full width; from md (768px) up it is the left column.
    <aside className="w-full md:w-56 md:shrink-0 md:min-h-screen border-b md:border-b-0 md:border-r border-white/8 bg-white/[0.02] flex flex-col">
      <div className="px-4 pt-4 pb-2 md:py-6">
        <div className="text-lg font-semibold text-white">TATULOGUE</div>
        <div className="text-xs text-white/40">Admin</div>
      </div>

      <nav ref={navRef} className="relative flex-1 px-3 pb-3 md:pb-0 flex gap-1 overflow-x-auto md:overflow-visible md:block md:space-y-1">
        {NAV_ITEMS.map((item) => {
          const isActive = item.key === active;
          const classes = isActive
            ? 'text-violet-400 bg-violet-600/10 border border-violet-600/20'
            : 'text-white/50 hover:text-white hover:bg-white/[0.04] border border-transparent';
          return (
            <Link
              key={item.key}
              href={item.href}
              ref={isActive ? activeRef : undefined}
              aria-current={isActive ? 'page' : undefined}
              className={`flex shrink-0 items-center gap-2 whitespace-nowrap rounded-xl px-3 py-2 text-sm ${classes}`}
            >
              <span aria-hidden>{item.icon}</span>
              <span>{item.label}</span>
            </Link>
          );
        })}
      </nav>

      <div className="hidden md:block px-3 py-4">
        <Link
          href="/"
          className="block rounded-xl px-3 py-2 text-sm text-white/40 hover:text-white hover:bg-white/[0.04]"
        >
          ← Back to site
        </Link>
      </div>
    </aside>
  );
}
