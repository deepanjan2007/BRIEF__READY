import { useState } from 'react';
import { motion } from 'motion/react';
import {
  CheckCircle2,
  Cloud,
  ExternalLink,
  FolderOpen,
  Lock,
  LogIn,
  LogOut,
  Send,
  Share2,
  Trash2,
} from 'lucide-react';
import type { User } from 'firebase/auth';
import {
  createSharedBriefLink,
  deleteBriefFromCloud,
  updateBriefStatusInCloud,
  type SavedBriefRecord,
} from '../lib/briefService';
import type { UiStrings } from '../lib/i18n';
import { Reveal, StaggerGrid, StaggerItem } from './ScrollPrimitives';

interface SavedBriefsLibraryProps {
  user: User | null;
  authReady: boolean;
  briefs: SavedBriefRecord[];
  activeBriefId: string | null;
  t: UiStrings;
  onSignIn: () => Promise<void>;
  onSignOut: () => Promise<void>;
  onLoadBrief: (brief: SavedBriefRecord) => void;
  onOpenSharePreview: (shareId: string) => void;
  onNotify: (msg: string) => void;
}

export function SavedBriefsLibrary({
  user,
  authReady,
  briefs,
  activeBriefId,
  t,
  onSignIn,
  onSignOut,
  onLoadBrief,
  onOpenSharePreview,
  onNotify,
}: SavedBriefsLibraryProps) {
  const [busyId, setBusyId] = useState<string | null>(null);
  const [signingIn, setSigningIn] = useState(false);

  const handleSignInClick = async () => {
    setSigningIn(true);
    try {
      await onSignIn();
    } finally {
      setSigningIn(false);
    }
  };

  const handleShare = async (brief: SavedBriefRecord) => {
    setBusyId(brief.id);
    try {
      const shareId = await createSharedBriefLink(brief);
      const url = `${window.location.origin}${window.location.pathname}?share=${shareId}`;
      try {
        await navigator.clipboard.writeText(url);
        onNotify('Shareable client link copied to clipboard');
      } catch {
        onNotify('Share link created — opening client view');
      }
      onOpenSharePreview(shareId);
    } catch {
      onNotify('Could not create share link. Please try again.');
    } finally {
      setBusyId(null);
    }
  };

  const handleAdvanceStatus = async (
    brief: SavedBriefRecord,
    nextStatus: 'sent' | 'approved'
  ) => {
    setBusyId(brief.id);
    try {
      await updateBriefStatusInCloud(brief.id, nextStatus);
      onNotify(
        nextStatus === 'approved'
          ? 'Brief locked as client-approved'
          : 'Brief marked as sent to client'
      );
    } catch {
      onNotify('Could not update brief status.');
    } finally {
      setBusyId(null);
    }
  };

  const handleDelete = async (brief: SavedBriefRecord) => {
    setBusyId(brief.id);
    try {
      await deleteBriefFromCloud(brief.id);
      onNotify(`Deleted "${brief.title}"`);
    } catch {
      onNotify('Could not delete brief.');
    } finally {
      setBusyId(null);
    }
  };

  return (
    <section
      id="saved-briefs"
      className="mx-auto max-w-[1180px] scroll-mt-20 px-5 pb-20 sm:px-8"
    >
      <Reveal direction="up">
        <div className="sticker-card rounded-xl bg-white p-5 sm:p-7">
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 pb-5">
            <div>
              <p className="text-sm font-semibold text-[#1d4ed8]">
                {t.savedKicker}
              </p>
              <h2 className="mt-1 text-2xl font-bold tracking-tight text-slate-950">
                {t.savedTitle}
              </h2>
            </div>

            {authReady && user ? (
              <div className="flex flex-wrap items-center gap-3">
                <span className="text-sm text-slate-600">
                  Signed in as{' '}
                  <strong className="font-semibold text-slate-900">
                    {user.displayName || user.email}
                  </strong>
                </span>
                <button
                  type="button"
                  onClick={onSignOut}
                  className="inline-flex cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-50 hover:text-slate-950"
                >
                  <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{t.signOut}</span>
                </button>
              </div>
            ) : (
              <button
                type="button"
                disabled={!authReady || signingIn}
                onClick={handleSignInClick}
                className="inline-flex cursor-pointer items-center gap-2 whitespace-nowrap rounded-lg bg-[#0f172a] px-4 py-2.5 text-sm font-semibold text-white shadow-xs transition-colors hover:bg-[#1e293b] disabled:opacity-60"
              >
                <LogIn className="h-4 w-4" aria-hidden="true" />
                <span>{signingIn ? 'Signing in…' : t.signInGoogle}</span>
              </button>
            )}
          </div>

          {!authReady ? (
            <p className="py-10 text-center text-sm text-slate-500">
              Connecting to cloud workspace…
            </p>
          ) : !user ? (
            <div className="flex flex-col items-start justify-between gap-4 py-8 sm:flex-row sm:items-center">
              <div className="max-w-xl">
                <p className="text-base font-semibold text-slate-900">
                  Save briefs across devices and share read-only client links
                </p>
                <p className="mt-1 text-sm leading-relaxed text-slate-600">
                  Sign in with Google to persist your reviewed briefs in Cloud
                  Firestore, track draft → sent → approved sign-off status, and
                  generate instant client-facing review links.
                </p>
              </div>
              <Cloud
                className="hidden h-9 w-9 shrink-0 text-slate-400 sm:block"
                aria-hidden="true"
              />
            </div>
          ) : briefs.length === 0 ? (
            <div className="py-10 text-center">
              <p className="text-base font-semibold text-slate-900">
                No saved briefs yet
              </p>
              <p className="mt-1 text-sm text-slate-600">
                Analyze a client request above and click{' '}
                <strong className="font-semibold text-slate-900">
                  Save to cloud
                </strong>{' '}
                to store it here.
              </p>
            </div>
          ) : (
            <StaggerGrid
              stagger={0.05}
              className="mt-6 grid grid-cols-1 gap-4 md:grid-cols-2"
            >
              {briefs.map((brief) => {
                const isActive = activeBriefId === brief.id;
                const isBusy = busyId === brief.id;
                const isApproved = brief.status === 'approved';
                const statusText =
                  brief.status === 'approved'
                    ? 'Approved · Locked'
                    : brief.status === 'sent'
                      ? 'Sent to client'
                      : 'Draft';

                return (
                  <StaggerItem key={brief.id} yOffset={16}>
                    <motion.article
                      whileHover={{ y: -1 }}
                      transition={{ duration: 0.14 }}
                      className={`flex h-full flex-col justify-between rounded-xl border p-5 transition-colors ${
                        isActive
                          ? 'border-[#2563eb] bg-[#f8faff]'
                          : 'border-slate-200 bg-slate-50/50 hover:border-slate-300'
                      }`}
                    >
                      <div>
                        <div className="flex flex-wrap items-baseline justify-between gap-2 text-xs text-slate-500">
                          <span className="font-semibold text-slate-800 tabular-nums">
                            {brief.score}% ready · {statusText}
                          </span>
                          {brief.clientName && (
                            <span>Client: {brief.clientName}</span>
                          )}
                        </div>

                        <h3 className="mt-2 text-[1.05rem] font-semibold leading-snug text-slate-950">
                          {brief.title}
                        </h3>

                        <p className="mt-1.5 line-clamp-2 font-[var(--font-serif)] text-sm text-slate-600">
                          “{brief.originalText}”
                        </p>

                        <div className="mt-3 flex flex-wrap gap-3 text-xs font-medium tabular-nums">
                          <span className="text-emerald-700">
                            {brief.confirmedCount} confirmed
                          </span>
                          <span className="text-amber-700">
                            {brief.unclearCount} unclear
                          </span>
                          <span className="text-rose-700">
                            {brief.missingCount} missing
                          </span>
                        </div>
                      </div>

                      <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-slate-200 pt-3.5">
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => onLoadBrief(brief)}
                          className="inline-flex cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-lg bg-[#0f172a] px-3 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-[#1e293b]"
                        >
                          <FolderOpen className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>{isActive ? 'Loaded' : 'Open'}</span>
                        </button>

                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => handleShare(brief)}
                          className="inline-flex cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-800 transition-colors hover:bg-slate-50"
                        >
                          <Share2 className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Share link</span>
                        </button>

                        {brief.status === 'draft' && (
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => handleAdvanceStatus(brief, 'sent')}
                            className="inline-flex cursor-pointer items-center gap-1 whitespace-nowrap rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
                          >
                            <Send className="h-3 w-3" aria-hidden="true" />
                            <span>Mark sent</span>
                          </button>
                        )}

                        {!isApproved ? (
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() =>
                              handleAdvanceStatus(brief, 'approved')
                            }
                            className="inline-flex cursor-pointer items-center gap-1 whitespace-nowrap rounded-lg border border-emerald-200 bg-emerald-50 px-2.5 py-1.5 text-xs font-semibold text-emerald-800 hover:bg-emerald-100"
                          >
                            <CheckCircle2
                              className="h-3 w-3"
                              aria-hidden="true"
                            />
                            <span>Approve &amp; lock</span>
                          </button>
                        ) : (
                          <span className="inline-flex items-center gap-1 px-2 py-1 text-xs font-semibold text-emerald-700">
                            <Lock className="h-3 w-3" aria-hidden="true" />
                            <span>Signed off</span>
                          </span>
                        )}

                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => handleDelete(brief)}
                          aria-label={`Delete ${brief.title}`}
                          className="ml-auto inline-flex cursor-pointer items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-rose-700 hover:border-rose-300 hover:bg-rose-50"
                        >
                          <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                      </div>
                    </motion.article>
                  </StaggerItem>
                );
              })}
            </StaggerGrid>
          )}

          {user && briefs.length > 0 && (
            <p className="mt-4 flex items-center gap-1.5 text-xs text-slate-500">
              <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
              <span>
                Share links open a read-only client snapshot without exposing
                your account details.
              </span>
            </p>
          )}
        </div>
      </Reveal>
    </section>
  );
}
