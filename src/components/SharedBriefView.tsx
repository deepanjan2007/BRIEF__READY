import { useEffect, useState } from 'react';
import { motion } from 'motion/react';
import { ArrowLeft, Copy, Download } from 'lucide-react';
import {
  exportViaBackend,
  fetchSharedBrief,
  type SharedBriefSnapshot,
} from '../lib/briefService';

interface SharedBriefViewProps {
  shareId: string;
  onExit: () => void;
  onNotify: (msg: string) => void;
}

export function SharedBriefView({
  shareId,
  onExit,
  onNotify,
}: SharedBriefViewProps) {
  const [snapshot, setSnapshot] = useState<SharedBriefSnapshot | null>(null);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);
  const [tab, setTab] = useState<'brief' | 'list' | 'ask'>('brief');

  useEffect(() => {
    let active = true;
    setLoading(true);
    setNotFound(false);

    fetchSharedBrief(shareId)
      .then((data) => {
        if (!active) return;
        if (!data) {
          setNotFound(true);
        } else {
          setSnapshot(data);
        }
      })
      .catch(() => {
        if (active) setNotFound(true);
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [shareId]);

  const currentDocText = snapshot
    ? tab === 'brief'
      ? snapshot.draftBrief
      : tab === 'list'
        ? snapshot.draftChecklist
        : snapshot.draftQuestions
    : '';

  const handleCopyLink = async () => {
    const url = `${window.location.origin}${window.location.pathname}?share=${shareId}`;
    try {
      await navigator.clipboard.writeText(url);
      onNotify('Share link copied to clipboard');
    } catch {
      onNotify('Unable to copy link automatically');
    }
  };

  const handleDownloadMd = async () => {
    if (!snapshot) return;
    const ok = await exportViaBackend({
      format: 'markdown',
      title: snapshot.title,
      originalText: snapshot.originalText,
      overrides: {},
    });
    if (ok) onNotify('Downloaded Markdown brief');
  };

  return (
    <div className="min-h-screen bg-[#f8f9fb] pb-16">
      <header className="sticky top-0 z-40 border-b border-slate-200 bg-white/92 text-slate-900 backdrop-blur-md">
        <div className="mx-auto flex h-[64px] max-w-[1040px] items-center justify-between gap-6 px-5 sm:px-8">
          <div className="flex items-center gap-2.5 font-bold tracking-tight text-slate-950">
            <span className="grid h-8 w-8 place-items-center rounded-lg bg-[#0f172a] text-sm font-bold text-white">
              B
            </span>
            <span className="whitespace-nowrap">BriefReady</span>
          </div>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={handleCopyLink}
              className="inline-flex cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              <Copy className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Copy link</span>
            </button>
            <button
              type="button"
              onClick={onExit}
              className="inline-flex cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-lg bg-[#0f172a] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#1e293b]"
            >
              <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Open full studio</span>
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-[1040px] px-5 pt-10 sm:px-8">
        {loading ? (
          <div className="sticker-card rounded-xl bg-white p-10 text-center text-sm text-slate-500">
            Loading shared client brief…
          </div>
        ) : notFound || !snapshot ? (
          <div className="sticker-card rounded-xl bg-white p-10 text-center">
            <h1 className="text-2xl font-bold text-slate-950">
              Shared brief not found
            </h1>
            <p className="mt-2 text-sm text-slate-600">
              This link may have been deleted by its creator or the ID is
              invalid.
            </p>
            <button
              type="button"
              onClick={onExit}
              className="mt-5 cursor-pointer rounded-lg bg-[#0f172a] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#1e293b]"
            >
              Return to BriefReady
            </button>
          </div>
        ) : (
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.42, ease: [0.16, 1, 0.3, 1] }}
            className="grid gap-6"
          >
            <div className="sticker-card rounded-xl bg-white p-6 sm:p-8">
              <div className="flex flex-wrap items-baseline justify-between gap-2 text-xs font-medium text-slate-500">
                <span>Shared client brief snapshot · Read-only</span>
                {snapshot.clientName && (
                  <span>Prepared for {snapshot.clientName}</span>
                )}
              </div>

              <h1 className="mt-2 text-3xl font-bold tracking-tight text-slate-950">
                {snapshot.title}
              </h1>

              <p className="mt-2 text-lg font-semibold text-slate-900 tabular-nums">
                {snapshot.score}% ready — {snapshot.verdict}
              </p>

              <div className="my-4 flex h-3 gap-1 overflow-hidden rounded-full bg-slate-100 p-0.5">
                <div
                  className="h-full rounded-full bg-emerald-500"
                  style={{ flexGrow: snapshot.confirmedCount }}
                />
                <div
                  className="h-full rounded-full bg-amber-400"
                  style={{ flexGrow: snapshot.unclearCount }}
                />
                <div
                  className="h-full rounded-full bg-rose-500"
                  style={{ flexGrow: snapshot.missingCount }}
                />
              </div>

              <div className="flex flex-wrap gap-5 text-sm font-medium tabular-nums">
                <span className="text-emerald-700">
                  <strong>{snapshot.confirmedCount}</strong> confirmed
                </span>
                <span className="text-amber-700">
                  <strong>{snapshot.unclearCount}</strong> unclear
                </span>
                <span className="text-rose-700">
                  <strong>{snapshot.missingCount}</strong> missing
                </span>
              </div>
            </div>

            <div className="sticker-card ruled-paper rounded-xl p-6 sm:p-8">
              <h2 className="text-lg font-semibold text-slate-900">
                Original client message
              </h2>
              <p className="mt-3 whitespace-pre-wrap font-[var(--font-serif)] text-[1.12rem] leading-[34px] text-slate-800">
                {snapshot.originalText}
              </p>
            </div>

            <div className="sticker-card rounded-xl bg-white p-6 sm:p-8">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex gap-1 rounded-lg bg-slate-100 p-1">
                  {(
                    [
                      ['brief', 'Draft brief'],
                      ['list', 'Checklist'],
                      ['ask', 'Client questions'],
                    ] as const
                  ).map(([k, lbl]) => (
                    <button
                      key={k}
                      type="button"
                      onClick={() => setTab(k)}
                      className={`cursor-pointer whitespace-nowrap rounded-md px-3.5 py-1.5 text-sm font-semibold transition-colors ${
                        tab === k
                          ? 'bg-white text-slate-950 shadow-xs'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      {lbl}
                    </button>
                  ))}
                </div>

                <button
                  type="button"
                  onClick={handleDownloadMd}
                  className="inline-flex cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-lg border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                >
                  <Download className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Export .md</span>
                </button>
              </div>

              <pre className="mt-4 max-h-[460px] overflow-auto whitespace-pre-wrap rounded-lg border border-slate-200 bg-slate-50/70 p-4 font-[var(--font-mono)] text-sm leading-relaxed text-slate-800">
                {currentDocText}
              </pre>
            </div>
          </motion.div>
        )}
      </main>
    </div>
  );
}
