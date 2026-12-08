import { useState } from 'react';
import { motion } from 'motion/react';
import { ArrowRight, Check, HelpCircle, AlertCircle, Play } from 'lucide-react';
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
  onWatchAutoDemo: () => void;
  watchDemoLabel: string;
}

const STEPS = [
  {
    num: '01',
    title: 'Paste or scan the raw message',
    desc: 'Drop in an email, WhatsApp thread, or screenshot via OCR exactly as the client sent it.',
  },
  {
    num: '02',
    title: 'Audit against their exact words',
    desc: 'Every confirmed, unclear, and missing requirement links straight back to a verbatim quote.',
  },
  {
    num: '03',
    title: 'Resolve gaps and share the brief',
    desc: 'Fill missing details live, translate into 5 languages, export, or send a client review link.',
  },
];

const ENGINE_FACTS = [
  {
    value: 10,
    suffix: '',
    label: 'Core brief checkpoints',
    detail: 'From deliverable and deadline to revision sign-off rules',
  },
  {
    value: 5,
    suffix: '',
    label: 'Vague-word detectors',
    detail: 'Flags subjective design, speed, urgency, and scope traps',
  },
  {
    value: 3,
    suffix: '',
    label: 'Ready-to-send outputs',
    detail: 'Editable brief, deliverables checklist, and client email',
  },
  {
    value: 3,
    suffix: '',
    label: 'Server export formats',
    detail: 'Export .md, .txt, or .json via Express API and sync to cloud',
  },
];

