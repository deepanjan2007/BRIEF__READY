import React, { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  Check,
  CloudUpload,
  Copy,
  Download,
  FileCode2,
  FileText,
  Globe,
  ImagePlus,
  Languages,
  Lock,
  PencilLine,
  Play,
  RotateCcw,
  ScanText,
  Trash2,
  Type,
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
  extractTextViaOcr,
  translateDocumentViaBackend,
  updateBriefContentInCloud,
  type SavedBriefRecord,
} from '../lib/briefService';
import { LANGUAGES, type LangCode, type UiStrings } from '../lib/i18n';
import { AUTO_DEMO_STEPS, AutoDemoBar } from './AutoDemoBar';
import { Reveal } from './ScrollPrimitives';

type FilterKey = 'all' | FindingStatus;
type TabKey = keyof GeneratedDocs;
type InputMode = 'text' | 'ocr';

interface BriefAnalyzerProps {
  user: User | null;
  lang: LangCode;
  onLangChange: (code: LangCode) => void;
  t: UiStrings;
  onSignIn: () => Promise<void>;
  externalSampleSignal: { index: number; nonce: number } | null;
  autoDemoSignal: { nonce: number } | null;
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
    '#1d4ed8',
    '#10b981',
    '#f59e0b',
    '#0f172a',
    '#3b82f6',
    '#64748b',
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
  lang,
  onLangChange,
  t,
  onSignIn,
  externalSampleSignal,
  autoDemoSignal,
  loadedBrief,
  onActiveBriefChange,
  onNotify,
}: BriefAnalyzerProps) {
  const [inputMode, setInputMode] = useState<InputMode>('text');
  const [inputText, setInputText] = useState('');
  const [ocrFile, setOcrFile] = useState<File | null>(null);
  const [ocrPreviewUrl, setOcrPreviewUrl] = useState<string | null>(null);
  const [ocrLoading, setOcrLoading] = useState(false);
  const [ocrDragActive, setOcrDragActive] = useState(false);
  const [translating, setTranslating] = useState(false);

  const [demoActive, setDemoActive] = useState(false);
  const [demoStep, setDemoStep] = useState(0);
  const [demoPaused, setDemoPaused] = useState(false);
  const [demoRunKey, setDemoRunKey] = useState(0);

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
  const fileInputRef = useRef<HTMLInputElement>(null);
  const inputPanelRef = useRef<HTMLDivElement>(null);
  const resultsRef = useRef<HTMLDivElement>(null);
  const outputStudioRef = useRef<HTMLDivElement>(null);
  const cardRefs = useRef<Record<string, HTMLElement | null>>({});
  const markRefs = useRef<Record<string, HTMLElement[]>>({});

  useEffect(() => {
    return () => {
      if (ocrPreviewUrl) {
        URL.revokeObjectURL(ocrPreviewUrl);
      }
    };
  }, [ocrPreviewUrl]);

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
    setDemoActive(false);
    const sample = SAMPLES[externalSampleSignal.index] ?? SAMPLES[0];
    setInputMode('text');
    setInputText(sample.text);
    setActiveBriefId(null);
    setActiveBriefLocked(false);
    onActiveBriefChange(null);
    void runAnalysis(sample.text, true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [externalSampleSignal]);

  // Listen for external Watch Auto Demo button triggers
  const startAutoDemo = () => {
    setDemoActive(true);
    setDemoStep(0);
    setDemoPaused(false);
    setDemoRunKey((k) => k + 1);
  };

  useEffect(() => {
    if (!autoDemoSignal) return;
    startAutoDemo();
  }, [autoDemoSignal]);

  // Automated 6-step live walkthrough engine
  useEffect(() => {
    if (!demoActive) return;

    let cancelled = false;
    const timers: number[] = [];
    const intervals: number[] = [];
    const demoText = SAMPLES[0].text;

    const schedule = (fn: () => void, ms: number) => {
      const id = window.setTimeout(() => {
        if (!cancelled) fn();
      }, ms);
      timers.push(id);
    };

    const ensureAnalyzed = () => {
      const computed = analyzeBrief(demoText);
      const baseDocs = buildDocuments(computed, demoText, {});
      setInputMode('text');
      setInputText(demoText);
      setAnalyzedText(demoText);
      setFindings(computed);
      setBriefTitle('Sunrise Bakery Website Redesign');
      setClientName('Sunrise Bakery');
      setActiveBriefId(null);
      setActiveBriefLocked(false);
      onActiveBriefChange(null);
      return { computed, baseDocs };
    };

    if (demoStep === 0) {
      // Step 1: Smoothly scroll to input and type the raw bakery request
      setInputMode('text');
      setFindings([]);
      setOverrides({});
      setAnalyzedText('');
      setEditingId(null);
      setFilter('all');
      setActiveTab('brief');
      setActiveBriefId(null);
      setActiveBriefLocked(false);
      onActiveBriefChange(null);
      setInputText('');

      schedule(() => {
        inputPanelRef.current?.scrollIntoView({
          behavior: 'smooth',
          block: 'center',
        });
      }, 60);

      const prefersReduced =
        typeof window !== 'undefined' &&
        window.matchMedia('(prefers-reduced-motion: reduce)').matches;

      if (prefersReduced) {
        setInputText(demoText);
        if (!demoPaused) {
          schedule(() => setDemoStep(1), 2200);
        }
      } else {
        let cursor = 0;
        const iv = window.setInterval(() => {
          if (cancelled) return;
          cursor = Math.min(demoText.length, cursor + 4);
          setInputText(demoText.slice(0, cursor));
          if (cursor >= demoText.length) {
            window.clearInterval(iv);
            if (!demoPaused) {
              schedule(() => setDemoStep(1), 1500);
            }
          }
        }, 26);
        intervals.push(iv);
      }
    } else if (demoStep === 1) {
      // Step 2: Run real backend analysis and reveal Readiness Score + 10 checkpoints
      setInputMode('text');
      setInputText(demoText);
      setOverrides({});
      setFilter('all');
      setActiveTab('brief');
      void (async () => {
        setAnalyzing(true);
        try {
          const result = await analyzeViaBackend(demoText, {});
          if (cancelled) return;
          setAnalyzedText(demoText);
          setFindings(result.findings);
          setDocs(result.docs);
          setBriefTitle('Sunrise Bakery Website Redesign');
          setClientName('Sunrise Bakery');
          setCelebratedThisRun(false);
          schedule(() => {
            resultsRef.current?.scrollIntoView({
              behavior: 'smooth',
              block: 'start',
            });
          }, 80);
          if (!demoPaused) {
            schedule(() => setDemoStep(2), 3800);
          }
        } finally {
          if (!cancelled) setAnalyzing(false);
        }
      })();
    } else if (demoStep === 2) {
      // Step 3: Filter to Unclear findings and flash highlighted vague words
      const { computed, baseDocs } = ensureAnalyzed();
      setOverrides({});
      setDocs(baseDocs);
      setFilter('unclear');
      schedule(() => {
        resultsRef.current?.scrollIntoView({
          behavior: 'smooth',
          block: 'start',
        });
      }, 80);

      const unclearIds = computed
        .filter((f) => f.st === 'unclear' && f.ev && f.ev.length > 0)
        .map((f) => f.id);

      if (unclearIds[0]) {
        schedule(() => triggerFlash(unclearIds[0]), 450);
      }
      if (unclearIds[1]) {
        schedule(() => triggerFlash(unclearIds[1]), 1950);
      }
      if (!demoPaused) {
        schedule(() => setDemoStep(3), 4200);
      }
    } else if (demoStep === 3) {
      // Step 4: Fill missing answers inline and watch readiness score + brief jump live
      const { computed } = ensureAnalyzed();
      setFilter('all');
      const firstOverride: Record<string, string> = {
        deadline: 'December 20, 2026',
      };
      const secondOverride: Record<string, string> = {
        deadline: 'December 20, 2026',
        budget: '$1,800 fixed budget',
      };
      schedule(() => {
        setOverrides(firstOverride);
        setDocs(buildDocuments(computed, demoText, firstOverride));
        triggerFlash('deadline');
      }, 500);
      schedule(() => {
        setOverrides(secondOverride);
        setDocs(buildDocuments(computed, demoText, secondOverride));
        triggerFlash('budget');
      }, 1900);
      if (!demoPaused) {
        schedule(() => setDemoStep(4), 4200);
      }
    } else if (demoStep === 4) {
      // Step 5: Scroll to Output Studio and cycle across Draft brief -> Checklist -> Client questions
      const { computed } = ensureAnalyzed();
      const resolvedOverrides: Record<string, string> = {
        deadline: 'December 20, 2026',
        budget: '$1,800 fixed budget',
      };
      setOverrides(resolvedOverrides);
      setDocs(buildDocuments(computed, demoText, resolvedOverrides));
      setActiveTab('brief');

      schedule(() => {
        outputStudioRef.current?.scrollIntoView({
          behavior: 'smooth',
          block: 'center',
        });
      }, 100);

      schedule(() => setActiveTab('list'), 1800);
      schedule(() => setActiveTab('ask'), 3600);
      if (!demoPaused) {
        schedule(() => setDemoStep(5), 5400);
      }
    } else if (demoStep === 5) {
      // Step 6: Demo finished — keep interactive workspace ready
      onNotify('Auto demo complete — edit anything or paste your own request');
    }

    return () => {
      cancelled = true;
      timers.forEach((id) => window.clearTimeout(id));
      intervals.forEach((id) => window.clearInterval(id));
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [demoActive, demoStep, demoPaused, demoRunKey]);

  const handleLoadSample = (idx: number) => {
    const sample = SAMPLES[idx];
    if (!sample) return;
    setInputMode('text');
    setInputText(sample.text);
    setActiveBriefId(null);
    setActiveBriefLocked(false);
    onActiveBriefChange(null);
    void runAnalysis(sample.text, true);
  };

  const handleSelectOcrFile = (file: File | null) => {
    if (!file) return;
    const allowed = ['image/png', 'image/jpeg', 'image/webp', 'image/gif'];
    if (!allowed.includes(file.type)) {
      onNotify('Please choose a PNG, JPG, WEBP, or GIF screenshot.');
      return;
    }
    if (file.size > 4 * 1024 * 1024) {
      onNotify('Image exceeds 4 MB limit. Please upload a smaller screenshot.');
      return;
    }
    if (ocrPreviewUrl) {
      URL.revokeObjectURL(ocrPreviewUrl);
    }
    setOcrFile(file);
    setOcrPreviewUrl(URL.createObjectURL(file));
  };

  const handleRunOcr = async () => {
    if (!ocrFile) {
      onNotify('Choose or drop an image first.');
      return;
    }
    setOcrLoading(true);
    try {
      const { extractedText } = await extractTextViaOcr(ocrFile);
      setInputText(extractedText);
      setInputMode('text');
      setActiveBriefId(null);
      setActiveBriefLocked(false);
      onActiveBriefChange(null);
      onNotify('Text extracted via OCR — running brief audit');
      await runAnalysis(extractedText, true);
    } catch (err) {
      onNotify(
        err instanceof Error
          ? err.message
          : 'Could not extract text from image.'
      );
    } finally {
      setOcrLoading(false);
    }
  };

  const handleTranslateActiveTab = async () => {
    if (activeBriefLocked) return;
    const currentText = docs[activeTab];
    if (!currentText.trim()) return;
    setTranslating(true);
    try {
      const translated = await translateDocumentViaBackend(currentText, lang);
      setDocs((prev) => ({
        ...prev,
        [activeTab]: translated,
      }));
      const langMeta = LANGUAGES.find((l) => l.code === lang);
      onNotify(`Translated tab into ${langMeta?.englishName || lang}`);
    } catch (err) {
      onNotify(
        err instanceof Error ? err.message : 'Translation failed. Try again.'
      );
    } finally {
      setTranslating(false);
    }
  };

  const handleClear = () => {
    setInputText('');
    setAnalyzedText('');
    setBriefTitle('');
    setClientName('');
    setOcrFile(null);
    if (ocrPreviewUrl) {
      URL.revokeObjectURL(ocrPreviewUrl);
      setOcrPreviewUrl(null);
    }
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
      <Reveal
        direction="up"
        className="mb-6 flex flex-col justify-between gap-4 sm:flex-row sm:items-end"
      >
        <div className="max-w-2xl">
          <p className="text-sm font-semibold text-[#1d4ed8]">
            {t.studioKicker}
          </p>
          <h2 className="mt-1.5 text-balance text-[clamp(1.75rem,3.2vw,2.5rem)] font-bold leading-[1.12] tracking-[-0.03em] text-slate-950">
            {t.studioTitlePrefix}{' '}
            <span className="heading-mark">{t.studioTitleHighlight}</span>
          </h2>
        </div>

        <button
          type="button"
          onClick={startAutoDemo}
          className="inline-flex shrink-0 cursor-pointer items-center gap-2 self-start whitespace-nowrap rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-900 shadow-xs transition-colors hover:border-slate-300 hover:bg-slate-50 sm:self-end"
        >
          <Play
            className="h-3.5 w-3.5 fill-current text-[#1d4ed8]"
            aria-hidden="true"
          />
          <span>{t.watchAutoDemo}</span>
        </button>
      </Reveal>

      {/* Input Panel (Text + Image OCR + Language selector) */}
      <Reveal direction="up" delay={0.05}>
        <div
          ref={inputPanelRef}
          className={`sticker-card rounded-xl bg-white p-5 transition-shadow sm:p-7 ${
            demoActive && demoStep === 0 ? 'ring-2 ring-[#2563eb]/40' : ''
          }`}
        >
          <div className="flex flex-wrap items-center justify-between gap-3">
            <label
              htmlFor="req"
              className="text-lg font-semibold tracking-tight text-slate-950"
            >
              {t.clientRequestLabel}
            </label>

            <div className="flex flex-wrap items-center gap-2.5">
              {/* Text vs OCR Mode Switcher */}
              <div
                role="tablist"
                aria-label="Choose input method"
                className="inline-flex rounded-lg bg-slate-100 p-1 text-xs font-medium"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={inputMode === 'text'}
                  onClick={() => setInputMode('text')}
                  className={`inline-flex cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-md px-3 py-1.5 transition-colors ${
                    inputMode === 'text'
                      ? 'bg-white font-semibold text-slate-950 shadow-xs'
                      : 'text-slate-600 hover:text-slate-950'
                  }`}
                >
                  <Type className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{t.modeText}</span>
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={inputMode === 'ocr'}
                  onClick={() => setInputMode('ocr')}
                  className={`inline-flex cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-md px-3 py-1.5 transition-colors ${
                    inputMode === 'ocr'
                      ? 'bg-white font-semibold text-slate-950 shadow-xs'
                      : 'text-slate-600 hover:text-slate-950'
                  }`}
                >
                  <ScanText className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{t.modeOcr}</span>
                </button>
              </div>

              {/* Studio Language Selector */}
              <label className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700">
                <Globe
                  className="h-3.5 w-3.5 text-slate-400"
                  aria-hidden="true"
                />
                <span className="sr-only">{t.languageLabel}</span>
                <select
                  aria-label={t.languageLabel}
                  value={lang}
                  onChange={(e) => onLangChange(e.target.value as LangCode)}
                  className="cursor-pointer bg-transparent text-xs font-semibold text-slate-800 focus:outline-none"
                >
                  {LANGUAGES.map((opt) => (
                    <option key={opt.code} value={opt.code}>
                      {opt.nativeLabel}
                    </option>
                  ))}
                </select>
              </label>
            </div>
          </div>

          {inputMode === 'text' ? (
            <>
              <div className="mt-2 text-xs text-slate-500">
                {t.shortcutHint}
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
                placeholder={t.placeholder}
                className="mt-2.5 w-full resize-y rounded-lg border border-slate-200 bg-slate-50/60 px-4 py-3.5 font-[var(--font-serif)] text-[1.08rem] leading-[1.7] text-slate-900 placeholder:text-slate-400 focus:border-[#2563eb] focus:bg-white focus:ring-3 focus:ring-[#2563eb]/12 focus:outline-none"
              />
            </>
          ) : (
            <div className="mt-3.5">
              <input
                ref={fileInputRef}
                type="file"
                accept="image/png,image/jpeg,image/webp,image/gif"
                className="hidden"
                onChange={(e) =>
                  handleSelectOcrFile(e.target.files?.[0] ?? null)
                }
              />

              {!ocrFile ? (
                <div
                  role="button"
                  tabIndex={0}
                  onClick={() => fileInputRef.current?.click()}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      fileInputRef.current?.click();
                    }
                  }}
                  onDragOver={(e) => {
                    e.preventDefault();
                    setOcrDragActive(true);
                  }}
                  onDragLeave={() => setOcrDragActive(false)}
                  onDrop={(e) => {
                    e.preventDefault();
                    setOcrDragActive(false);
                    handleSelectOcrFile(e.dataTransfer.files?.[0] ?? null);
                  }}
                  className={`flex min-h-[175px] cursor-pointer flex-col items-center justify-center rounded-xl border border-dashed px-5 py-8 text-center transition-colors ${
                    ocrDragActive
                      ? 'border-[#2563eb] bg-[#eff6ff]'
                      : 'border-slate-300 bg-slate-50/60 hover:border-slate-400 hover:bg-slate-50'
                  }`}
                >
                  <span className="grid h-11 w-11 place-items-center rounded-lg border border-slate-200 bg-white text-[#1d4ed8] shadow-xs">
                    <ImagePlus className="h-5 w-5" aria-hidden="true" />
                  </span>
                  <p className="mt-3 text-sm font-semibold text-slate-900 sm:text-base">
                    {t.ocrDropTitle}
                  </p>
                  <p className="mt-1 text-xs text-slate-500 sm:text-sm">
                    {t.ocrDropSubtitle}
                  </p>
                </div>
              ) : (
                <div className="rounded-xl border border-slate-200 bg-slate-50/60 p-4">
                  <div className="flex flex-col items-center gap-4 sm:flex-row sm:items-start">
                    {ocrPreviewUrl && (
                      <img
                        src={ocrPreviewUrl}
                        alt="Uploaded client screenshot preview"
                        className="max-h-48 w-full rounded-lg border border-slate-200 bg-white object-contain sm:w-56"
                      />
                    )}
                    <div className="flex-1 space-y-3 text-left">
                      <div>
                        <p className="text-sm font-semibold text-slate-900">
                          {ocrFile.name}
                        </p>
                        <p className="text-xs text-slate-500 tabular-nums">
                          {Math.max(1, Math.round(ocrFile.size / 1024))} KB ·{' '}
                          {ocrFile.type}
                        </p>
                      </div>

                      <div className="flex flex-wrap items-center gap-2.5">
                        <button
                          type="button"
                          disabled={ocrLoading}
                          onClick={() => void handleRunOcr()}
                          className="inline-flex cursor-pointer items-center gap-2 whitespace-nowrap rounded-lg bg-[#1d4ed8] px-4 py-2 text-sm font-semibold text-white shadow-xs transition-colors hover:bg-[#1e40af] disabled:opacity-65"
                        >
                          <ScanText className="h-4 w-4" aria-hidden="true" />
                          <span>
                            {ocrLoading ? t.ocrExtracting : t.ocrExtractBtn}
                          </span>
                        </button>
                        <button
                          type="button"
                          disabled={ocrLoading}
                          onClick={() => fileInputRef.current?.click()}
                          className="cursor-pointer whitespace-nowrap rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                        >
                          {t.ocrReplaceImage}
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}

          <div className="mt-4 flex flex-wrap items-center justify-between gap-4">
            <div className="flex flex-wrap items-center gap-2">
              <span className="mr-1 text-xs font-medium text-slate-500">
                {t.samplesLabel}
              </span>
              {SAMPLES.map((sample, idx) => (
                <button
                  key={sample.id}
                  type="button"
                  onClick={() => handleLoadSample(idx)}
                  className="cursor-pointer whitespace-nowrap rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:border-slate-300 hover:bg-slate-100 hover:text-slate-950"
                >
                  {sample.label}
                </button>
              ))}
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <span className="mr-1 text-xs font-medium text-slate-500 tabular-nums">
                {wordCount} {wordCount === 1 ? 'word' : 'words'}
              </span>
              <button
                type="button"
                onClick={handleClear}
                className="inline-flex cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50 hover:text-slate-950"
              >
                <Trash2 className="h-4 w-4" aria-hidden="true" />
                <span>{t.clearBtn}</span>
              </button>
              {inputMode === 'text' && (
                <button
                  type="button"
                  disabled={analyzing}
                  onClick={() => void runAnalysis()}
                  className="cursor-pointer whitespace-nowrap rounded-lg bg-[#1d4ed8] px-5 py-2 text-sm font-semibold text-white shadow-xs transition-colors hover:bg-[#1e40af] disabled:opacity-65"
                >
                  {analyzing ? t.analyzingBtn : t.reviewBtn}
                </button>
              )}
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
              initial={{ opacity: 0, y: 24 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -12 }}
              transition={{ duration: 0.45, ease: EASE_OUT }}
              className="mt-6 grid gap-6"
            >
              {/* Readiness Score Summary Panel */}
              <div className="sticker-card rounded-xl bg-white p-5 sm:p-7">
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <span className="text-xs font-semibold text-slate-500">
                    {t.readinessLabel}
                  </span>
                  <div className="flex flex-wrap items-center gap-3 text-xs font-medium">
                    {activeBriefLocked && (
                      <span className="inline-flex items-center gap-1 text-emerald-700">
                        <Lock className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Approved &amp; locked</span>
                      </span>
                    )}
                    {Object.keys(overrides).length > 0 && (
                      <span className="text-emerald-700">
                        Includes {Object.keys(overrides).length} live follow-up{' '}
                        {Object.keys(overrides).length === 1
                          ? 'answer'
                          : 'answers'}
                      </span>
                    )}
                  </div>
                </div>

                <h3 className="mt-1.5 text-[clamp(1.5rem,3vw,2.15rem)] font-bold leading-tight tracking-tight text-slate-950">
                  <AnimatedScore value={readiness.score} />%:{' '}
                  <span className="font-semibold text-slate-700">
                    {readiness.verdict}
                  </span>
                </h3>

                {/* Animated Segmented Meter */}
                <div
                  className="my-4 flex h-3.5 gap-1 overflow-hidden rounded-full bg-slate-100 p-0.5"
                  role="img"
                  aria-label={`Readiness meter: ${readiness.confirmed} confirmed, ${readiness.unclear} unclear, ${readiness.missing} missing`}
                >
                  <motion.div
                    initial={{ flexGrow: 0 }}
                    animate={{ flexGrow: readiness.confirmed }}
                    transition={{ duration: 0.72, ease: EASE_OUT }}
                    className="h-full rounded-full bg-emerald-500"
                    style={{ flexBasis: 0 }}
                  />
                  <motion.div
                    initial={{ flexGrow: 0 }}
                    animate={{ flexGrow: readiness.unclear }}
                    transition={{ duration: 0.72, delay: 0.06, ease: EASE_OUT }}
                    className="h-full rounded-full bg-amber-400"
                    style={{ flexBasis: 0 }}
                  />
                  <motion.div
                    initial={{ flexGrow: 0 }}
                    animate={{ flexGrow: readiness.missing }}
                    transition={{ duration: 0.72, delay: 0.12, ease: EASE_OUT }}
                    className="h-full rounded-full bg-rose-500"
                    style={{ flexBasis: 0 }}
                  />
                </div>

                <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-sm font-medium">
                  <span className="text-emerald-700">
                    <strong className="mr-1 text-lg font-bold tabular-nums">
                      {readiness.confirmed}
                    </strong>
                    {t.confirmed.toLowerCase()}
                  </span>
                  <span className="text-amber-700">
                    <strong className="mr-1 text-lg font-bold tabular-nums">
                      {readiness.unclear}
                    </strong>
                    {t.unclear.toLowerCase()}
                  </span>
                  <span className="text-rose-700">
                    <strong className="mr-1 text-lg font-bold tabular-nums">
                      {readiness.missing}
                    </strong>
                    {t.missing.toLowerCase()}
                  </span>
                </div>
              </div>

              {/* Two-Column Synchronized Original Quote + Audit Findings */}
              <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[5fr_6fr]">
                {/* Left: Original Request with Clickable Highlights */}
                <div className="sticker-card ruled-paper rounded-xl p-5 sm:p-7">
                  <h3 className="text-base font-semibold text-slate-950">
                    {t.originalRequestTitle}
                  </h3>
                  <p className="mt-1 text-sm text-slate-500">
                    {t.originalRequestSub}
                  </p>

                  <div className="mt-4 whitespace-pre-wrap font-[var(--font-serif)] text-[1.12rem] leading-[34px] text-slate-900">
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
                          className={`mx-0.5 cursor-pointer rounded px-1 py-0.5 text-slate-950 transition-colors hover:opacity-85 ${
                            seg.status === 'c'
                              ? 'border-b-2 border-emerald-500 bg-emerald-100/90'
                              : 'border-b-2 border-amber-400 bg-amber-100/90'
                          } ${isFlashed ? 'flash-hit' : ''}`}
                        >
                          {seg.text}
                        </mark>
                      );
                    })}
                  </div>
                </div>

                {/* Right: Review List with Animated Filtering & Live Answer Resolver */}
                <div className="sticker-card rounded-xl bg-white p-5 sm:p-7">
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <h3 className="text-base font-semibold text-slate-950">
                      {t.reviewFindingsTitle}
                    </h3>
                    <span className="text-xs text-slate-500">
                      {t.reviewFindingsSub}
                    </span>
                  </div>

                  {/* Interactive Filter Bar */}
                  <div
                    role="group"
                    aria-label="Filter findings by status"
                    className="my-3.5 inline-flex flex-wrap gap-1 rounded-lg bg-slate-100 p-1"
                  >
                    {(
                      [
                        ['all', t.filterAll, findings.length],
                        ['confirmed', t.confirmed, readiness.confirmed],
                        ['unclear', t.unclear, readiness.unclear],
                        ['missing', t.missing, readiness.missing],
                      ] as const
                    ).map(([key, label, count]) => {
                      const active = filter === key;
                      return (
                        <button
                          key={key}
                          type="button"
                          onClick={() => setFilter(key)}
                          className={`cursor-pointer whitespace-nowrap rounded-md px-3 py-1.5 text-xs font-medium tabular-nums transition-colors ${
                            active
                              ? 'bg-white font-semibold text-slate-950 shadow-xs'
                              : 'text-slate-600 hover:text-slate-950'
                          }`}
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

                        const cardSurface =
                          effective === 'confirmed'
                            ? 'border-emerald-200/90 bg-emerald-50/60'
                            : effective === 'unclear'
                              ? 'border-amber-200/90 bg-amber-50/60'
                              : 'border-rose-200/90 bg-rose-50/60';

                        const statusInk =
                          effective === 'confirmed'
                            ? 'text-emerald-800'
                            : effective === 'unclear'
                              ? 'text-amber-800'
                              : 'text-rose-800';

                        return (
                          <motion.article
                            key={r.id}
                            layout
                            ref={(el) => {
                              cardRefs.current[r.id] = el;
                            }}
                            initial={{ opacity: 0, y: 10 }}
                            animate={{ opacity: 1, y: 0 }}
                            exit={{ opacity: 0, scale: 0.98 }}
                            transition={{ duration: 0.24, ease: EASE_OUT }}
                            onClick={() => {
                              if (r.ev && r.ev.length > 0 && !isEditing) {
                                jumpToMark(r.id);
                              }
                            }}
                            className={`rounded-xl border p-3.5 transition-all duration-150 ${cardSurface} ${
                              r.ev && !isEditing
                                ? 'cursor-pointer hover:border-slate-300'
                                : ''
                            } ${isFlashed ? 'flash-hit' : ''}`}
                          >
                            <div className="flex flex-wrap items-baseline justify-between gap-2">
                              <div className="flex flex-wrap items-baseline gap-2">
                                <span
                                  className={`text-xs font-semibold ${statusInk}`}
                                >
                                  {STATUS_LABELS[effective]}
                                </span>
                                <span
                                  aria-hidden="true"
                                  className="text-slate-400"
                                >
                                  ·
                                </span>
                                <strong className="text-[0.95rem] font-semibold text-slate-950">
                                  {r.label}
                                </strong>
                              </div>

                              {effective !== 'confirmed' && (
                                <span className="text-xs font-medium text-slate-500">
                                  {PRIORITY_LABELS[r.pr]}
                                </span>
                              )}
                            </div>

                            {r.ev && r.ev.length > 0 && (
                              <p className="mt-1.5 font-[var(--font-serif)] text-[0.98rem] italic text-slate-800">
                                “{r.ev.slice(0, 4).map((e) => e.x).join('” “')}”
                              </p>
                            )}

                            {manualValue && (
                              <div className="mt-2 flex items-center justify-between gap-2 rounded-lg border border-emerald-200 bg-white px-2.5 py-1.5 text-sm text-slate-800">
                                <span>
                                  <strong className="font-semibold text-emerald-800">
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
                                    className="cursor-pointer rounded p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-800"
                                  >
                                    <X className="h-3.5 w-3.5" />
                                  </button>
                                )}
                              </div>
                            )}

                            {r.why && !manualValue && (
                              <p className="mt-1 text-sm text-slate-600">
                                {r.why}
                              </p>
                            )}

                            {effective !== 'confirmed' && (
                              <div className="mt-2 space-y-2">
                                <p className="text-sm text-slate-700">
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
                                      className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-semibold text-slate-800 shadow-2xs transition-colors hover:border-slate-300 hover:bg-slate-50"
                                    >
                                      <PencilLine
                                        className="h-3.5 w-3.5"
                                        aria-hidden="true"
                                      />
                                      <span>{t.fillAnswer}</span>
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
                                        className="min-w-[200px] flex-1 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm text-slate-900 focus:border-[#2563eb] focus:outline-none"
                                      />
                                      <button
                                        type="button"
                                        onClick={() => handleSaveOverride(r.id)}
                                        className="inline-flex cursor-pointer items-center gap-1 rounded-lg bg-[#0f172a] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#1e293b]"
                                      >
                                        <Check className="h-3.5 w-3.5" />
                                        <span>Save</span>
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() => setEditingId(null)}
                                        className="cursor-pointer rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-50"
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
                ref={outputStudioRef}
                className={`sticker-card scroll-mt-24 rounded-xl bg-white p-5 transition-shadow sm:p-7 ${
                  demoActive && demoStep >= 4 ? 'ring-2 ring-[#2563eb]/40' : ''
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-4">
                  <h3 className="text-base font-semibold text-slate-950">
                    {t.editSaveExport}
                  </h3>

                  <button
                    type="button"
                    disabled={savingCloud || activeBriefLocked}
                    onClick={() => void handleSaveToCloud()}
                    className="inline-flex cursor-pointer items-center gap-2 whitespace-nowrap rounded-lg bg-[#0f172a] px-4 py-2 text-sm font-semibold text-white shadow-xs transition-colors hover:bg-[#1e293b] disabled:opacity-60"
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
                      className="block text-xs font-medium text-slate-600"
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
                      className="mt-1 w-full rounded-lg border border-slate-200 bg-slate-50/60 px-3 py-2 text-sm font-medium text-slate-900 focus:border-[#2563eb] focus:bg-white focus:outline-none disabled:opacity-65"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="client-name"
                      className="block text-xs font-medium text-slate-600"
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
                      className="mt-1 w-full rounded-lg border border-slate-200 bg-slate-50/60 px-3 py-2 text-sm font-medium text-slate-900 focus:border-[#2563eb] focus:bg-white focus:outline-none disabled:opacity-65"
                    />
                  </div>
                </div>

                {/* Animated Sliding Tabs */}
                <div
                  role="tablist"
                  aria-label="Generated document tabs"
                  className="mt-4 inline-flex gap-1 overflow-x-auto rounded-lg bg-slate-100 p-1"
                >
                  {(
                    [
                      ['brief', t.tabBrief],
                      ['list', t.tabChecklist],
                      ['ask', t.tabQuestions],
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
                        className={`relative cursor-pointer whitespace-nowrap rounded-md px-3.5 py-2 text-sm font-medium transition-colors ${
                          isActive
                            ? 'font-semibold text-slate-950'
                            : 'text-slate-600 hover:text-slate-950'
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
                            className="absolute inset-0 -z-0 rounded-md bg-white shadow-xs"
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
                  className="mt-3 min-h-[340px] w-full resize-y rounded-lg border border-slate-200 bg-slate-50/60 p-4 font-[var(--font-mono)] text-[0.88rem] leading-[1.7] text-slate-900 focus:border-[#2563eb] focus:bg-white focus:outline-none"
                />

                <div className="mt-4 flex flex-wrap items-center justify-between gap-4">
                  <span className="text-xs text-slate-500 sm:text-sm">
                    {activeBriefLocked
                      ? 'Approved record — read-only sign-off snapshot.'
                      : 'Every line is editable. Unresolved fields say “To be confirmed”.'}
                  </span>
                  <div className="flex flex-wrap items-center gap-2">
                    {!activeBriefLocked && (
                      <>
                        <button
                          type="button"
                          disabled={translating}
                          onClick={() => void handleTranslateActiveTab()}
                          className="inline-flex cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-lg border border-slate-200 bg-slate-50 px-3.5 py-2 text-xs font-semibold text-slate-800 transition-colors hover:bg-slate-100 disabled:opacity-65 sm:text-sm"
                        >
                          <Languages className="h-4 w-4 text-[#1d4ed8]" aria-hidden="true" />
                          <span>
                            {translating
                              ? t.translatingBtn
                              : t.translateDraftBtn}
                          </span>
                        </button>
                        <button
                          type="button"
                          onClick={handleResetDocs}
                          className="inline-flex cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 sm:text-sm"
                        >
                          <RotateCcw className="h-4 w-4" aria-hidden="true" />
                          <span>{t.resetBtn}</span>
                        </button>
                      </>
                    )}
                    <button
                      type="button"
                      onClick={() => void handleServerExport('markdown')}
                      className="inline-flex cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 sm:text-sm"
                    >
                      <Download className="h-4 w-4" aria-hidden="true" />
                      <span>Export .md</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => void handleServerExport('txt')}
                      className="inline-flex cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 sm:text-sm"
                    >
                      <FileText className="h-4 w-4" aria-hidden="true" />
                      <span>Export .txt</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => void handleServerExport('json')}
                      className="inline-flex cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 sm:text-sm"
                    >
                      <FileCode2 className="h-4 w-4" aria-hidden="true" />
                      <span>Export .json</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => void handleCopyDoc()}
                      className="inline-flex cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-lg bg-[#1d4ed8] px-4 py-2 text-xs font-semibold text-white shadow-xs transition-colors hover:bg-[#1e40af] sm:text-sm"
                    >
                      <Copy className="h-4 w-4" aria-hidden="true" />
                      <span>{t.copyBtn}</span>
                    </button>
                  </div>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
      <AutoDemoBar
        active={demoActive}
        stepIndex={demoStep}
        paused={demoPaused}
        onTogglePause={() => setDemoPaused((p) => !p)}
        onPrev={() => setDemoStep((s) => Math.max(0, s - 1))}
        onNext={() =>
          setDemoStep((s) => Math.min(AUTO_DEMO_STEPS.length - 1, s + 1))
        }
        onReplay={startAutoDemo}
        onStop={() => {
          setDemoActive(false);
          setDemoPaused(false);
        }}
      />
    </section>
  );
}
