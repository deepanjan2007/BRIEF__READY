import { useEffect, useState } from 'react';
import { motion } from 'motion/react';
import { ScrollProgressBar } from './ScrollPrimitives';
import type { UiStrings } from '../lib/i18n';

interface NavbarProps {
  onStartReview: () => void;
  t: UiStrings;
}

export function Navbar({ onStartReview, t }: NavbarProps) {
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 16);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  return (
    <>
      <header
        className={`sticky top-0 z-50 border-b border-slate-200/90 bg-white/92 text-slate-900 backdrop-blur-md transition-shadow duration-200 ${
          scrolled ? 'shadow-[0_6px_24px_-14px_rgba(15,23,42,0.18)]' : ''
        }`}
      >
        <div className="mx-auto flex h-[64px] max-w-[1180px] items-center justify-between gap-8 px-5 sm:px-8">
          {/* Zone 1: Single-line brand lockup */}
          <a
            href="#top"
            className="flex shrink-0 items-center gap-2.5 whitespace-nowrap text-[1.06rem] font-bold tracking-[-0.02em] text-slate-950"
          >
            <motion.span
              whileHover={{ scale: 1.04 }}
              transition={{ duration: 0.16 }}
              className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-[#0f172a] text-sm font-bold text-white"
              aria-hidden="true"
            >
              B
            </motion.span>
            <span>BriefReady</span>
          </a>

          {/* Zone 2: Clean single-line navigation links */}
          <nav
            aria-label="Primary navigation"
            className="hidden items-center gap-7 text-sm font-medium text-slate-600 md:flex"
          >
            <a
              href="#how-it-works"
              className="shrink-0 whitespace-nowrap py-1 transition-colors hover:text-slate-950"
            >
              {t.navHowItWorks}
            </a>
            <a
              href="#before-after"
              className="shrink-0 whitespace-nowrap py-1 transition-colors hover:text-slate-950"
            >
              {t.navBeforeAfter}
            </a>
            <a
              href="#app"
              className="shrink-0 whitespace-nowrap py-1 transition-colors hover:text-slate-950"
            >
              {t.navReviewTool}
            </a>
            <a
              href="#saved-briefs"
              className="shrink-0 whitespace-nowrap py-1 transition-colors hover:text-slate-950"
            >
              {t.navSavedBriefs}
            </a>
            <a
              href="#reviews"
              className="shrink-0 whitespace-nowrap py-1 transition-colors hover:text-slate-950"
            >
              {t.navReviews}
            </a>
          </nav>

          {/* Zone 3: Single primary CTA */}
          <div className="shrink-0">
            <button
              type="button"
              onClick={onStartReview}
              className="shrink-0 cursor-pointer whitespace-nowrap rounded-lg bg-[#0f172a] px-4 py-2 text-sm font-semibold text-white shadow-xs transition-colors hover:bg-[#1e293b]"
            >
              {t.navPrimaryCta}
            </button>
          </div>
        </div>
      </header>
      <ScrollProgressBar />
    </>
  );
}