export function WorkflowShowcase({
  onLoadSample,
  onWatchAutoDemo,
  watchDemoLabel,
}: WorkflowShowcaseProps) {
  const [selectedCheckpoint, setSelectedCheckpoint] = useState<string | null>(
    null
  );

  return (
    <div className="mx-auto max-w-[1180px] px-5 sm:px-8">
      {/* Overlapping 3-step cards that pop in sequentially on scroll */}
      <section
        id="how-it-works"
        aria-label="How BriefReady works"
        className="relative z-20 -mt-12 pb-16"
      >
        <StaggerGrid
          stagger={0.09}
          className="grid grid-cols-1 gap-4 md:grid-cols-3"
        >
          {STEPS.map((step) => (
            <StaggerItem key={step.num} yOffset={28}>
              <motion.div
                whileHover={{ y: -2 }}
                transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
                className="sticker-card-sm flex h-full items-start gap-4 rounded-xl bg-white p-6"
              >
                <span className="font-mono text-xs font-semibold text-[#1d4ed8] tabular-nums">
                  {step.num}
                </span>
                <div>
                  <h2 className="text-[1.02rem] font-semibold leading-snug tracking-tight text-slate-900">
                    {step.title}
                  </h2>
                  <p className="mt-1.5 text-sm leading-relaxed text-slate-600">
                    {step.desc}
                  </p>
                </div>
              </motion.div>
            </StaggerItem>
          ))}
        </StaggerGrid>

        {/* Direct Auto-Demo Launch Strip under How It Works */}
        <Reveal direction="up" delay={0.12} className="mt-5">
          <div className="sticker-card-sm flex flex-col items-start justify-between gap-4 rounded-xl bg-white px-6 py-4 sm:flex-row sm:items-center">
            <div>
              <p className="text-sm font-semibold text-slate-900 sm:text-[0.95rem]">
                See the full workflow run automatically
              </p>
              <p className="mt-0.5 text-xs text-slate-600 sm:text-sm">
                Launch a live 6-step walkthrough that types a real client
                request, highlights vague phrasing, resolves missing gaps, and
                assembles the brief.
              </p>
            </div>
            <button
              type="button"
              onClick={onWatchAutoDemo}
              className="inline-flex shrink-0 cursor-pointer items-center gap-2 whitespace-nowrap rounded-lg bg-[#0f172a] px-4 py-2.5 text-sm font-semibold text-white shadow-xs transition-colors hover:bg-[#1e293b]"
            >
              <Play
                className="h-3.5 w-3.5 fill-current text-[#60a5fa]"
                aria-hidden="true"
              />
              <span>{watchDemoLabel}</span>
            </button>
          </div>
        </Reveal>
      </section>

      {/* Scroll-triggered Before & After Visual Transformation */}
      <section id="before-after" className="py-12 lg:py-16">
        <Reveal direction="up" className="mb-8 max-w-2xl">
          <p className="text-sm font-semibold text-[#1d4ed8]">
            01. Side-by-side transformation
          </p>
          <h2 className="mt-2 text-balance text-[clamp(1.75rem,3.2vw,2.5rem)] font-bold leading-[1.12] tracking-[-0.03em] text-slate-950">
            Turn an unstructured chat message into a{' '}
            <span className="heading-mark">verifiable brief</span>
          </h2>
          <p className="mt-3 text-base leading-relaxed text-slate-600">
            Instead of guessing missing deadlines or hidden assumptions,
            BriefReady isolates what is actually confirmed and turns every gap
            into a polite, prioritized question.
          </p>
        </Reveal>

        <div className="grid grid-cols-1 items-stretch gap-6 lg:grid-cols-[1fr_auto_1fr]">
          {/* Before panel */}
          <Reveal direction="right" distance={36} className="flex">
            <div className="sticker-card ruled-paper flex w-full flex-col justify-between rounded-xl p-6 sm:p-7">
              <div>
                <div className="mb-4 flex items-center justify-between border-b border-slate-200 pb-3 text-xs font-medium text-slate-500">
                  <span>Before · Raw client message</span>
                  <span className="font-semibold text-rose-700">
                    High scope risk
                  </span>
                </div>

                <p className="font-[var(--font-serif)] text-[1.2rem] leading-[34px] text-slate-900">
                  “Hey! Can you build a{' '}
                  <HighlightSweep color="#fef3c7" delay={0.2}>
                    sleek
                  </HighlightSweep>{' '}
                  website for our bakery{' '}
                  <HighlightSweep color="#fef3c7" delay={0.45}>
                    ASAP
                  </HighlightSweep>
                  ? Keep it{' '}
                  <HighlightSweep color="#fef3c7" delay={0.7}>
                    simple
                  </HighlightSweep>{' '}
                  with{' '}
                  <HighlightSweep color="#d1fae5" delay={0.95}>
                    online ordering
                  </HighlightSweep>
                  . We’ll{' '}
                  <HighlightSweep color="#fef3c7" delay={1.2}>
                    send the photos later
                  </HighlightSweep>
                  .”
                </p>
              </div>

              <div className="mt-6 border-t border-slate-200 pt-4 text-sm text-slate-600">
                Reads straightforward at first glance—yet hides 6 missing
                project decisions and 4 subjective words.
              </div>
            </div>
          </Reveal>

          {/* Animated center connector */}
          <Reveal
            direction="scale"
            delay={0.2}
            className="flex items-center justify-center py-1"
          >
            <div
              className="grid h-10 w-10 place-items-center rounded-full border border-slate-200 bg-white text-slate-700 shadow-xs"
              aria-hidden="true"
            >
              <ArrowRight className="h-4 w-4 rotate-90 lg:rotate-0" />
            </div>
          </Reveal>

          {/* After panel */}
          <Reveal direction="left" distance={36} delay={0.08} className="flex">
            <div className="sticker-card flex w-full flex-col justify-between rounded-xl bg-white p-6 sm:p-7">
              <div>
                <div className="mb-4 flex items-center justify-between border-b border-slate-200 pb-3 text-xs font-medium text-slate-500">
                  <span>After · BriefReady output</span>
                  <span className="font-semibold text-emerald-700">
                    Structured &amp; traceable
                  </span>
                </div>

                <ul className="space-y-2.5 text-sm">
                  <li className="flex items-start gap-2.5 rounded-lg border border-emerald-200 bg-emerald-50/80 p-3">
                    <Check
                      className="mt-0.5 h-4 w-4 shrink-0 text-emerald-700"
                      aria-hidden="true"
                    />
                    <div>
                      <span className="font-semibold text-slate-900">
                        Confirmed scope:
                      </span>{' '}
                      <span className="text-slate-700">
                        Website with online ordering feature
                      </span>
                    </div>
                  </li>
                  <li className="flex items-start gap-2.5 rounded-lg border border-amber-200 bg-amber-50/80 p-3">
                    <HelpCircle
                      className="mt-0.5 h-4 w-4 shrink-0 text-amber-700"
                      aria-hidden="true"
                    />
                    <div>
                      <span className="font-semibold text-slate-900">
                        Clarify before quoting:
                      </span>{' '}
                      <span className="text-slate-700">
                        Exact date for “ASAP” + photo delivery date
                      </span>
                    </div>
                  </li>
                  <li className="flex items-start gap-2.5 rounded-lg border border-rose-200 bg-rose-50/80 p-3">
                    <AlertCircle
                      className="mt-0.5 h-4 w-4 shrink-0 text-rose-700"
                      aria-hidden="true"
                    />
                    <div>
                      <span className="font-semibold text-slate-900">
                        Missing blockers:
                      </span>{' '}
                      <span className="text-slate-700">
                        Page count, budget range, hosting &amp; revision limit
                      </span>
                    </div>
                  </li>
                </ul>
              </div>

              <div className="mt-6 flex items-center justify-between border-t border-slate-200 pt-4">
                <span className="text-xs font-medium text-slate-500">
                  Drafted deterministically with exact quotes
                </span>
                <button
                  type="button"
                  onClick={() => onLoadSample(0)}
                  className="cursor-pointer text-sm font-semibold text-[#1d4ed8] hover:underline"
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
            <p className="text-sm font-semibold text-[#1d4ed8]">
              02. Ten-point inspection engine
            </p>
            <h2 className="mt-2 text-balance text-[clamp(1.75rem,3.2vw,2.5rem)] font-bold leading-[1.12] tracking-[-0.03em] text-slate-950">
              Every checkpoint a{' '}
              <span className="heading-mark">dispute-free brief</span> needs
            </h2>
          </Reveal>
          <Reveal direction="up" delay={0.1}>
            <p className="max-w-sm text-sm leading-relaxed text-slate-600">
              Select any checkpoint below to inspect the exact client phrasing
              BriefReady verifies automatically.
            </p>
          </Reveal>
        </div>

        <StaggerGrid
          stagger={0.05}
          className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4"
        >
          {CHECKPOINTS_META.map((item, idx) => {
            const isWide = idx === 0 || idx === 4;
            const isSelected = selectedCheckpoint === item.id;

            return (
              <StaggerItem
                key={item.id}
                yOffset={22}
                className={isWide ? 'sm:col-span-2' : ''}
              >
                <motion.button
                  type="button"
                  onClick={() =>
                    setSelectedCheckpoint(isSelected ? null : item.id)
                  }
                  whileHover={{ y: -2 }}
                  transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
                  className={`flex h-full w-full cursor-pointer flex-col justify-between rounded-xl border p-5 text-left transition-all ${
                    isSelected
                      ? 'border-[#2563eb] bg-[#f8faff] shadow-[0_8px_24px_-12px_rgba(37,99,235,0.22)]'
                      : 'border-slate-200 bg-white shadow-xs hover:border-slate-300'
                  }`}
                >
                  <div>
                    <div className="flex items-center justify-between gap-2 text-xs text-slate-500">
                      <span className="font-mono font-semibold text-[#1d4ed8] tabular-nums">
                        {String(idx + 1).padStart(2, '0')}
                      </span>
                      <span>{item.priority} priority</span>
                    </div>

                    <h3 className="mt-2.5 text-[1.05rem] font-semibold tracking-tight text-slate-900">
                      {item.label}
                    </h3>

                    <p className="mt-2 text-sm leading-relaxed text-slate-600">
                      {item.summary}
                    </p>
                  </div>

                  <div className="mt-4 border-t border-slate-100 pt-3">
                    <p className="font-[var(--font-serif)] text-sm italic text-slate-700">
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
      <section aria-label="BriefReady engine summary" className="py-6 pb-14">
        <StaggerGrid
          stagger={0.08}
          className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4"
        >
          {ENGINE_FACTS.map((fact) => (
            <StaggerItem key={fact.label} yOffset={20}>
              <div className="sticker-card-sm h-full rounded-xl bg-white p-5">
                <div className="text-[2rem] font-bold leading-none tracking-tight text-slate-950">
                  <CountUpNumber value={fact.value} suffix={fact.suffix} />
                </div>
                <div className="mt-2 text-sm font-semibold text-slate-900">
                  {fact.label}
                </div>
                <p className="mt-1 text-xs leading-relaxed text-slate-600">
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
