import React, { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  Check,
  CloudUpload,
  Copy,
  Download,
  FileCode2,
  Lock,
  PencilLine,
  RotateCcw,
  Trash2,
  X,
} from 'lucide-react';
import type { User } from 'firebase/auth';
import {
  analyzeBrief,
  buildDocuments,
  buildHighlightSegments,
  computeReadiness,
  getEffectiveStatus,
  SAMPLES,
  type AuditFinding,
  type FindingStatus,
  type GeneratedDocs,
} from '../lib/analyzer';
import {
  analyzeViaBackend,
  createBriefInCloud,
  exportViaBackend,
  updateBriefContentInCloud,
  type SavedBriefRecord,
} from '../lib/briefService';
import { Reveal } from './ScrollPrimitives';

type FilterKey = 'all' | FindingStatus;
type TabKey = keyof GeneratedDocs;

interface BriefAnalyzerProps {
  user: User | null;
  onSignIn: () => Promise<void>;
  externalSampleSignal: { index: number; nonce: number } | null;
  loadedBrief: SavedBriefRecord | null;
  onActiveBriefChange: (briefId: string | null) => void;
  onNotify: (msg: string) => void;
}

const EASE_OUT: [number, number, number, number] = [0.16, 1, 0.3, 1];
const STATUS_ORDER: Record<FindingStatus, number> = {
  confirmed: 0,
  unclear: 1,
  missing: 2,
};
const STATUS_LABELS: Record<FindingStatus, string> = {
  confirmed: 'Confirmed',
  unclear: 'Unclear',
  missing: 'Missing',
};
const PRIORITY_LABELS: Record<1 | 2 | 3, string> = {
  1: 'High priority',
  2: 'Medium priority',
  3: 'Low priority',
};

function deriveTitleFromFindings(findings: AuditFinding[], text: string): string {
  const deliverable = findings.find((f) => f.id === 'type' && f.st === 'confirmed');
  if (deliverable?.v) {
    const clean = deliverable.v.charAt(0).toUpperCase() + deliverable.v.slice(1);
    return `${clean} project brief`.slice(0, 120);
  }
  const firstWords = text.trim().split(/\s+/).slice(0, 6).join(' ');
  return firstWords ? `${firstWords}…`.slice(0, 120) : 'Client project brief';
}

function spawnConfetti() {
  if (
    typeof window === 'undefined' ||
    window.matchMedia('(prefers-reduced-motion: reduce)').matches
  ) {
    return;
  }
  const cols = [
    '#ffe14d',
    '#7be8a4',
    '#ff7ab8',
    '#4cc9f0',
    '#a78bfa',
    '#ff9f43',
  ];
  for (let i = 0; i < 48; i++) {
    const piece = document.createElement('i');
    piece.className = 'confetti-piece';
    piece.style.left = `${Math.random() * 100}vw`;
    piece.style.backgroundColor = cols[i % cols.length];
    piece.style.setProperty('--cf-delay', `${(Math.random() * 0.45).toFixed(2)}s`);
    piece.style.setProperty('--cf-x', `${Math.round(Math.random() * 180 - 90)}px`);
    document.body.appendChild(piece);
    window.setTimeout(() => piece.remove(), 2900);
  }
}

function AnimatedScore({ value }: { value: number }) {
  const [shown, setShown] = useState(0);
  const prevRef = useRef(0);

  useEffect(() => {
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) {
      setShown(value);
      prevRef.current = value;
      return;
    }

    const from = prevRef.current;
    const to = value;
    let raf = 0;
    let start: number | null = null;

    const tick = (ts: number) => {
      if (start === null) start = ts;
      const p = Math.min((ts - start) / 650, 1);
      const eased = 1 - Math.pow(1 - p, 3);
      setShown(Math.round(from + (to - from) * eased));
      if (p < 1) {
        raf = requestAnimationFrame(tick);
      } else {
        prevRef.current = to;
      }
    };

    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [value]);

  return <span className="tabular-nums">{shown}</span>;
}

