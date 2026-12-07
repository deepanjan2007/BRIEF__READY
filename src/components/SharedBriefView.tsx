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
    <div className="min-h-screen bg-[#f2f4f8] pb-16">
      <header className="sticky top-0 z-40 border-b-2 border-[#101a2c] bg-[#2447f5] text-white">
        <div className="mx-auto flex h-[62px] max-w-[1040px] items-center justify-between gap-6 px-5 sm:px-8">
          <div className="flex items-center gap-2.5 font-bold tracking-tight">
            <span className="grid h-8 w-8 place-items-center rounded-lg border-2 border-[#101a2c] bg-[#ffe14d] text-[#101a2c]">
              B
            </span>
            <span className="whitespace-nowrap">BriefReady</span>
          </div>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={handleCopyLink}
              className="sticker-btn inline-flex cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-[10px] bg-white px-3.5 py-1.5 text-xs font-bold text-[#101a2c] hover:bg-[#ffe14d]"
            >
              <Copy className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Copy link</span>
            </button>
            <button
              type="button"
              onClick={onExit}
              className="sticker-btn inline-flex cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-[10px] bg-[#ffe14d] px-3.5 py-1.5 text-xs font-bold text-[#101a2c]"
            >
              <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Open full studio</span>
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-[1040px] px-5 pt-10 sm:px-8">
        {loading ? (
          <div className="sticker-card rounded-[16px] bg-white p-10 text-center text-sm text-[#526077]">
            Loading shared client brief…
          </div>
        ) : notFound || !snapshot ? (
          <div className="sticker-card rounded-[16px] bg-white p-10 text-center">
            <h1 className="text-2xl font-bold text-[#101a2c]">
              Shared brief not found
            </h1>
            <p className="mt-2 text-sm text-[#526077]">
              This link may have been deleted by its creator or the ID is
              invalid.
            </p>
            <button
              type="button"
              onClick={onExit}
              className="sticker-btn mt-5 cursor-pointer rounded-[10px] bg-[#ffe14d] px-5 py-2.5 text-sm font-bold text-[#101a2c]"
            >
              Return to BriefReady
            </button>
          </div>
        ) : (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
            className="grid gap-6"
          >
            <div
              className="sticker-card rounded-[16px] bg-white p-6 sm:p-8"
              style={{ ['--shadow-accent' as string]: '#ffe14d' }}
            >
              <div className="flex flex-wrap items-baseline justify-between gap-2 text-xs font-semibold text-[#526077]">
                <span>Shared client brief snapshot · Read-only</span>
                {snapshot.clientName && (
                  <span>Prepared for {snapshot.clientName}</span>
                )}
              </div>

              <h1 className="mt-2 text-3xl font-bold tracking-tight text-[#101a2c]">
                {snapshot.title}
              </h1>

              <p className="mt-2 text-lg font-bold text-[#101a2c] tabular-nums">
                {snapshot.score}% ready — {snapshot.verdict}
              </p>

              <div className="my-4 flex h-6 gap-1 rounded-full border-2 border-[#101a2c] bg-white p-1">
                <div
                  className="h-full rounded-full bg-[#7be8a4]"
                  style={{ flexGrow: snapshot.confirmedCount }}
                />
                <div
                  className="h-full rounded-full bg-[#ffe14d]"
                  style={{ flexGrow: snapshot.unclearCount }}
                />
                <div
                  className="h-full rounded-full bg-[#ff6b6b]"
                  style={{ flexGrow: snapshot.missingCount }}
                />
              </div>

              <div className="flex flex-wrap gap-5 text-sm font-medium tabular-nums">
                <span className="text-[#14532d]">
                  <strong>{snapshot.confirmedCount}</strong> confirmed
                </span>
                <span className="text-[#713f12]">
                  <strong>{snapshot.unclearCount}</strong> unclear
                </span>
                <span className="text-[#991b1b]">
                  <strong>{snapshot.missingCount}</strong> missing
                </span>
              </div>
            </div>

            <div
              className="sticker-card ruled-paper rounded-[16px] p-6 sm:p-8"
              style={{ ['--shadow-accent' as string]: '#4cc9f0' }}
            >
              <h2 className="text-lg font-bold text-[#101a2c]">
                Original client message
              </h2>
              <p className="mt-3 whitespace-pre-wrap font-[var(--font-serif)] text-[1.15rem] leading-[34px] text-[#101a2c]">
                {snapshot.originalText}
              </p>
            </div>

            <div
              className="sticker-card rounded-[16px] bg-white p-6 sm:p-8"
              style={{ ['--shadow-accent' as string]: '#a78bfa' }}
            >
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex gap-1 border-b-2 border-[#101a2c]">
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
                      className={`cursor-pointer whitespace-nowrap rounded-t-lg px-4 py-2 text-sm font-bold ${
                        tab === k
                          ? 'border-x-2 border-t-2 border-[#101a2c] bg-[#ffe14d] text-[#101a2c]'
                          : 'text-[#526077] hover:text-[#101a2c]'
                      }`}
                    >
                      {lbl}
                    </button>
                  ))}
                </div>

                <button
                  type="button"
                  onClick={handleDownloadMd}
                  className="sticker-btn inline-flex cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-[10px] bg-white px-4 py-2 text-xs font-bold text-[#101a2c] hover:bg-[#ffe14d]"
                >
                  <Download className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Export .md</span>
                </button>
              </div>

              <pre className="mt-4 max-h-[460px] overflow-auto whitespace-pre-wrap rounded-[10px] border-2 border-[#101a2c] bg-[#fbfcfe] p-4 font-[var(--font-mono)] text-sm leading-relaxed text-[#101a2c]">
                {currentDocText}
              </pre>
            </div>
          </motion.div>
        )}
      </main>
    </div>
  );
}
