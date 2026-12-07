import { useEffect, useState } from 'react';
import { motion } from 'motion/react';
import { ScrollProgressBar } from './ScrollPrimitives';

interface NavbarProps {
  onStartReview: () => void;
}

export function Navbar({ onStartReview }: NavbarProps) {
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 20);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  return (
    <>
      <header
        className={`sticky top-0 z-50 border-b-2 border-[#101a2c] bg-[#2447f5] text-white transition-shadow duration-200 ${
          scrolled ? 'shadow-[0_6px_20px_-10px_rgba(16,26,44,0.45)]' : ''
        }`}
      >
        <div className="mx-auto flex h-[62px] max-w-[1180px] items-center justify-between gap-8 px-5 sm:px-8">
          {/* Zone 1: Single-line brand lockup */}
          <a
            href="#top"
            className="flex shrink-0 items-center gap-2.5 whitespace-nowrap text-lg font-bold tracking-tight text-white"
          >
            <motion.span
              whileHover={{ rotate: -8, scale: 1.06 }}
              transition={{ type: 'spring', stiffness: 420, damping: 18 }}
              className="grid h-8 w-8 shrink-0 place-items-center rounded-lg border-2 border-[#101a2c] bg-[#ffe14d] text-base font-extrabold text-[#101a2c]"
              aria-hidden="true"
            >
              B
            </motion.span>
            <span>BriefReady</span>
          </a>

          {/* Zone 2: Clean single-line navigation links */}
          <nav
            aria-label="Primary navigation"
            className="hidden items-center gap-7 text-sm font-medium text-[#dbe3ff] md:flex"
          >
            <a
              href="#how-it-works"
              className="shrink-0 whitespace-nowrap py-1 transition-colors hover:text-white hover:underline hover:decoration-[#ffe14d] hover:decoration-2 hover:underline-offset-4"
            >
              How it works
            </a>
            <a
              href="#before-after"
              className="shrink-0 whitespace-nowrap py-1 transition-colors hover:text-white hover:underline hover:decoration-[#ffe14d] hover:decoration-2 hover:underline-offset-4"
            >
              Before &amp; after
            </a>
            <a
              href="#app"
              className="shrink-0 whitespace-nowrap py-1 transition-colors hover:text-white hover:underline hover:decoration-[#ffe14d] hover:decoration-2 hover:underline-offset-4"
            >
              Review tool
            </a>
            <a
              href="#saved-briefs"
              className="shrink-0 whitespace-nowrap py-1 transition-colors hover:text-white hover:underline hover:decoration-[#ffe14d] hover:decoration-2 hover:underline-offset-4"
            >
              Saved briefs
            </a>
          </nav>

          {/* Zone 3: Single primary CTA */}
          <div className="shrink-0">
            <button
              type="button"
              onClick={onStartReview}
              className="sticker-btn shrink-0 cursor-pointer whitespace-nowrap rounded-[10px] bg-[#ffe14d] px-4 py-2 text-sm font-bold text-[#101a2c]"
            >
              Review a request
            </button>
          </div>
        </div>
      </header>
      <ScrollProgressBar />
    </>
  );
}
