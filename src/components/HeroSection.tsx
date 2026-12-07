import { useRef, useState } from 'react';
import {
  AnimatePresence,
  motion,
  useScroll,
  useTransform,
} from 'motion/react';
import { ArrowDownRight, Sparkles } from 'lucide-react';
import { HighlightSweep } from './ScrollPrimitives';

interface HeroSectionProps {
  onTrySample: (sampleIndex?: number) => void;
}

const EASE_OUT: [number, number, number, number] = [0.16, 1, 0.3, 1];

export function HeroSection({ onTrySample }: HeroSectionProps) {
  const heroRef = useRef<HTMLElement>(null);
  const [specimenIndex, setSpecimenIndex] = useState<0 | 1>(0);

  const { scrollYProgress } = useScroll({
    target: heroRef,
    offset: ['start start', 'end start'],
  });

  // Smooth scroll-linked parallax transforms (compositor-only)
  const sheetY = useTransform(scrollYProgress, [0, 1], [0, -48]);
  const sheetRotate = useTransform(scrollYProgress, [0, 1], [-1.4, 1.4]);
  const sunY = useTransform(scrollYProgress, [0, 1], [0, 68]);
  const sunScale = useTransform(scrollYProgress, [0, 1], [1, 1.14]);
  const textY = useTransform(scrollYProgress, [0, 1], [0, 24]);

  return (
    <section
      ref={heroRef}
      id="top"
      className="relative overflow-hidden border-b-2 border-[#101a2c] bg-[#2447f5] text-white"
    >
      {/* Parallax decorative stationery shapes */}
      <motion.div
        aria-hidden="true"
        style={{ y: sunY, scale: sunScale }}
        className="pointer-events-none absolute right-[max(16px,3vw)] top-7 hidden h-28 w-28 rounded-full border-2 border-[#101a2c] bg-[#ffe14d] lg:block"
      />
      <motion.div
        aria-hidden="true"
        style={{ y: useTransform(scrollYProgress, [0, 1], [0, -36]) }}
        className="pointer-events-none absolute bottom-14 left-[max(12px,2vw)] hidden h-12 w-12 rotate-12 rounded-lg border-2 border-[#101a2c] bg-[#ff7ab8] lg:block"
      />

      <div className="relative mx-auto grid max-w-[1180px] grid-cols-1 items-center gap-12 px-5 pb-24 pt-12 sm:px-8 lg:grid-cols-[1.06fr_0.94fr] lg:gap-14 lg:pb-28 lg:pt-20">
        {/* Left: Editorial headline + single primary CTA */}
        <motion.div style={{ y: textY }} className="relative z-10">
          <motion.p
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.48, ease: EASE_OUT }}
            className="mb-4 text-sm font-medium text-[#dbe3ff]"
          >
            Client brief review · Instant quote extraction · Zero guesswork
          </motion.p>

          <motion.h1
            initial={{ opacity: 0, y: 22 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.62, delay: 0.08, ease: EASE_OUT }}
            className="text-balance text-[clamp(2.35rem,5vw,4.1rem)] font-bold leading-[1.06] tracking-[-0.03em] text-white"
          >
            Turn a vague client request into a brief everyone agrees on.
          </motion.h1>

          <motion.p
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.16, ease: EASE_OUT }}
            className="mt-6 max-w-[36rem] text-[1.12rem] leading-[1.62] text-[#dbe3ff]"
          >
            Paste what the client sent. BriefReady marks every point as
            confirmed, unclear or missing, quotes their exact words, and drafts
            the brief and follow-up questions to send back. Nothing is guessed.
          </motion.p>

          <motion.div
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.56, delay: 0.24, ease: EASE_OUT }}
            className="mt-8 flex flex-wrap items-center gap-5"
          >
            <button
              type="button"
              onClick={() => onTrySample(0)}
              className="sticker-btn inline-flex cursor-pointer items-center gap-2 whitespace-nowrap rounded-[10px] bg-[#ffe14d] px-6 py-3 text-base font-bold text-[#101a2c]"
            >
              <span>Try it with a sample</span>
              <ArrowDownRight className="h-4 w-4" aria-hidden="true" />
            </button>
            <span className="text-sm text-[#dbe3ff]">
              Runs in your browser · No sign-up required
            </span>
          </motion.div>
        </motion.div>

        {/* Right: Parallax ruled paper specimen with live highlighter sweeps */}
        <motion.div
          initial={{ opacity: 0, y: 36, scale: 0.96 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ duration: 0.72, delay: 0.14, ease: EASE_OUT }}
          style={{ y: sheetY, rotate: sheetRotate }}
          className="relative z-10"
        >
          <figure
            aria-label="Example of a marked-up client request"
            className="ruled-paper relative rounded-[8px] border-2 border-[#101a2c] p-6 text-[#101a2c] shadow-[10px_10px_0_#ff7ab8] sm:p-8"
          >
            {/* Interactive mini specimen switcher */}
            <div className="mb-4 flex items-center justify-between gap-3 border-b border-[#d4dce8] pb-3">
              <span className="text-xs font-semibold text-[#526077]">
                Live markup preview
              </span>
              <div
                role="tablist"
                aria-label="Switch hero preview example"
                className="flex items-center gap-1 rounded-lg border border-[#101a2c] bg-[#f2f4f8] p-0.5 text-xs font-semibold"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={specimenIndex === 0}
                  onClick={() => setSpecimenIndex(0)}
                  className={`cursor-pointer whitespace-nowrap rounded-md px-2.5 py-1 transition-colors ${
                    specimenIndex === 0
                      ? 'bg-[#101a2c] text-white'
                      : 'text-[#101a2c] hover:bg-white'
                  }`}
                >
                  Bakery email
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={specimenIndex === 1}
                  onClick={() => setSpecimenIndex(1)}
                  className={`cursor-pointer whitespace-nowrap rounded-md px-2.5 py-1 transition-colors ${
                    specimenIndex === 1
                      ? 'bg-[#101a2c] text-white'
                      : 'text-[#101a2c] hover:bg-white'
                  }`}
                >
                  Student app
                </button>
              </div>
            </div>

            <AnimatePresence mode="wait">
              {specimenIndex === 0 ? (
                <motion.div
                  key="bakery"
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -8 }}
                  transition={{ duration: 0.25 }}
                >
                  <p className="font-[var(--font-serif)] text-[1.28rem] leading-[34px] text-[#101a2c]">
                    Hi! We need a{' '}
                    <HighlightSweep
                      color="#ffe14d"
                      delay={0.45}
                      inViewOnly={false}
                    >
                      modern
                    </HighlightSweep>{' '}
                    website for our bakery{' '}
                    <HighlightSweep
                      color="#ffe14d"
                      delay={0.85}
                      inViewOnly={false}
                    >
                      ASAP
                    </HighlightSweep>
                    . It should be{' '}
                    <HighlightSweep
                      color="#ffe14d"
                      delay={1.25}
                      inViewOnly={false}
                    >
                      clean and simple
                    </HighlightSweep>
                    , with an{' '}
                    <HighlightSweep
                      color="#7be8a4"
                      delay={1.65}
                      inViewOnly={false}
                    >
                      online ordering
                    </HighlightSweep>{' '}
                    option.
                  </p>

                  <ul className="mt-5 grid gap-2.5 text-[0.9rem]">
                    <motion.li
                      initial={{ opacity: 0, x: -12 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ duration: 0.4, delay: 0.9, ease: EASE_OUT }}
                      className="rounded-md border-2 border-[#101a2c] bg-[#ffe14d] px-3 py-2 font-medium text-[#101a2c]"
                    >
                      <strong className="mr-1.5 font-bold">Unclear:</strong>
                      “modern” could mean many looks. Which sites do you like?
                    </motion.li>
                    <motion.li
                      initial={{ opacity: 0, x: -12 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ duration: 0.4, delay: 1.4, ease: EASE_OUT }}
                      className="rounded-md border-2 border-[#101a2c] bg-[#ff6b6b] px-3 py-2 font-medium text-[#101a2c]"
                    >
                      <strong className="mr-1.5 font-bold">Missing:</strong>
                      Deadline date, page count and who supplies content.
                    </motion.li>
                    <motion.li
                      initial={{ opacity: 0, x: -12 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ duration: 0.4, delay: 1.8, ease: EASE_OUT }}
                      className="rounded-md border-2 border-[#101a2c] bg-[#7be8a4] px-3 py-2 font-medium text-[#101a2c]"
                    >
                      <strong className="mr-1.5 font-bold">Confirmed:</strong>
                      Online ordering feature is explicitly requested.
                    </motion.li>
                  </ul>
                </motion.div>
              ) : (
                <motion.div
                  key="student-app"
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -8 }}
                  transition={{ duration: 0.25 }}
                >
                  <p className="font-[var(--font-serif)] text-[1.28rem] leading-[34px] text-[#101a2c]">
                    Looking for someone to make an{' '}
                    <HighlightSweep
                      color="#7be8a4"
                      delay={0.15}
                      inViewOnly={false}
                    >
                      app for our students
                    </HighlightSweep>{' '}
                    to track homework. It needs to be{' '}
                    <HighlightSweep
                      color="#ffe14d"
                      delay={0.45}
                      inViewOnly={false}
                    >
                      user-friendly and fast
                    </HighlightSweep>
                    . Launch{' '}
                    <HighlightSweep
                      color="#ffe14d"
                      delay={0.75}
                      inViewOnly={false}
                    >
                      soon
                    </HighlightSweep>
                    , budget is{' '}
                    <HighlightSweep
                      color="#ffe14d"
                      delay={1.05}
                      inViewOnly={false}
                    >
                      flexible
                    </HighlightSweep>
                    .
                  </p>

                  <ul className="mt-5 grid gap-2.5 text-[0.9rem]">
                    <motion.li
                      initial={{ opacity: 0, x: -12 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ duration: 0.35, delay: 0.3, ease: EASE_OUT }}
                      className="rounded-md border-2 border-[#101a2c] bg-[#7be8a4] px-3 py-2 font-medium text-[#101a2c]"
                    >
                      <strong className="mr-1.5 font-bold">Confirmed:</strong>
                      Deliverable is an app built specifically for students.
                    </motion.li>
                    <motion.li
                      initial={{ opacity: 0, x: -12 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ duration: 0.35, delay: 0.55, ease: EASE_OUT }}
                      className="rounded-md border-2 border-[#101a2c] bg-[#ffe14d] px-3 py-2 font-medium text-[#101a2c]"
                    >
                      <strong className="mr-1.5 font-bold">Unclear:</strong>
                      “soon” is not a date and “flexible” gives no price range.
                    </motion.li>
                    <motion.li
                      initial={{ opacity: 0, x: -12 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ duration: 0.35, delay: 0.8, ease: EASE_OUT }}
                      className="rounded-md border-2 border-[#101a2c] bg-[#ff6b6b] px-3 py-2 font-medium text-[#101a2c]"
                    >
                      <strong className="mr-1.5 font-bold">Missing:</strong>
                      iOS vs Android platform, screen list and approval rules.
                    </motion.li>
                  </ul>
                </motion.div>
              )}
            </AnimatePresence>

            <div className="mt-4 flex items-center justify-between pt-1 text-xs text-[#526077]">
              <span>Click to run this example below</span>
              <button
                type="button"
                onClick={() => onTrySample(specimenIndex === 0 ? 0 : 2)}
                className="inline-flex cursor-pointer items-center gap-1 font-bold text-[#2447f5] hover:underline"
              >
                <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Analyze now</span>
              </button>
            </div>
          </figure>
        </motion.div>
      </div>
    </section>
  );
}
