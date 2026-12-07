import { useState } from 'react';
import { motion } from 'motion/react';
import { ArrowRight, Check, HelpCircle, AlertCircle } from 'lucide-react';
import { CHECKPOINTS_META } from '../lib/analyzer';
import {
  CountUpNumber,
  HighlightSweep,
  Reveal,
  StaggerGrid,
  StaggerItem,
} from './ScrollPrimitives';

interface WorkflowShowcaseProps {
  onLoadSample: (sampleIndex: number) => void;
}

const STEPS = [
  {
    num: '1',
    title: 'Paste the raw message',
    desc: 'Drop in the email, chat thread or brief exactly as the client wrote it.',
    bg: '#ffe14d',
  },
  {
    num: '2',
    title: 'Audit against their exact words',
    desc: 'Every confirmed, unclear and missing detail links straight back to a quote.',
    bg: '#7be8a4',
  },
  {
    num: '3',
    title: 'Edit, resolve and send back',
    desc: 'Fill missing answers live or copy the prioritized client questions in one click.',
    bg: '#ffb3d6',
  },
];

const ENGINE_FACTS = [
  {
    value: 10,
    suffix: '',
    label: 'Core brief checkpoints',
    detail: 'From deliverable and deadline to revision sign-off rules',
    accent: '#ffe14d',
  },
  {
    value: 5,
    suffix: '',
    label: 'Vague-word detectors',
    detail: 'Flags subjective design, speed, urgency and scope traps',
    accent: '#7be8a4',
  },
  {
    value: 3,
    suffix: '',
    label: 'Ready-to-send outputs',
    detail: 'Editable brief, deliverables checklist and client email',
    accent: '#4cc9f0',
  },
  {
    value: 3,
    suffix: '',
    label: 'Server export formats',
    detail: 'Export .md, .txt or .json via Express API and sync briefs in the cloud',
    accent: '#ffb3d6',
  },
];

