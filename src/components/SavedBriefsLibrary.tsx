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
import { Reveal, StaggerGrid, StaggerItem } from './ScrollPrimitives';

interface SavedBriefsLibraryProps {
  user: User | null;
  authReady: boolean;
  briefs: SavedBriefRecord[];
  activeBriefId: string | null;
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
        <div
          className="sticker-card rounded-[16px] bg-white p-5 sm:p-7"
          style={{ ['--shadow-accent' as string]: '#4cc9f0' }}
        >
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#d4dce8] pb-5">
            <div>
              <p className="text-sm font-semibold text-[#2447f5]">
                04. Cloud workspace &amp; shareable client links
              </p>
              <h2 className="mt-1 text-2xl font-bold tracking-tight text-[#101a2c]">
                <span
                  className="heading-mark"
                  style={{ ['--mark-color' as string]: '#4cc9f0' }}
                >
                  Saved briefs library
                </span>
              </h2>
            </div>

            {authReady && user ? (
              <div className="flex flex-wrap items-center gap-3">
                <span className="text-sm font-medium text-[#526077]">
                  Signed in as{' '}
                  <strong className="text-[#101a2c]">
                    {user.displayName || user.email}
                  </strong>
                </span>
                <button
                  type="button"
                  onClick={onSignOut}
                  className="sticker-btn inline-flex cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-[10px] bg-white px-3.5 py-2 text-xs font-bold text-[#101a2c] hover:bg-[#ffe14d]"
                >
                  <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Sign out</span>
                </button>
              </div>
            ) : (
              <button
                type="button"
                disabled={!authReady || signingIn}
                onClick={handleSignInClick}
                className="sticker-btn inline-flex cursor-pointer items-center gap-2 whitespace-nowrap rounded-[10px] bg-[#2447f5] px-5 py-2.5 text-sm font-bold text-white hover:bg-[#1a37c9] disabled:opacity-60"
              >
                <LogIn className="h-4 w-4" aria-hidden="true" />
                <span>{signingIn ? 'Signing in…' : 'Sign in with Google'}</span>
              </button>
            )}
          </div>

          {!authReady ? (
            <p className="py-10 text-center text-sm text-[#526077]">
              Connecting to cloud workspace…
            </p>
          ) : !user ? (
            <div className="flex flex-col items-start justify-between gap-4 py-8 sm:flex-row sm:items-center">
              <div className="max-w-xl">
                <p className="text-base font-bold text-[#101a2c]">
                  Save briefs across devices and share read-only client links
                </p>
                <p className="mt-1 text-sm leading-relaxed text-[#526077]">
                  Sign in with Google to persist your reviewed briefs in Cloud
                  Firestore, track draft → sent → approved sign-off status, and
                  generate instant client-facing review links.
                </p>
              </div>
              <Cloud
                className="hidden h-10 w-10 shrink-0 text-[#2447f5] sm:block"
                aria-hidden="true"
              />
            </div>
          ) : briefs.length === 0 ? (
            <div className="py-10 text-center">
              <p className="text-base font-bold text-[#101a2c]">
                No saved briefs yet
              </p>
              <p className="mt-1 text-sm text-[#526077]">
                Analyze a client request above and click{' '}
                <strong className="text-[#101a2c]">Save to cloud</strong> to
                store it here.
              </p>
            </div>
          ) : (
            <StaggerGrid
              stagger={0.06}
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
                  <StaggerItem key={brief.id} yOffset={18}>
                    <motion.article
                      whileHover={{ y: -2 }}
                      transition={{ duration: 0.16 }}
                      className={`flex h-full flex-col justify-between rounded-[14px] border-2 border-[#101a2c] p-5 ${
                        isActive
                          ? 'bg-[#fffdf0] shadow-[5px_5px_0_#2447f5]'
                          : 'bg-[#fbfcfe] shadow-[4px_4px_0_#101a2c]'
                      }`}
                    >
                      <div>
                        <div className="flex flex-wrap items-baseline justify-between gap-2 text-xs text-[#526077]">
                          <span className="font-bold text-[#101a2c] tabular-nums">
                            {brief.score}% ready · {statusText}
                          </span>
                          {brief.clientName && (
                            <span>Client: {brief.clientName}</span>
                          )}
                        </div>

                        <h3 className="mt-2 text-lg font-bold leading-snug text-[#101a2c]">
                          {brief.title}
                        </h3>

                        <p className="mt-1.5 line-clamp-2 font-[var(--font-serif)] text-sm text-[#526077]">
                          “{brief.originalText}”
                        </p>

                        <div className="mt-3 flex flex-wrap gap-3 text-xs font-medium tabular-nums">
                          <span className="text-[#14532d]">
                            {brief.confirmedCount} confirmed
                          </span>
                          <span className="text-[#713f12]">
                            {brief.unclearCount} unclear
                          </span>
                          <span className="text-[#991b1b]">
                            {brief.missingCount} missing
                          </span>
                        </div>
                      </div>

                      <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-[#d4dce8] pt-3.5">
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => onLoadBrief(brief)}
                          className="inline-flex cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-lg border-2 border-[#101a2c] bg-[#ffe14d] px-3 py-1.5 text-xs font-bold text-[#101a2c] hover:bg-[#ffd619]"
                        >
                          <FolderOpen className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>{isActive ? 'Loaded' : 'Open'}</span>
                        </button>

                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => handleShare(brief)}
                          className="inline-flex cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-lg border-2 border-[#101a2c] bg-white px-3 py-1.5 text-xs font-bold text-[#101a2c] hover:bg-[#4cc9f0]"
                        >
                          <Share2 className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Share link</span>
                        </button>

                        {brief.status === 'draft' && (
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => handleAdvanceStatus(brief, 'sent')}
                            className="inline-flex cursor-pointer items-center gap-1 whitespace-nowrap rounded-lg border border-[#101a2c] bg-white px-2.5 py-1.5 text-xs font-semibold text-[#101a2c] hover:bg-[#f2f4f8]"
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
                            className="inline-flex cursor-pointer items-center gap-1 whitespace-nowrap rounded-lg border border-[#101a2c] bg-[#e9fbee] px-2.5 py-1.5 text-xs font-semibold text-[#14532d] hover:bg-[#7be8a4]"
                          >
                            <CheckCircle2
                              className="h-3 w-3"
                              aria-hidden="true"
                            />
                            <span>Approve &amp; lock</span>
                          </button>
                        ) : (
                          <span className="inline-flex items-center gap-1 px-2 py-1 text-xs font-semibold text-[#14532d]">
                            <Lock className="h-3 w-3" aria-hidden="true" />
                            <span>Signed off</span>
                          </span>
                        )}

                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => handleDelete(brief)}
                          aria-label={`Delete ${brief.title}`}
                          className="ml-auto inline-flex cursor-pointer items-center gap-1 rounded-lg border border-[#d4dce8] bg-white px-2.5 py-1.5 text-xs font-semibold text-[#991b1b] hover:border-[#991b1b] hover:bg-[#ffe6e6]"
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
            <p className="mt-4 flex items-center gap-1.5 text-xs text-[#526077]">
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
