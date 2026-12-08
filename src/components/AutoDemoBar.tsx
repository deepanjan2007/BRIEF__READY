import { AnimatePresence, motion } from 'motion/react';
import {
  Pause,
  Play,
  RotateCcw,
  SkipBack,
  SkipForward,
  X,
} from 'lucide-react';

export interface DemoStepMeta {
  id: string;
  title: string;
  description: string;
  actionHint: string;
}

export const AUTO_DEMO_STEPS: DemoStepMeta[] = [
  {
    id: 'type-request',
    title: 'Step 1: Paste a raw client message',
    description:
      'Start by pasting any messy email, WhatsApp chat, or rough notes—or upload a screenshot using Image OCR.',
    actionHint: 'Auto-typing a vague bakery website request…',
  },
  {
    id: 'run-audit',
    title: 'Step 2: Run the 10-point inspection',
    description:
      'BriefReady checks 10 project checkpoints and 5 vague-word traps, scoring readiness without guessing missing facts.',
    actionHint: 'Analyzing client words via Express API…',
  },
  {
    id: 'inspect-unclear',
    title: 'Step 3: Inspect exact quotes & vague words',
    description:
      'Every Unclear or Confirmed label links straight back to the client’s highlighted phrase so nothing is taken out of context.',
    actionHint: 'Highlighting vague phrases like “modern” and “ASAP”…',
  },
  {
    id: 'resolve-inline',
    title: 'Step 4: Resolve missing details live',
    description:
      'As soon as the client confirms a deadline or budget, fill the answer inline and watch the readiness score and brief update immediately.',
    actionHint: 'Adding confirmed deadline & budget live…',
  },
  {
    id: 'review-outputs',
    title: 'Step 5: Review brief, checklist & client email',
    description:
      'Switch between the editable Draft brief, Deliverables checklist, and Prioritized client questions ready to send back.',
    actionHint: 'Previewing all 3 ready-to-send document tabs…',
  },
  {
    id: 'export-finish',
    title: 'Step 6: Translate, save to cloud, or export',
    description:
      'Demo complete! You can translate any tab into 5 languages, export as .md, .txt or .json, or sign in with Google to save & share a read-only link.',
    actionHint: 'Interactive workspace is ready—edit or paste your own request.',
  },
];

interface AutoDemoBarProps {
  active: boolean;
  stepIndex: number;
  paused: boolean;
  onTogglePause: () => void;
  onPrev: () => void;
  onNext: () => void;
  onReplay: () => void;
  onStop: () => void;
}

export function AutoDemoBar({
  active,
  stepIndex,
  paused,
  onTogglePause,
  onPrev,
  onNext,
  onReplay,
  onStop,
}: AutoDemoBarProps) {
  const step = AUTO_DEMO_STEPS[stepIndex] ?? AUTO_DEMO_STEPS[0];
  const total = AUTO_DEMO_STEPS.length;
  const isFinished = stepIndex === total - 1;
  const progressPct = Math.round(((stepIndex + 1) / total) * 100);

  return (
    <AnimatePresence>
      {active && (
        <motion.aside
          key="auto-demo-bar"
          role="region"
          aria-label="Automated interactive demo walkthrough"
          initial={{ opacity: 0, y: 48, scale: 0.96 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: 40, scale: 0.96 }}
          transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
          className="fixed bottom-4 left-1/2 z-50 w-[min(94vw,680px)] -translate-x-1/2 rounded-xl border border-slate-700/80 bg-[#0f172a]/96 p-4 text-white shadow-[0_20px_50px_-12px_rgba(15,23,42,0.55)] backdrop-blur-md"
        >
          {/* Top Progress Bar */}
          <div className="mb-2.5 flex items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2 text-xs font-medium text-slate-300 tabular-nums">
              <span className="font-semibold text-[#60a5fa]">Guided demo</span>
              <span aria-hidden="true" className="text-slate-600">
                ·
              </span>
              <span className="font-semibold text-white">
                Step {stepIndex + 1} of {total}
              </span>
              <span aria-hidden="true" className="text-slate-600">
                ·
              </span>
              <span className="text-slate-300">{step.actionHint}</span>
            </div>

            <button
              type="button"
              onClick={onStop}
              aria-label="Close auto demo"
              className="inline-flex h-7 w-7 shrink-0 cursor-pointer items-center justify-center rounded-md border border-slate-700 text-slate-300 transition-colors hover:bg-slate-800 hover:text-white"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>

          {/* Segmented Progress Track */}
          <div
            className="mb-3 h-1 w-full overflow-hidden rounded-full bg-slate-800"
            aria-hidden="true"
          >
            <motion.div
              className="h-full rounded-full bg-[#3b82f6]"
              initial={false}
              animate={{ width: `${progressPct}%` }}
              transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
            />
          </div>

          <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
            <div className="min-w-0 flex-1">
              <h3 className="text-sm font-semibold leading-snug text-white sm:text-[0.95rem]">
                {step.title}
              </h3>
              <p className="mt-1 text-xs leading-relaxed text-slate-300 sm:text-sm">
                {step.description}
              </p>
            </div>

            {/* Playback Controls */}
            <div className="flex shrink-0 items-center gap-1.5">
              <button
                type="button"
                onClick={onPrev}
                disabled={stepIndex === 0}
                aria-label="Previous demo step"
                className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-lg border border-slate-700 bg-slate-800/80 text-slate-200 transition-colors hover:bg-slate-700 disabled:cursor-not-allowed disabled:opacity-40"
              >
                <SkipBack className="h-4 w-4" aria-hidden="true" />
              </button>

              {isFinished ? (
                <button
                  type="button"
                  onClick={onReplay}
                  className="inline-flex h-9 cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-lg bg-white px-3.5 text-xs font-semibold text-slate-950 transition-colors hover:bg-slate-100"
                >
                  <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Replay</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={onTogglePause}
                  className="inline-flex h-9 cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-lg bg-white px-3.5 text-xs font-semibold text-slate-950 transition-colors hover:bg-slate-100"
                >
                  {paused ? (
                    <>
                      <Play className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Resume</span>
                    </>
                  ) : (
                    <>
                      <Pause className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Pause</span>
                    </>
                  )}
                </button>
              )}

              <button
                type="button"
                onClick={onNext}
                disabled={isFinished}
                aria-label="Next demo step"
                className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-lg border border-slate-700 bg-slate-800/80 text-slate-200 transition-colors hover:bg-slate-700 disabled:cursor-not-allowed disabled:opacity-40"
              >
                <SkipForward className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          </div>
        </motion.aside>
      )}
    </AnimatePresence>
  );
}