export function WorkflowShowcase({ onLoadSample }: WorkflowShowcaseProps) {
  const [selectedCheckpoint, setSelectedCheckpoint] = useState<string | null>(
    null
  );

  return (
    <div className="mx-auto max-w-[1180px] px-5 sm:px-8">
      {/* Overlapping 3-step cards that pop in sequentially on scroll */}
      <section id="how-it-works" aria-label="How BriefReady works" className="relative z-20 -mt-11 pb-16">
        <StaggerGrid
          stagger={0.11}
          className="grid grid-cols-1 gap-5 md:grid-cols-3"
        >
          {STEPS.map((step) => (
            <StaggerItem key={step.num} yOffset={34}>
              <motion.div
                whileHover={{ y: -4 }}
                transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
                className="flex h-full items-start gap-3.5 rounded-[14px] border-2 border-[#101a2c] p-5 text-[#101a2c] shadow-[5px_5px_0_#101a2c]"
                style={{ backgroundColor: step.bg }}
              >
                <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-[#101a2c] text-sm font-bold text-white tabular-nums">
                  {step.num}
                </span>
                <div>
                  <h2 className="text-[1.05rem] font-bold leading-snug tracking-tight">
                    {step.title}
                  </h2>
                  <p className="mt-1 text-sm leading-relaxed text-[#101a2c]/85">
                    {step.desc}
                  </p>
                </div>
              </motion.div>
            </StaggerItem>
          ))}
        </StaggerGrid>
      </section>

      {/* Scroll-triggered Before & After Visual Transformation */}
      <section id="before-after" className="py-12 lg:py-16">
        <Reveal direction="up" className="mb-8 max-w-2xl">
          <p className="text-sm font-semibold text-[#2447f5]">
            01. Side-by-side transformation
          </p>
          <h2 className="mt-2 text-balance text-[clamp(1.75rem,3.4vw,2.65rem)] font-bold leading-[1.1] tracking-[-0.03em] text-[#101a2c]">
            Watch a messy chat message become a{' '}
            <span
              className="heading-mark"
              style={{ ['--mark-color' as string]: '#ffe14d' }}
            >
              verifiable brief
            </span>
          </h2>
          <p className="mt-3 text-base leading-relaxed text-[#526077]">
            Instead of guessing missing deadlines or hidden assumptions,
            BriefReady isolates what is actually confirmed and turns every gap
            into a polite, prioritized question.
          </p>
        </Reveal>

        <div className="grid grid-cols-1 items-stretch gap-6 lg:grid-cols-[1fr_auto_1fr]">
          {/* Before panel slides in from left */}
          <Reveal direction="right" distance={42} className="flex">
            <div
              className="sticker-card ruled-paper flex w-full flex-col justify-between rounded-[16px] p-6 sm:p-7"
              style={{ ['--shadow-accent' as string]: '#ff6b6b' }}
            >
              <div>
                <div className="mb-4 flex items-center justify-between border-b border-[#d4dce8] pb-3 text-xs font-semibold text-[#526077]">
                  <span>Before · Raw client message</span>
                  <span className="text-[#991b1b]">High scope risk</span>
                </div>

                <p className="font-[var(--font-serif)] text-[1.22rem] leading-[34px] text-[#101a2c]">
                  “Hey! Can you build a{' '}
                  <HighlightSweep color="#ffe14d" delay={0.2}>
                    sleek
                  </HighlightSweep>{' '}
                  website for our bakery{' '}
                  <HighlightSweep color="#ffe14d" delay={0.45}>
                    ASAP
                  </HighlightSweep>
                  ? Keep it{' '}
                  <HighlightSweep color="#ffe14d" delay={0.7}>
                    simple
                  </HighlightSweep>{' '}
                  with{' '}
                  <HighlightSweep color="#7be8a4" delay={0.95}>
                    online ordering
                  </HighlightSweep>
                  . We’ll{' '}
                  <HighlightSweep color="#ffe14d" delay={1.2}>
                    send the photos later
                  </HighlightSweep>
                  .”
                </p>
              </div>

              <div className="mt-6 border-t border-[#d4dce8] pt-4 text-sm text-[#526077]">
                Reads simple at first glance—yet hides 6 missing project
                decisions and 4 subjective words.
              </div>
            </div>
          </Reveal>

          {/* Animated center connector */}
          <Reveal
            direction="scale"
            delay={0.22}
            className="flex items-center justify-center py-1"
          >
            <motion.div
              whileHover={{ scale: 1.08, rotate: 6 }}
              className="grid h-12 w-12 place-items-center rounded-full border-2 border-[#101a2c] bg-[#ffe14d] text-[#101a2c] shadow-[3px_3px_0_#101a2c] lg:rotate-0"
              aria-hidden="true"
            >
              <ArrowRight className="h-5 w-5 rotate-90 lg:rotate-0" />
            </motion.div>
          </Reveal>

          {/* After panel slides in from right */}
          <Reveal direction="left" distance={42} delay={0.1} className="flex">
            <div
              className="sticker-card flex w-full flex-col justify-between rounded-[16px] bg-white p-6 sm:p-7"
              style={{ ['--shadow-accent' as string]: '#7be8a4' }}
            >
              <div>
                <div className="mb-4 flex items-center justify-between border-b border-[#d4dce8] pb-3 text-xs font-semibold text-[#526077]">
                  <span>After · BriefReady output</span>
                  <span className="text-[#14532d]">Structured &amp; traceable</span>
                </div>

                <ul className="space-y-3 text-sm">
                  <li className="flex items-start gap-2.5 rounded-lg border border-[#101a2c] bg-[#e9fbee] p-3">
                    <Check
                      className="mt-0.5 h-4 w-4 shrink-0 text-[#14532d]"
                      aria-hidden="true"
                    />
                    <div>
                      <span className="font-bold text-[#101a2c]">
                        Confirmed scope:
                      </span>{' '}
                      <span className="text-[#101a2c]/85">
                        Website with online ordering feature
                      </span>
                    </div>
                  </li>
                  <li className="flex items-start gap-2.5 rounded-lg border border-[#101a2c] bg-[#fff7cf] p-3">
                    <HelpCircle
                      className="mt-0.5 h-4 w-4 shrink-0 text-[#713f12]"
                      aria-hidden="true"
                    />
                    <div>
                      <span className="font-bold text-[#101a2c]">
                        Clarify before quoting:
                      </span>{' '}
                      <span className="text-[#101a2c]/85">
                        Exact date for “ASAP” + photo delivery date
                      </span>
                    </div>
                  </li>
                  <li className="flex items-start gap-2.5 rounded-lg border border-[#101a2c] bg-[#ffe6e6] p-3">
                    <AlertCircle
                      className="mt-0.5 h-4 w-4 shrink-0 text-[#991b1b]"
                      aria-hidden="true"
                    />
                    <div>
                      <span className="font-bold text-[#101a2c]">
                        Missing blockers:
                      </span>{' '}
                      <span className="text-[#101a2c]/85">
                        Page count, budget range, hosting &amp; revision limit
                      </span>
                    </div>
                  </li>
                </ul>
              </div>

              <div className="mt-6 flex items-center justify-between border-t border-[#d4dce8] pt-4">
                <span className="text-xs font-medium text-[#526077]">
                  Drafted in under 10 milliseconds
                </span>
                <button
                  type="button"
                  onClick={() => onLoadSample(0)}
                  className="cursor-pointer text-sm font-bold text-[#2447f5] hover:underline"
                >
                  Run this example →
                </button>
              </div>
            </div>
          </Reveal>
        </div>
      </section>

      {/* Scroll-triggered 10-Point Audit Matrix (Asymmetric Bento Grid) */}
      <section id="what-it-checks" className="py-12 lg:py-16">
        <div className="mb-8 flex flex-col justify-between gap-4 md:flex-row md:items-end">
          <Reveal direction="up" className="max-w-2xl">
            <p className="text-sm font-semibold text-[#2447f5]">
              02. Ten-point inspection engine
            </p>
            <h2 className="mt-2 text-balance text-[clamp(1.75rem,3.4vw,2.65rem)] font-bold leading-[1.1] tracking-[-0.03em] text-[#101a2c]">
              Every checkpoint a{' '}
              <span
                className="heading-mark"
                style={{ ['--mark-color' as string]: '#7be8a4' }}
              >
                dispute-free brief
              </span>{' '}
              needs
            </h2>
          </Reveal>
          <Reveal direction="up" delay={0.1}>
            <p className="max-w-sm text-sm leading-relaxed text-[#526077]">
              Click any checkpoint below to inspect the exact client phrasing
              BriefReady verifies automatically.
            </p>
          </Reveal>
        </div>

        <StaggerGrid
          stagger={0.055}
          className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4"
        >
          {CHECKPOINTS_META.map((item, idx) => {
            const isWide = idx === 0 || idx === 4;
            const isSelected = selectedCheckpoint === item.id;
            const accentCycle = ['#ffe14d', '#7be8a4', '#4cc9f0', '#ffb3d6', '#a78bfa'];
            const accent = accentCycle[idx % accentCycle.length];

            return (
              <StaggerItem
                key={item.id}
                yOffset={26}
                className={isWide ? 'sm:col-span-2' : ''}
              >
                <motion.button
                  type="button"
                  onClick={() =>
                    setSelectedCheckpoint(isSelected ? null : item.id)
                  }
                  whileHover={{ y: -3 }}
                  transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
                  className={`flex h-full w-full cursor-pointer flex-col justify-between rounded-[14px] border-2 border-[#101a2c] p-5 text-left transition-shadow ${
                    isSelected
                      ? 'bg-[#fffdf2] shadow-[5px_5px_0_#2447f5]'
                      : 'bg-white shadow-[4px_4px_0_#101a2c]'
                  }`}
                >
                  <div>
                    <div className="flex items-center justify-between gap-2 text-xs text-[#526077]">
                      <span className="font-mono font-semibold tabular-nums">
                        {String(idx + 1).padStart(2, '0')}
                      </span>
                      <span>{item.priority} priority</span>
                    </div>

                    <h3 className="mt-2.5 text-lg font-bold tracking-tight text-[#101a2c]">
                      <span
                        className="heading-mark"
                        style={{ ['--mark-color' as string]: accent }}
                      >
                        {item.label}
                      </span>
                    </h3>

                    <p className="mt-2.5 text-sm leading-relaxed text-[#526077]">
                      {item.summary}
                    </p>
                  </div>

                  <div className="mt-4 border-t border-[#e2e8f0] pt-3">
                    <p className="font-[var(--font-serif)] text-sm italic text-[#101a2c]">
                      {isSelected ? 'Matches phrasing like: ' : 'e.g. '}“
                      {item.example}”
                    </p>
                  </div>
                </motion.button>
              </StaggerItem>
            );
          })}
        </StaggerGrid>
      </section>

      {/* Scroll-Triggered Tabular Proof Strip directly above the Analyzer */}
      <section aria-label="BriefReady engine summary" className="py-8 pb-14">
        <StaggerGrid
          stagger={0.09}
          className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4"
        >
          {ENGINE_FACTS.map((fact) => (
            <StaggerItem key={fact.label} yOffset={24}>
              <div
                className="sticker-card-sm h-full rounded-[14px] bg-white p-5"
                style={{ ['--shadow-accent' as string]: fact.accent }}
              >
                <div className="text-[2.2rem] font-extrabold leading-none tracking-tight text-[#101a2c]">
                  <CountUpNumber value={fact.value} suffix={fact.suffix} />
                </div>
                <div className="mt-2 text-sm font-bold text-[#101a2c]">
                  {fact.label}
                </div>
                <p className="mt-1 text-xs leading-relaxed text-[#526077]">
                  {fact.detail}
                </p>
              </div>
            </StaggerItem>
          ))}
        </StaggerGrid>
      </section>
    </div>
  );
}
