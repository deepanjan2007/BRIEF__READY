import { useCallback, useEffect, useRef, useState } from 'react';
import { AnimatePresence, MotionConfig, motion } from 'motion/react';
import { ArrowUp } from 'lucide-react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import { auth, signInWithGoogle, signOutUser } from './lib/firebase';
import {
  subscribeToUserBriefs,
  type SavedBriefRecord,
} from './lib/briefService';
import { ErrorBoundary } from './components/ErrorBoundary';
import { Navbar } from './components/Navbar';
import { HeroSection } from './components/HeroSection';
import { WorkflowShowcase } from './components/WorkflowShowcase';
import { BriefAnalyzer } from './components/BriefAnalyzer';
import { SavedBriefsLibrary } from './components/SavedBriefsLibrary';
import { SharedBriefView } from './components/SharedBriefView';
import { Reveal } from './components/ScrollPrimitives';

function readShareIdFromUrl(): string | null {
  if (typeof window === 'undefined') return null;
  const params = new URLSearchParams(window.location.search);
  const val = params.get('share');
  return val && /^[a-zA-Z0-9_-]{1,128}$/.test(val) ? val : null;
}

function BriefReadyApp() {
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [savedBriefs, setSavedBriefs] = useState<SavedBriefRecord[]>([]);
  const [activeBriefId, setActiveBriefId] = useState<string | null>(null);
  const [loadedBrief, setLoadedBrief] = useState<SavedBriefRecord | null>(null);
  const [sharePreviewId, setSharePreviewId] = useState<string | null>(() =>
    readShareIdFromUrl()
  );

  const [sampleSignal, setSampleSignal] = useState<{
    index: number;
    nonce: number;
  } | null>(null);
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const [showScrollTop, setShowScrollTop] = useState(false);
  const toastTimerRef = useRef<number | null>(null);

  const notify = useCallback((msg: string) => {
    setToastMsg(msg);
    if (toastTimerRef.current) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => {
      setToastMsg(null);
    }, 2600);
  }, []);

  // Firebase Auth listener
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (firebaseUser) => {
      setUser(firebaseUser);
      setAuthReady(true);
      if (!firebaseUser) {
        setSavedBriefs([]);
        setActiveBriefId(null);
      }
    });
    return unsubscribe;
  }, []);

  // Firestore real-time subscription for signed-in user's briefs
  const uid = user?.uid;
  useEffect(() => {
    if (!authReady || !uid) return;
    const unsubscribe = subscribeToUserBriefs(
      uid,
      (records) => {
        setSavedBriefs(records);
      },
      () => {
        notify('Could not sync saved briefs right now.');
      }
    );
    return unsubscribe;
  }, [authReady, uid, notify]);

  // Keep browser history in sync with ?share=<id>
  useEffect(() => {
    const onPopState = () => setSharePreviewId(readShareIdFromUrl());
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  useEffect(() => {
    const onScroll = () => setShowScrollTop(window.scrollY > 520);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) {
        window.clearTimeout(toastTimerRef.current);
      }
    };
  }, []);

  const handleSignIn = useCallback(async () => {
    try {
      await signInWithGoogle();
      notify('Signed in with Google');
    } catch {
      notify('Sign-in popup was closed or blocked');
    }
  }, [notify]);

  const handleSignOut = useCallback(async () => {
    try {
      await signOutUser();
      notify('Signed out');
    } catch {
      notify('Could not sign out');
    }
  }, [notify]);

  const scrollToApp = useCallback(() => {
    const el = document.getElementById('app');
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }, []);

  const handleLoadSample = useCallback((index = 0) => {
    setSampleSignal({ index, nonce: Date.now() });
  }, []);

  const handleLoadSavedBrief = useCallback(
    (brief: SavedBriefRecord) => {
      setLoadedBrief({ ...brief });
      setActiveBriefId(brief.id);
      notify(`Opened "${brief.title}"`);
    },
    [notify]
  );

  const handleOpenSharePreview = useCallback((shareId: string) => {
    setSharePreviewId(shareId);
    const url = new URL(window.location.href);
    url.searchParams.set('share', shareId);
    window.history.pushState({}, '', url.toString());
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const handleExitSharePreview = useCallback(() => {
    setSharePreviewId(null);
    const url = new URL(window.location.href);
    url.searchParams.delete('share');
    window.history.pushState({}, '', url.toString());
  }, []);

  if (sharePreviewId) {
    return (
      <MotionConfig reducedMotion="user">
        <SharedBriefView
          shareId={sharePreviewId}
          onExit={handleExitSharePreview}
          onNotify={notify}
        />
        <AnimatePresence>
          {toastMsg && (
            <motion.div
              key="toast-share"
              role="status"
              aria-live="polite"
              initial={{ opacity: 0, y: 40, scale: 0.95 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 28, scale: 0.95 }}
              transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
              className="fixed bottom-6 left-1/2 z-50 -translate-x-1/2 whitespace-nowrap rounded-[10px] border-2 border-[#101a2c] bg-[#ffe14d] px-5 py-2.5 text-sm font-bold text-[#101a2c] shadow-[4px_4px_0_#101a2c]"
            >
              {toastMsg}
            </motion.div>
          )}
        </AnimatePresence>
      </MotionConfig>
    );
  }

  return (
    <MotionConfig reducedMotion="user">
      <div className="flex min-h-screen flex-col">
        <Navbar onStartReview={scrollToApp} />

        <main className="flex-1">
          <HeroSection onTrySample={handleLoadSample} />
          <WorkflowShowcase onLoadSample={handleLoadSample} />
          <BriefAnalyzer
            user={user}
            onSignIn={handleSignIn}
            externalSampleSignal={sampleSignal}
            loadedBrief={loadedBrief}
            onActiveBriefChange={setActiveBriefId}
            onNotify={notify}
          />
          <SavedBriefsLibrary
            user={user}
            authReady={authReady}
            briefs={savedBriefs}
            activeBriefId={activeBriefId}
            onSignIn={handleSignIn}
            onSignOut={handleSignOut}
            onLoadBrief={handleLoadSavedBrief}
            onOpenSharePreview={handleOpenSharePreview}
            onNotify={notify}
          />
        </main>

        <footer className="border-t-2 border-[#101a2c] bg-[#101a2c] text-[#c9d2ec]">
          <Reveal
            direction="up"
            distance={18}
            className="mx-auto flex max-w-[1180px] flex-col items-center justify-between gap-4 px-5 py-9 text-center text-sm sm:flex-row sm:px-8 sm:text-left"
          >
            <div className="flex items-center gap-2.5">
              <span
                aria-hidden="true"
                className="grid h-7 w-7 place-items-center rounded-md border border-[#ffe14d] bg-[#ffe14d] text-xs font-extrabold text-[#101a2c]"
              >
                B
              </span>
              <span className="font-bold text-white">BriefReady</span>
              <span aria-hidden="true" className="text-[#526077]">
                ·
              </span>
              <span>Built by HALCYON OVERFLOW for the hackathon</span>
            </div>

            <p className="text-xs text-[#9fb0d6] sm:text-sm">
              Express API &amp; Cloud Firestore · Save and share verified briefs
              securely.
            </p>
          </Reveal>
        </footer>

        {/* Tactile Toast Notification */}
        <AnimatePresence>
          {toastMsg && (
            <motion.div
              key="toast"
              role="status"
              aria-live="polite"
              initial={{ opacity: 0, y: 40, scale: 0.95 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 28, scale: 0.95 }}
              transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
              className="fixed bottom-6 left-1/2 z-50 -translate-x-1/2 whitespace-nowrap rounded-[10px] border-2 border-[#101a2c] bg-[#ffe14d] px-5 py-2.5 text-sm font-bold text-[#101a2c] shadow-[4px_4px_0_#101a2c]"
            >
              {toastMsg}
            </motion.div>
          )}
        </AnimatePresence>

        {/* Scroll-to-top button appears smoothly after scrolling down */}
        <AnimatePresence>
          {showScrollTop && (
            <motion.button
              key="scroll-top"
              type="button"
              aria-label="Back to top"
              onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
              initial={{ opacity: 0, scale: 0.8, y: 16 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.8, y: 16 }}
              transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
              className="sticker-btn fixed bottom-6 right-5 z-40 grid h-11 w-11 cursor-pointer place-items-center rounded-full bg-white text-[#101a2c] hover:bg-[#ffe14d]"
            >
              <ArrowUp className="h-5 w-5" aria-hidden="true" />
            </motion.button>
          )}
        </AnimatePresence>
      </div>
    </MotionConfig>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <BriefReadyApp />
    </ErrorBoundary>
  );
}
