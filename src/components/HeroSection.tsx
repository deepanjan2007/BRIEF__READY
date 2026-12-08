import { useRef, useState } from 'react';
import {
  AnimatePresence,
  motion,
  useScroll,
  useTransform,
} from 'motion/react';
import { ArrowDownRight, ArrowUpRight, Globe, Play } from 'lucide-react';
import { LANGUAGES, type LangCode, type UiStrings } from '../lib/i18n';
import { HighlightSweep } from './ScrollPrimitives';

interface HeroSectionProps {
  onTrySample: (sampleIndex?: number) => void;
  onWatchAutoDemo: () => void;
  lang: LangCode;
  onLangChange: (code: LangCode) => void;
  t: UiStrings;
}

const EASE_OUT: [number, number, number, number] = [0.16, 1, 0.3, 1];

export function HeroSection({
  onTrySample,
  onWatchAutoDemo,
  lang,
  onLangChange,
  t,
}: HeroSectionProps) {
  const heroRef = useRef<HTMLElement>(null);
  const [specimenIndex, setSpecimenIndex] = useState<0 | 1>(0);

  const { scrollYProgress } = useScroll({
    target: heroRef,
    offset: ['start start', 'end start'],
  });

  // Smooth scroll-linked parallax transforms (compositor-only)
  const sheetY = useTransform(scrollYProgress, [0, 1], [0, -34]);
  const textY = useTransform(scrollYProgress, [0, 1], [0, 18]);

  return (
    <section
      ref={heroRef}
      id="top"
      className="hero-grid relative overflow-hidden border-b border-slate-800 bg-[#0b1220] text-white"
    >
      {/* Subtle architectural radial light falloff */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_70%_55%_at_18%_0%,rgba(37,99,235,0.2),transparent_68%)]"
      />

      <div className="relative mx-auto grid max-w-[1180px] grid-cols-1 items-center gap-12 px-5 pb-24 pt-14 sm:px-8 lg:grid-cols-[1.06fr_0.94fr] lg:gap-14 lg:pb-28 lg:pt-20">
        {/* Left: Editorial headline + crisp primary & demo actions */}
        <motion.div style={{ y: textY }} className="relative z-10">
          <motion.p
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.48, ease: EASE_OUT }}
            className="mb-4 text-sm font-medium text-slate-400"
          >
            {t.heroKicker}
          </motion.p>

          <motion.h1
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.08, ease: EASE_OUT }}
            className="text-balance text-[clamp(2.25rem,4.6vw,3.75rem)] font-bold leading-[1.08] tracking-[-0.03em] text-white"
          >
            {t.heroTitle}
          </motion.h1>

          <motion.p
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.58, delay: 0.14, ease: EASE_OUT }}
            className="mt-6 max-w-[35rem] text-[1.06rem] leading-[1.68] text-slate-300"
          >
            {t.heroLead}
          </motion.p>

          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.54, delay: 0.22, ease: EASE_OUT }}
            className="mt-8 flex flex-wrap items-center gap-3.5"
          >
            <button
              type="button"
              onClick={() => onTrySample(0)}
              className="inline-flex cursor-pointer items-center gap-2 whitespace-nowrap rounded-lg bg-white px-5 py-3 text-sm font-semibold text-slate-950 shadow-sm transition-all hover:-translate-y-0.5 hover:bg-slate-100"
            >
              <span>{t.heroCta}</span>
              <ArrowDownRight className="h-4 w-4" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={onWatchAutoDemo}
              className="inline-flex cursor-pointer items-center gap-2 whitespace-nowrap rounded-lg border border-slate-700 bg-slate-900/70 px-5 py-3 text-sm font-semibold text-white transition-all hover:-translate-y-0.5 hover:border-slate-500 hover:bg-slate-800/80"
            >
              <Play
                className="h-3.5 w-3.5 fill-current text-[#60a5fa]"
                aria-hidden="true"
              />
              <span>{t.watchAutoDemo}</span>
            </button>
          </motion.div>

          <motion.p
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.26, ease: EASE_OUT }}
            className="mt-4 text-xs font-medium text-slate-400 sm:text-sm"
          >
            {t.heroSubNote}
          </motion.p>

          {/* Compact Multi-Language Switcher Strip */}
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.3, ease: EASE_OUT }}
            className="mt-6 flex flex-wrap items-center gap-1.5"
            role="group"
            aria-label={t.languageLabel}
          >
            <span className="mr-1 inline-flex items-center gap-1.5 text-xs font-medium text-slate-400">
              <Globe className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{t.languageLabel}:</span>
            </span>
            {LANGUAGES.map((opt) => {
              const active = opt.code === lang;
              return (
                <button
                  key={opt.code}
                  type="button"
                  onClick={() => onLangChange(opt.code)}
                  className={`cursor-pointer whitespace-nowrap rounded-md px-2.5 py-1 text-xs font-medium transition-colors ${
                    active
                      ? 'bg-[#2563eb] text-white'
                      : 'text-slate-300 hover:bg-slate-800 hover:text-white'
                  }`}
                >
                  {opt.nativeLabel}
                </button>
              );
            })}
          </motion.div>
        </motion.div>

        {/* Right: Clean editorial brief specimen with measured semantic highlights */}
        <motion.div
          initial={{ opacity: 0, y: 28, scale: 0.98 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ duration: 0.68, delay: 0.14, ease: EASE_OUT }}
          style={{ y: sheetY }}
          className="relative z-10"
        >
          <figure
            aria-label="Example of a marked-up client request"
            className="ruled-paper relative rounded-xl border border-slate-200/90 p-6 text-slate-900 shadow-[0_24px_60px_-20px_rgba(0,0,0,0.55)] sm:p-8"
          >
            {/* Interactive mini specimen switcher */}
            <div className="mb-4 flex items-center justify-between gap-3 border-b border-slate-200 pb-3.5">
              <span className="text-xs font-semibold text-slate-500">
                Live markup preview
              </span>
              <div
                role="tablist"
                aria-label="Switch hero preview example"
                className="flex items-center gap-1 rounded-lg bg-slate-100 p-1 text-xs font-medium"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={specimenIndex === 0}
                  onClick={() => setSpecimenIndex(0)}
                  className={`cursor-pointer whitespace-nowrap rounded-md px-2.5 py-1 transition-colors ${
                    specimenIndex === 0
                      ? 'bg-white font-semibold text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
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
                      ? 'bg-white font-semibold text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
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
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -6 }}
                  transition={{ duration: 0.22 }}
                >
                  <p className="font-[var(--font-serif)] text-[1.22rem] leading-[34px] text-slate-900">
                    Hi! We need a{' '}
                    <HighlightSweep
                      color="#fef3c7"
                      delay={0.4}
                      inViewOnly={false}
                    >
                      modern
                    </HighlightSweep>{' '}
                    website for our bakery{' '}
                    <HighlightSweep
                      color="#fef3c7"
                      delay={0.75}
                      inViewOnly={false}
                    >
                      ASAP
                    </HighlightSweep>
                    . It should be{' '}
                    <HighlightSweep
                      color="#fef3c7"
                      delay={1.1}
                      inViewOnly={false}
                    >
                      clean and simple
                    </HighlightSweep>
                    , with an{' '}
                    <HighlightSweep
                      color="#d1fae5"
                      delay={1.45}
                      inViewOnly={false}
                    >
                      online ordering
                    </HighlightSweep>{' '}
                    option.
                  </p>

                  <ul className="mt-5 grid gap-2.5 text-[0.875rem]">
                    <motion.li
                      initial={{ opacity: 0, x: -10 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ duration: 0.36, delay: 0.85, ease: EASE_OUT }}
                      className="rounded-lg border border-amber-200 bg-amber-50/90 px-3.5 py-2.5 text-slate-800"
                    >
                      <strong className="mr-1.5 font-semibold text-amber-900">
                        Unclear:
                      </strong>
                      “modern” could mean many looks. Which sites do you like?
                    </motion.li>
                    <motion.li
                      initial={{ opacity: 0, x: -10 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ duration: 0.36, delay: 1.25, ease: EASE_OUT }}
                      className="rounded-lg border border-rose-200 bg-rose-50/90 px-3.5 py-2.5 text-slate-800"
                    >
                      <strong className="mr-1.5 font-semibold text-rose-900">
                        Missing:
                      </strong>
                      Deadline date, page count and who supplies content.
                    </motion.li>
                    <motion.li
                      initial={{ opacity: 0, x: -10 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ duration: 0.36, delay: 1.6, ease: EASE_OUT }}
                      className="rounded-lg border border-emerald-200 bg-emerald-50/90 px-3.5 py-2.5 text-slate-800"
                    >
                      <strong className="mr-1.5 font-semibold text-emerald-900">
                        Confirmed:
                      </strong>
                      Online ordering feature is explicitly requested.
                    </motion.li>
                  </ul>
                </motion.div>
              ) : (
                <motion.div
                  key="student-app"
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -6 }}
                  transition={{ duration: 0.22 }}
                >
                  <p className="font-[var(--font-serif)] text-[1.22rem] leading-[34px] text-slate-900">
                    Looking for someone to make an{' '}
                    <HighlightSweep
                      color="#d1fae5"
                      delay={0.15}
                      inViewOnly={false}
                    >
                      app for our students
                    </HighlightSweep>{' '}
                    to track homework. It needs to be{' '}
                    <HighlightSweep
                      color="#fef3c7"
                      delay={0.45}
                      inViewOnly={false}
                    >
                      user-friendly and fast
                    </HighlightSweep>
                    . Launch{' '}
                    <HighlightSweep
                      color="#fef3c7"
                      delay={0.75}
                      inViewOnly={false}
                    >
                      soon
                    </HighlightSweep>
                    , budget is{' '}
                    <HighlightSweep
                      color="#fef3c7"
                      delay={1.05}
                      inViewOnly={false}
                    >
                      flexible
                    </HighlightSweep>
                    .
                  </p>

                  <ul className="mt-5 grid gap-2.5 text-[0.875rem]">
                    <motion.li
                      initial={{ opacity: 0, x: -10 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ duration: 0.35, delay: 0.3, ease: EASE_OUT }}
                      className="rounded-lg border border-emerald-200 bg-emerald-50/90 px-3.5 py-2.5 text-slate-800"
                    >
                      <strong className="mr-1.5 font-semibold text-emerald-900">
                        Confirmed:
                      </strong>
                      Deliverable is an app built specifically for students.
                    </motion.li>
                    <motion.li
                      initial={{ opacity: 0, x: -10 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ duration: 0.35, delay: 0.55, ease: EASE_OUT }}
                      className="rounded-lg border border-amber-200 bg-amber-50/90 px-3.5 py-2.5 text-slate-800"
                    >
                      <strong className="mr-1.5 font-semibold text-amber-900">
                        Unclear:
                      </strong>
                      “soon” is not a date and “flexible” gives no price range.
                    </motion.li>
                    <motion.li
                      initial={{ opacity: 0, x: -10 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ duration: 0.35, delay: 0.8, ease: EASE_OUT }}
                      className="rounded-lg border border-rose-200 bg-rose-50/90 px-3.5 py-2.5 text-slate-800"
                    >
                      <strong className="mr-1.5 font-semibold text-rose-900">
                        Missing:
                      </strong>
                      iOS vs Android platform, screen list and approval rules.
                    </motion.li>
                  </ul>
                </motion.div>
              )}
            </AnimatePresence>

            <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3.5 text-xs text-slate-500">
              <span>Inspect this exact request in the studio</span>
              <button
                type="button"
                onClick={() => onTrySample(specimenIndex === 0 ? 0 : 2)}
                className="inline-flex cursor-pointer items-center gap-1 font-semibold text-[#1d4ed8] hover:underline"
              >
                <span>Analyze now</span>
                <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </div>
          </figure>
        </motion.div>
      </div>
    </section>
  );
}