export function BriefAnalyzer({
  user,
  onSignIn,
  externalSampleSignal,
  loadedBrief,
  onActiveBriefChange,
  onNotify,
}: BriefAnalyzerProps) {
  const [inputText, setInputText] = useState('');
  const [analyzedText, setAnalyzedText] = useState('');
  const [briefTitle, setBriefTitle] = useState('');
  const [clientName, setClientName] = useState('');
  const [activeBriefId, setActiveBriefId] = useState<string | null>(null);
  const [activeBriefLocked, setActiveBriefLocked] = useState(false);

  const [findings, setFindings] = useState<AuditFinding[]>([]);
  const [overrides, setOverrides] = useState<Record<string, string>>({});
  const [editingId, setEditingId] = useState<string | null>(null);
  const [draftAnswer, setDraftAnswer] = useState('');
  const [filter, setFilter] = useState<FilterKey>('all');
  const [activeTab, setActiveTab] = useState<TabKey>('brief');
  const [docs, setDocs] = useState<GeneratedDocs>({
    brief: '',
    list: '',
    ask: '',
  });
  const [flashedId, setFlashedId] = useState<string | null>(null);
  const [celebratedThisRun, setCelebratedThisRun] = useState(false);
  const [analyzing, setAnalyzing] = useState(false);
  const [savingCloud, setSavingCloud] = useState(false);

  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const resultsRef = useRef<HTMLDivElement>(null);
  const cardRefs = useRef<Record<string, HTMLElement | null>>({});
  const markRefs = useRef<Record<string, HTMLElement[]>>({});

  const wordCount = useMemo(() => {
    const trimmed = inputText.trim();
    return trimmed ? trimmed.split(/\s+/).filter(Boolean).length : 0;
  }, [inputText]);

  const readiness = useMemo(
    () => computeReadiness(findings, overrides),
    [findings, overrides]
  );

  const highlightSegments = useMemo(
    () => buildHighlightSegments(analyzedText, findings, overrides),
    [analyzedText, findings, overrides]
  );

  const visibleFindings = useMemo(() => {
    return findings
      .filter((r) => {
        const eff = getEffectiveStatus(r, overrides);
        return filter === 'all' || eff === filter;
      })
      .sort(
        (a, b) =>
          STATUS_ORDER[getEffectiveStatus(a, overrides)] -
          STATUS_ORDER[getEffectiveStatus(b, overrides)]
      );
  }, [findings, filter, overrides]);

  // Trigger confetti if user resolves missing items and crosses 75%
  useEffect(() => {
    if (findings.length > 0 && readiness.score >= 75 && !celebratedThisRun) {
      spawnConfetti();
      setCelebratedThisRun(true);
    }
  }, [findings.length, readiness.score, celebratedThisRun]);

  // Hydrate workspace when user opens a saved brief from Cloud Library
  useEffect(() => {
    if (!loadedBrief) return;
    const computedFindings = analyzeBrief(loadedBrief.originalText);
    setInputText(loadedBrief.originalText);
    setAnalyzedText(loadedBrief.originalText);
    setBriefTitle(loadedBrief.title);
    setClientName(loadedBrief.clientName || '');
    setActiveBriefId(loadedBrief.id);
    setActiveBriefLocked(loadedBrief.status === 'approved');
    setFindings(computedFindings);
    setOverrides(loadedBrief.overrides || {});
    setEditingId(null);
    setFilter('all');
    setActiveTab('brief');
    setDocs({
      brief: loadedBrief.draftBrief,
      list: loadedBrief.draftChecklist,
      ask: loadedBrief.draftQuestions,
    });
    setCelebratedThisRun(loadedBrief.score >= 75);

    window.setTimeout(() => {
      resultsRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 90);
  }, [loadedBrief]);

  const runAnalysis = async (sourceText?: string, shouldScroll = true) => {
    const target = (sourceText ?? inputText).trim();
    if (target.split(/\s+/).filter(Boolean).length < 6) {
      onNotify(
        'Paste a fuller request first. One or two sentences is enough.'
      );
      return;
    }

    setAnalyzing(true);
    try {
      const result = await analyzeViaBackend(target, {});

      setAnalyzedText(target);
      setFindings(result.findings);
      setOverrides({});
      setEditingId(null);
      setDraftAnswer('');
      setFilter('all');
      setActiveTab('brief');
      setDocs(result.docs);

      if (!activeBriefId || analyzedText !== target) {
        setActiveBriefId(null);
        setActiveBriefLocked(false);
        onActiveBriefChange(null);
        setBriefTitle(deriveTitleFromFindings(result.findings, target));
        setClientName('');
      }

      if (result.readiness.score >= 75) {
        spawnConfetti();
        setCelebratedThisRun(true);
      } else {
        setCelebratedThisRun(false);
      }

      if (shouldScroll) {
        window.setTimeout(() => {
          resultsRef.current?.scrollIntoView({
            behavior: 'smooth',
            block: 'start',
          });
        }, 90);
      }
    } finally {
      setAnalyzing(false);
    }
  };

  // Listen for sample load triggers from Hero or Before/After section
  useEffect(() => {
    if (!externalSampleSignal) return;
    const sample = SAMPLES[externalSampleSignal.index] ?? SAMPLES[0];
    setInputText(sample.text);
    setActiveBriefId(null);
    setActiveBriefLocked(false);
    onActiveBriefChange(null);
    void runAnalysis(sample.text, true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [externalSampleSignal]);

  const handleLoadSample = (idx: number) => {
    const sample = SAMPLES[idx];
    if (!sample) return;
    setInputText(sample.text);
    setActiveBriefId(null);
    setActiveBriefLocked(false);
    onActiveBriefChange(null);
    void runAnalysis(sample.text, true);
  };

  const handleClear = () => {
    setInputText('');
    setAnalyzedText('');
    setBriefTitle('');
    setClientName('');
    setActiveBriefId(null);
    setActiveBriefLocked(false);
    onActiveBriefChange(null);
    setFindings([]);
    setOverrides({});
    setEditingId(null);
    setCelebratedThisRun(false);
    textareaRef.current?.focus();
  };

  const triggerFlash = (id: string) => {
    setFlashedId(null);
    requestAnimationFrame(() => {
      setFlashedId(id);
      window.setTimeout(() => {
        setFlashedId((curr) => (curr === id ? null : curr));
      }, 1150);
    });
  };

  const jumpToMark = (findingId: string) => {
    const marks = markRefs.current[findingId];
    if (marks && marks.length > 0) {
      marks[0].scrollIntoView({ behavior: 'smooth', block: 'center' });
      triggerFlash(findingId);
    }
  };

  const jumpToCard = (findingId: string) => {
    setFilter('all');
    window.setTimeout(() => {
      const el = cardRefs.current[findingId];
      if (el) {
        el.scrollIntoView({ behavior: 'smooth', block: 'center' });
        triggerFlash(findingId);
      }
    }, 40);
  };

  const handleSaveOverride = (findingId: string) => {
    if (activeBriefLocked) return;
    const cleaned = draftAnswer.trim();
    if (!cleaned) return;
    const nextOverrides = { ...overrides, [findingId]: cleaned };
    setOverrides(nextOverrides);
    setDocs(buildDocuments(findings, analyzedText, nextOverrides));
    setEditingId(null);
    setDraftAnswer('');
    onNotify('Answer added — brief and readiness score updated');
  };

  const handleRemoveOverride = (findingId: string) => {
    if (activeBriefLocked) return;
    const nextOverrides = { ...overrides };
    delete nextOverrides[findingId];
    setOverrides(nextOverrides);
    setDocs(buildDocuments(findings, analyzedText, nextOverrides));
    onNotify('Removed manual answer');
  };

  const handleResetDocs = () => {
    if (activeBriefLocked) return;
    setDocs(buildDocuments(findings, analyzedText, overrides));
    onNotify('Draft reset to the generated version');
  };

  const handleCopyDoc = async () => {
    const content = docs[activeTab];
    try {
      await navigator.clipboard.writeText(content);
      onNotify('Copied to clipboard');
    } catch {
      onNotify('Unable to copy automatically — select text to copy');
    }
  };

  const handleServerExport = async (format: 'markdown' | 'txt' | 'json') => {
    try {
      const ok = await exportViaBackend({
        format,
        title: briefTitle || 'BriefReady Export',
        originalText: analyzedText,
        overrides,
      });
      if (ok) {
        onNotify(`Exported .${format === 'markdown' ? 'md' : format} from server`);
      } else {
        onNotify('Export failed — please try again');
      }
    } catch {
      const blob = new Blob([docs[activeTab]], {
        type: 'text/plain;charset=utf-8',
      });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `briefready-${activeTab}.txt`;
      a.click();
      URL.revokeObjectURL(url);
      onNotify(`Downloaded briefready-${activeTab}.txt`);
    }
  };

  const handleSaveToCloud = async () => {
    if (!analyzedText) return;
    if (!user) {
      onNotify('Sign in with Google to save this brief to the cloud');
      await onSignIn();
      return;
    }
    if (activeBriefLocked) {
      onNotify('This brief is locked as approved. Start a new brief to edit.');
      return;
    }

    setSavingCloud(true);
    try {
      const payload = {
        title: briefTitle.trim() || deriveTitleFromFindings(findings, analyzedText),
        clientName: clientName.trim(),
        originalText: analyzedText,
        overrides,
        docs,
        readiness,
      };

      if (activeBriefId) {
        await updateBriefContentInCloud(activeBriefId, payload);
        onNotify('Saved changes to Cloud Firestore');
      } else {
        const newId = await createBriefInCloud(payload);
        setActiveBriefId(newId);
        onActiveBriefChange(newId);
        onNotify('Brief saved to your Cloud Library');
      }
    } catch {
      onNotify('Could not save brief right now. Please try again.');
    } finally {
      setSavingCloud(false);
    }
  };

  // Clear stale ref map on render
  markRefs.current = {};

  return (
    <section
      id="app"
      className="mx-auto max-w-[1180px] scroll-mt-20 px-5 pb-16 sm:px-8"
    >
      <Reveal direction="up" className="mb-6 max-w-2xl">
        <p className="text-sm font-semibold text-[#2447f5]">
          03. Interactive brief studio
        </p>
        <h2 className="mt-1.5 text-balance text-[clamp(1.75rem,3.4vw,2.6rem)] font-bold leading-[1.1] tracking-[-0.03em] text-[#101a2c]">
          Paste a client request and test it{' '}
          <span
            className="heading-mark"
            style={{ ['--mark-color' as string]: '#ff7ab8' }}
          >
            right now
          </span>
        </h2>
      </Reveal>

      {/* Input Panel */}
      <Reveal direction="up" delay={0.05}>
        <div
          className="sticker-card rounded-[16px] bg-white p-5 sm:p-7"
          style={{ ['--shadow-accent' as string]: '#ff7ab8' }}
        >
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <label htmlFor="req" className="text-xl font-bold text-[#101a2c]">
              <span
                className="heading-mark"
                style={{ ['--mark-color' as string]: '#ff7ab8' }}
              >
                Client request
              </span>
            </label>
            <span className="text-xs font-medium text-[#526077]">
              Tip: Press Ctrl + Enter to analyze via backend API
            </span>
          </div>

          <textarea
            ref={textareaRef}
            id="req"
            rows={5}
            value={inputText}
            onChange={(e) => setInputText(e.target.value)}
            onKeyDown={(e) => {
              if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
                e.preventDefault();
                void runAnalysis();
              }
            }}
            placeholder="Paste an email, WhatsApp message or rough project notes here…"
            className="mt-3.5 w-full resize-y rounded-[10px] border-2 border-[#101a2c] bg-[#fbfcfe] px-4 py-3.5 font-[var(--font-serif)] text-[1.12rem] leading-[1.7] text-[#101a2c] placeholder:text-[#526077]/70 focus:border-[#2447f5] focus:shadow-[0_0_0_3px_rgba(36,71,245,0.18)] focus:outline-none"
          />

          <div className="mt-4 flex flex-wrap items-center justify-between gap-4">
            <div className="flex flex-wrap items-center gap-2">
              <span className="mr-1 text-sm font-medium text-[#526077]">
                Samples:
              </span>
              {SAMPLES.map((sample, idx) => (
                <button
                  key={sample.id}
                  type="button"
                  onClick={() => handleLoadSample(idx)}
                  style={{ backgroundColor: sample.accent }}
                  className="cursor-pointer whitespace-nowrap rounded-full border-2 border-[#101a2c] px-3.5 py-1.5 text-xs font-bold text-[#101a2c] transition-transform duration-150 hover:-translate-y-0.5 sm:text-sm"
                >
                  {sample.label}
                </button>
              ))}
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <span className="mr-1 text-sm font-medium text-[#526077] tabular-nums">
                {wordCount} {wordCount === 1 ? 'word' : 'words'}
              </span>
              <button
                type="button"
                onClick={handleClear}
                className="sticker-btn inline-flex cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-[10px] bg-white px-4 py-2 text-sm font-bold text-[#101a2c] hover:bg-[#ffe14d]"
              >
                <Trash2 className="h-4 w-4" aria-hidden="true" />
                <span>Clear</span>
              </button>
              <button
                type="button"
                disabled={analyzing}
                onClick={() => void runAnalysis()}
                className="sticker-btn cursor-pointer whitespace-nowrap rounded-[10px] bg-[#2447f5] px-5 py-2 text-sm font-bold text-white hover:bg-[#1a37c9] disabled:opacity-65"
              >
                {analyzing ? 'Analyzing…' : 'Review request'}
              </button>
            </div>
          </div>
        </div>
      </Reveal>

      {/* Results Workspace */}
      <div ref={resultsRef} className="scroll-mt-24">
        <AnimatePresence>
          {findings.length > 0 && (
            <motion.div
              key="results-workspace"
              initial={{ opacity: 0, y: 28 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -16 }}
              transition={{ duration: 0.52, ease: EASE_OUT }}
              className="mt-6 grid gap-6"
            >
              {/* Readiness Score Summary Panel */}
              <div
                className="sticker-card rounded-[16px] bg-white p-5 sm:p-7"
                style={{ ['--shadow-accent' as string]: '#ffe14d' }}
              >
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <span className="text-sm font-semibold text-[#526077]">
                    Brief readiness
                  </span>
                  <div className="flex flex-wrap items-center gap-3 text-xs font-semibold">
                    {activeBriefLocked && (
                      <span className="inline-flex items-center gap-1 text-[#14532d]">
                        <Lock className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Approved &amp; locked</span>
                      </span>
                    )}
                    {Object.keys(overrides).length > 0 && (
                      <span className="text-[#14532d]">
                        Includes {Object.keys(overrides).length} live follow-up{' '}
                        {Object.keys(overrides).length === 1
                          ? 'answer'
                          : 'answers'}
                      </span>
                    )}
                  </div>
                </div>

                <h3 className="mt-1 text-[clamp(1.6rem,3.6vw,2.35rem)] font-bold leading-tight tracking-tight text-[#101a2c]">
                  <span
                    className="heading-mark"
                    style={{ ['--mark-color' as string]: '#ffe14d' }}
                  >
                    <AnimatedScore value={readiness.score} />%:{' '}
                    {readiness.verdict}
                  </span>
                </h3>

                {/* Animated Segmented Meter */}
                <div
                  className="my-4 flex h-7 gap-1 rounded-full border-2 border-[#101a2c] bg-white p-1"
                  role="img"
                  aria-label={`Readiness meter: ${readiness.confirmed} confirmed, ${readiness.unclear} unclear, ${readiness.missing} missing`}
                >
                  <motion.div
                    initial={{ flexGrow: 0 }}
                    animate={{ flexGrow: readiness.confirmed }}
                    transition={{ duration: 0.72, ease: EASE_OUT }}
                    className="h-full rounded-full bg-[#7be8a4]"
                    style={{ flexBasis: 0 }}
                  />
                  <motion.div
                    initial={{ flexGrow: 0 }}
                    animate={{ flexGrow: readiness.unclear }}
                    transition={{ duration: 0.72, delay: 0.06, ease: EASE_OUT }}
                    className="h-full rounded-full bg-[#ffe14d]"
                    style={{ flexBasis: 0 }}
                  />
                  <motion.div
                    initial={{ flexGrow: 0 }}
                    animate={{ flexGrow: readiness.missing }}
                    transition={{ duration: 0.72, delay: 0.12, ease: EASE_OUT }}
                    className="h-full rounded-full bg-[#ff6b6b]"
                    style={{ flexBasis: 0 }}
                  />
                </div>

                <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-sm font-medium">
                  <span className="text-[#14532d]">
                    <strong className="mr-1 text-xl font-extrabold tabular-nums">
                      {readiness.confirmed}
                    </strong>
                    confirmed
                  </span>
                  <span className="text-[#713f12]">
                    <strong className="mr-1 text-xl font-extrabold tabular-nums">
                      {readiness.unclear}
                    </strong>
                    unclear
                  </span>
                  <span className="text-[#991b1b]">
                    <strong className="mr-1 text-xl font-extrabold tabular-nums">
                      {readiness.missing}
                    </strong>
                    missing
                  </span>
                </div>
              </div>

              {/* Two-Column Synchronized Original Quote + Audit Findings */}
              <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[5fr_6fr]">
                {/* Left: Original Request with Clickable Highlights */}
                <div
                  className="sticker-card ruled-paper rounded-[16px] p-5 sm:p-7"
                  style={{ ['--shadow-accent' as string]: '#4cc9f0' }}
                >
                  <h3 className="text-lg font-bold text-[#101a2c]">
                    <span
                      className="heading-mark"
                      style={{ ['--mark-color' as string]: '#4cc9f0' }}
                    >
                      Original request
                    </span>
                  </h3>
                  <p className="mt-1.5 text-sm text-[#526077]">
                    Highlights show where each point comes from. Tap any
                    highlighted phrase to jump to its audit note.
                  </p>

                  <div className="mt-4 whitespace-pre-wrap font-[var(--font-serif)] text-[1.16rem] leading-[34px] text-[#101a2c]">
                    {highlightSegments.map((seg, idx) => {
                      if (!seg.findingId || !seg.status) {
                        return (
                          <React.Fragment key={idx}>{seg.text}</React.Fragment>
                        );
                      }
                      const isFlashed = flashedId === seg.findingId;
                      return (
                        <mark
                          key={`${seg.findingId}-${idx}`}
                          ref={(el) => {
                            if (el && seg.findingId) {
                              if (!markRefs.current[seg.findingId]) {
                                markRefs.current[seg.findingId] = [];
                              }
                              markRefs.current[seg.findingId].push(el);
                            }
                          }}
                          onClick={() => jumpToCard(seg.findingId!)}
                          title="Click to jump to review finding"
                          className={`mx-0.5 cursor-pointer rounded-[3px] px-1 py-0.5 text-[#101a2c] shadow-[0_0_0_2px_#101a2c] transition-opacity hover:opacity-85 ${
                            seg.status === 'c' ? 'bg-[#7be8a4]' : 'bg-[#ffe14d]'
                          } ${isFlashed ? 'flash-hit' : ''}`}
                        >
                          {seg.text}
                        </mark>
                      );
                    })}
                  </div>
                </div>

                {/* Right: Review List with Animated Filtering & Live Answer Resolver */}
                <div
                  className="sticker-card rounded-[16px] bg-white p-5 sm:p-7"
                  style={{ ['--shadow-accent' as string]: '#7be8a4' }}
                >
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <h3 className="text-lg font-bold text-[#101a2c]">
                      <span
                        className="heading-mark"
                        style={{ ['--mark-color' as string]: '#7be8a4' }}
                      >
                        Review findings
                      </span>
                    </h3>
                    <span className="text-xs text-[#526077]">
                      Resolve gaps inline to update your brief live
                    </span>
                  </div>

                  {/* Interactive Filter Bar */}
                  <div
                    role="group"
                    aria-label="Filter findings by status"
                    className="my-3.5 flex flex-wrap gap-2"
                  >
                    {(
                      [
                        ['all', 'All', findings.length, '#ffffff'],
                        ['confirmed', 'Confirmed', readiness.confirmed, '#7be8a4'],
                        ['unclear', 'Unclear', readiness.unclear, '#ffe14d'],
                        ['missing', 'Missing', readiness.missing, '#ff6b6b'],
                      ] as const
                    ).map(([key, label, count, bg]) => {
                      const active = filter === key;
                      return (
                        <button
                          key={key}
                          type="button"
                          onClick={() => setFilter(key)}
                          style={{
                            backgroundColor: active ? '#101a2c' : bg,
                            color: active ? '#ffffff' : '#101a2c',
                          }}
                          className="cursor-pointer whitespace-nowrap rounded-full border-2 border-[#101a2c] px-3 py-1 text-xs font-bold tabular-nums transition-transform duration-150 hover:-translate-y-0.5 sm:text-sm"
                        >
                          {label} ({count})
                        </button>
                      );
                    })}
                  </div>

                  {/* Scrollable Findings List */}
                  <div className="max-h-[620px] space-y-2.5 overflow-y-auto pr-1">
                    <AnimatePresence mode="popLayout">
                      {visibleFindings.map((r) => {
                        const effective = getEffectiveStatus(r, overrides);
                        const manualValue = overrides[r.id];
                        const isEditing = editingId === r.id;
                        const isFlashed = flashedId === r.id;

                        const bgClass =
                          effective === 'confirmed'
                            ? 'bg-[#e9fbee]'
                            : effective === 'unclear'
                              ? 'bg-[#fff7cf]'
                              : 'bg-[#ffe6e6]';

                        const statusInk =
                          effective === 'confirmed'
                            ? 'text-[#14532d]'
                            : effective === 'unclear'
                              ? 'text-[#713f12]'
                              : 'text-[#991b1b]';

                        return (
                          <motion.article
                            key={r.id}
                            layout
                            ref={(el) => {
                              cardRefs.current[r.id] = el;
                            }}
                            initial={{ opacity: 0, y: 12 }}
                            animate={{ opacity: 1, y: 0 }}
                            exit={{ opacity: 0, scale: 0.96 }}
                            transition={{ duration: 0.28, ease: EASE_OUT }}
                            onClick={() => {
                              if (r.ev && r.ev.length > 0 && !isEditing) {
                                jumpToMark(r.id);
                              }
                            }}
                            className={`rounded-[12px] border-2 border-[#101a2c] p-3.5 transition-transform duration-150 ${bgClass} ${
                              r.ev && !isEditing
                                ? 'cursor-pointer hover:translate-x-1'
                                : ''
                            } ${isFlashed ? 'flash-hit' : ''}`}
                          >
                            <div className="flex flex-wrap items-baseline justify-between gap-2">
                              <div className="flex flex-wrap items-baseline gap-2">
                                <span
                                  className={`text-xs font-extrabold ${statusInk}`}
                                >
                                  {STATUS_LABELS[effective]}
                                </span>
                                <span
                                  aria-hidden="true"
                                  className="text-[#526077]"
                                >
                                  ·
                                </span>
                                <strong className="text-[0.98rem] font-bold text-[#101a2c]">
                                  {r.label}
                                </strong>
                              </div>

                              {effective !== 'confirmed' && (
                                <span className="text-xs font-medium text-[#526077]">
                                  {PRIORITY_LABELS[r.pr]}
                                </span>
                              )}
                            </div>

                            {r.ev && r.ev.length > 0 && (
                              <p className="mt-1.5 font-[var(--font-serif)] text-[1.02rem] italic text-[#101a2c]">
                                “{r.ev.slice(0, 4).map((e) => e.x).join('” “')}”
                              </p>
                            )}

                            {manualValue && (
                              <div className="mt-2 flex items-center justify-between gap-2 rounded-lg border border-[#101a2c]/30 bg-white/80 px-2.5 py-1.5 text-sm text-[#101a2c]">
                                <span>
                                  <strong className="text-[#14532d]">
                                    Added answer:
                                  </strong>{' '}
                                  {manualValue}
                                </span>
                                {!activeBriefLocked && (
                                  <button
                                    type="button"
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      handleRemoveOverride(r.id);
                                    }}
                                    aria-label={`Remove added answer for ${r.label}`}
                                    className="cursor-pointer rounded p-1 text-[#526077] hover:bg-[#101a2c]/10 hover:text-[#101a2c]"
                                  >
                                    <X className="h-3.5 w-3.5" />
                                  </button>
                                )}
                              </div>
                            )}

                            {r.why && !manualValue && (
                              <p className="mt-1 text-sm text-[#526077]">
                                {r.why}
                              </p>
                            )}

                            {effective !== 'confirmed' && (
                              <div className="mt-2 space-y-2">
                                <p className="text-sm text-[#101a2c]/85">
                                  <strong className={statusInk}>Ask:</strong>{' '}
                                  {r.q}
                                </p>

                                {!activeBriefLocked &&
                                  (!isEditing ? (
                                    <button
                                      type="button"
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        setEditingId(r.id);
                                        setDraftAnswer(overrides[r.id] || '');
                                      }}
                                      className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-[#101a2c] bg-white px-2.5 py-1 text-xs font-bold text-[#101a2c] transition-colors hover:bg-[#ffe14d]"
                                    >
                                      <PencilLine
                                        className="h-3.5 w-3.5"
                                        aria-hidden="true"
                                      />
                                      <span>Fill answer</span>
                                    </button>
                                  ) : (
                                    <div
                                      onClick={(e) => e.stopPropagation()}
                                      className="flex flex-wrap items-center gap-2 pt-1"
                                    >
                                      <input
                                        type="text"
                                        value={draftAnswer}
                                        onChange={(e) =>
                                          setDraftAnswer(e.target.value)
                                        }
                                        onKeyDown={(e) => {
                                          if (e.key === 'Enter') {
                                            e.preventDefault();
                                            handleSaveOverride(r.id);
                                          }
                                          if (e.key === 'Escape') {
                                            setEditingId(null);
                                          }
                                        }}
                                        placeholder="Type confirmed detail (e.g. Dec 20, $1,200)…"
                                        autoFocus
                                        className="min-w-[200px] flex-1 rounded-lg border-2 border-[#101a2c] bg-white px-3 py-1.5 text-sm text-[#101a2c] focus:border-[#2447f5] focus:outline-none"
                                      />
                                      <button
                                        type="button"
                                        onClick={() => handleSaveOverride(r.id)}
                                        className="inline-flex cursor-pointer items-center gap-1 rounded-lg border-2 border-[#101a2c] bg-[#7be8a4] px-3 py-1.5 text-xs font-bold text-[#101a2c]"
                                      >
                                        <Check className="h-3.5 w-3.5" />
                                        <span>Save</span>
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() => setEditingId(null)}
                                        className="cursor-pointer rounded-lg border border-[#101a2c]/40 bg-white px-2.5 py-1.5 text-xs font-semibold text-[#526077]"
                                      >
                                        Cancel
                                      </button>
                                    </div>
                                  ))}
                              </div>
                            )}
                          </motion.article>
                        );
                      })}
                    </AnimatePresence>
                  </div>
                </div>
              </div>

              {/* Editable Output Studio + Cloud Save + Server Exports */}
              <div
                className="sticker-card rounded-[16px] bg-white p-5 sm:p-7"
                style={{ ['--shadow-accent' as string]: '#a78bfa' }}
              >
                <div className="flex flex-wrap items-center justify-between gap-4">
                  <h3 className="text-lg font-bold text-[#101a2c]">
                    <span
                      className="heading-mark"
                      style={{ ['--mark-color' as string]: '#a78bfa' }}
                    >
                      Edit, save, export
                    </span>
                  </h3>

                  <button
                    type="button"
                    disabled={savingCloud || activeBriefLocked}
                    onClick={() => void handleSaveToCloud()}
                    className="sticker-btn inline-flex cursor-pointer items-center gap-2 whitespace-nowrap rounded-[10px] bg-[#7be8a4] px-4 py-2 text-sm font-bold text-[#101a2c] disabled:opacity-60"
                  >
                    <CloudUpload className="h-4 w-4" aria-hidden="true" />
                    <span>
                      {savingCloud
                        ? 'Saving…'
                        : activeBriefLocked
                          ? 'Locked (Approved)'
                          : activeBriefId
                            ? 'Update saved brief'
                            : user
                              ? 'Save to cloud'
                              : 'Sign in & save'}
                    </span>
                  </button>
                </div>

                {/* Brief Metadata Fields for Cloud Save & Export */}
                <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div>
                    <label
                      htmlFor="brief-title"
                      className="block text-xs font-semibold text-[#526077]"
                    >
                      Project title
                    </label>
                    <input
                      id="brief-title"
                      type="text"
                      maxLength={120}
                      disabled={activeBriefLocked}
                      value={briefTitle}
                      onChange={(e) => setBriefTitle(e.target.value)}
                      placeholder="e.g. Bakery Website Redesign"
                      className="mt-1 w-full rounded-[8px] border-2 border-[#101a2c] bg-[#fbfcfe] px-3 py-2 text-sm font-medium text-[#101a2c] focus:border-[#2447f5] focus:outline-none disabled:opacity-65"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="client-name"
                      className="block text-xs font-semibold text-[#526077]"
                    >
                      Client name (optional)
                    </label>
                    <input
                      id="client-name"
                      type="text"
                      maxLength={80}
                      disabled={activeBriefLocked}
                      value={clientName}
                      onChange={(e) => setClientName(e.target.value)}
                      placeholder="e.g. Sunrise Bakery"
                      className="mt-1 w-full rounded-[8px] border-2 border-[#101a2c] bg-[#fbfcfe] px-3 py-2 text-sm font-medium text-[#101a2c] focus:border-[#2447f5] focus:outline-none disabled:opacity-65"
                    />
                  </div>
                </div>

                {/* Animated Sliding Tabs */}
                <div
                  role="tablist"
                  aria-label="Generated document tabs"
                  className="mt-4 flex gap-1 overflow-x-auto border-b-2 border-[#101a2c]"
                >
                  {(
                    [
                      ['brief', 'Draft brief'],
                      ['list', 'Checklist'],
                      ['ask', 'Client questions'],
                    ] as const
                  ).map(([key, label]) => {
                    const isActive = activeTab === key;
                    return (
                      <button
                        key={key}
                        type="button"
                        role="tab"
                        aria-selected={isActive}
                        onClick={() => setActiveTab(key)}
                        className={`relative cursor-pointer whitespace-nowrap rounded-t-[10px] px-4 py-2.5 text-sm font-bold transition-colors ${
                          isActive
                            ? 'text-[#101a2c]'
                            : 'text-[#526077] hover:text-[#101a2c]'
                        }`}
                      >
                        {isActive && (
                          <motion.span
                            layoutId="briefReadyActiveTab"
                            transition={{
                              type: 'spring',
                              stiffness: 420,
                              damping: 32,
                            }}
                            className="absolute inset-0 -z-0 rounded-t-[10px] border-x-2 border-t-2 border-[#101a2c] bg-[#ffe14d]"
                          />
                        )}
                        <span className="relative z-10">{label}</span>
                      </button>
                    );
                  })}
                </div>

                <textarea
                  aria-label="Editable draft output"
                  spellCheck={false}
                  readOnly={activeBriefLocked}
                  value={docs[activeTab]}
                  onChange={(e) =>
                    setDocs((prev) => ({
                      ...prev,
                      [activeTab]: e.target.value,
                    }))
                  }
                  className="min-h-[340px] w-full resize-y rounded-b-[10px] border-2 border-t-0 border-[#101a2c] bg-[#fbfcfe] p-4 font-[var(--font-mono)] text-[0.92rem] leading-[1.7] text-[#101a2c] focus:border-[#2447f5] focus:outline-none"
                />

                <div className="mt-4 flex flex-wrap items-center justify-between gap-4">
                  <span className="text-sm text-[#526077]">
                    {activeBriefLocked
                      ? 'Approved record — read-only sign-off snapshot.'
                      : 'Every line is editable. Unresolved fields say “To be confirmed”.'}
                  </span>
                  <div className="flex flex-wrap items-center gap-2.5">
                    {!activeBriefLocked && (
                      <button
                        type="button"
                        onClick={handleResetDocs}
                        className="sticker-btn inline-flex cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-[10px] bg-white px-3.5 py-2 text-sm font-bold text-[#101a2c] hover:bg-[#ffe14d]"
                      >
                        <RotateCcw className="h-4 w-4" aria-hidden="true" />
                        <span>Reset</span>
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => void handleServerExport('markdown')}
                      className="sticker-btn inline-flex cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-[10px] bg-white px-3.5 py-2 text-sm font-bold text-[#101a2c] hover:bg-[#ffe14d]"
                    >
                      <Download className="h-4 w-4" aria-hidden="true" />
                      <span>Export .md</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => void handleServerExport('json')}
                      className="sticker-btn inline-flex cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-[10px] bg-white px-3.5 py-2 text-sm font-bold text-[#101a2c] hover:bg-[#ffe14d]"
                    >
                      <FileCode2 className="h-4 w-4" aria-hidden="true" />
                      <span>Export .json</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => void handleCopyDoc()}
                      className="sticker-btn inline-flex cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-[10px] bg-[#2447f5] px-5 py-2 text-sm font-bold text-white hover:bg-[#1a37c9]"
                    >
                      <Copy className="h-4 w-4" aria-hidden="true" />
                      <span>Copy</span>
                    </button>
                  </div>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </section>
  );
}
