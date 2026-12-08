import { useCallback, useEffect, useRef, useState } from 'react';
import { AnimatePresence, MotionConfig, motion } from 'motion/react';
import { ArrowUp } from 'lucide-react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import { auth, signInWithGoogle, signOutUser } from './lib/firebase';
import {
  subscribeToPublicReviews,
  subscribeToUserBriefs,
  type PublicReviewRecord,
  type SavedBriefRecord,
} from './lib/briefService';
import {
  LANGUAGES,
  TRANSLATIONS,
  type LangCode,
} from './lib/i18n';
import { ErrorBoundary } from './components/ErrorBoundary';
import { Navbar } from './components/Navbar';
import { HeroSection } from './components/HeroSection';
import { WorkflowShowcase } from './components/WorkflowShowcase';
import { BriefAnalyzer } from './components/BriefAnalyzer';
import { SavedBriefsLibrary } from './components/SavedBriefsLibrary';
import { PublicReviewsSection } from './components/PublicReviewsSection';
import { SharedBriefView } from './components/SharedBriefView';
import { Reveal } from './components/ScrollPrimitives';

function readShareIdFromUrl(): string | null {
  if (typeof window === 'undefined') return null;
  const params = new URLSearchParams(window.location.search);
  const val = params.get('share');
  return val && /^[a-zA-Z0-9_-]{1,128}$/.test(val) ? val : null;
}

function readInitialLanguage(): LangCode {
  if (typeof window === 'undefined') return 'en';
  try {
    const saved = window.localStorage.getItem('briefready_lang');
    if (saved && LANGUAGES.some((l) => l.code === saved)) {
      return saved as LangCode;
    }
  } catch {
    // ignore storage restrictions
  }
  return 'en';
}

function BriefReadyApp() {
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [lang, setLang] = useState<LangCode>(() => readInitialLanguage());
  const [savedBriefs, setSavedBriefs] = useState<SavedBriefRecord[]>([]);
  const [publicReviews, setPublicReviews] = useState<PublicReviewRecord[]>([]);
  const [activeBriefId, setActiveBriefId] = useState<string | null>(null);
  const [loadedBrief, setLoadedBrief] = useState<SavedBriefRecord | null>(null);
  const [sharePreviewId, setSharePreviewId] = useState<string | null>(() =>
    readShareIdFromUrl()
  );

  const t = TRANSLATIONS[lang];

  const [sampleSignal, setSampleSignal] = useState<{
    index: number;
    nonce: number;
  } | null>(null);
  const [autoDemoSignal, setAutoDemoSignal] = useState<{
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

  // Firestore real-time subscription for public community reviews
  useEffect(() => {
    const unsubscribe = subscribeToPublicReviews(
      (records) => {
        setPublicReviews(records);
      },
      () => {
        // Silent degrade if offline; user can still use analyzer
      }
    );
    return unsubscribe;
  }, []);

  const handleLangChange = useCallback(
    (nextLang: LangCode) => {
      setLang(nextLang);
      try {
        window.localStorage.setItem('briefready_lang', nextLang);
      } catch {
        // ignore storage errors
      }
      const match = LANGUAGES.find((l) => l.code === nextLang);
      if (match) {
        notify(`Language switched to ${match.nativeLabel}`);
      }
    },
    [notify]
  );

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

  const handleWatchAutoDemo = useCallback(() => {
    setAutoDemoSignal({ nonce: Date.now() });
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
              initial={{ opacity: 0, y: 32, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 24, scale: 0.96 }}
              transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
              className="fixed bottom-6 left-1/2 z-50 -translate-x-1/2 whitespace-nowrap rounded-lg border border-slate-700 bg-[#0f172a] px-4 py-2.5 text-sm font-medium text-white shadow-lg"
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
        <Navbar onStartReview={scrollToApp} t={t} />

        <main className="flex-1">
          <HeroSection
            onTrySample={handleLoadSample}
            onWatchAutoDemo={handleWatchAutoDemo}
            lang={lang}
            onLangChange={handleLangChange}
            t={t}
          />
          <WorkflowShowcase
            onLoadSample={handleLoadSample}
            onWatchAutoDemo={handleWatchAutoDemo}
            watchDemoLabel={t.watchAutoDemo}
          />
          <BriefAnalyzer
            user={user}
            lang={lang}
            onLangChange={handleLangChange}
            t={t}
            onSignIn={handleSignIn}
            externalSampleSignal={sampleSignal}
            autoDemoSignal={autoDemoSignal}
            loadedBrief={loadedBrief}
            onActiveBriefChange={setActiveBriefId}
            onNotify={notify}
          />
          <SavedBriefsLibrary
            user={user}
            authReady={authReady}
            briefs={savedBriefs}
            activeBriefId={activeBriefId}
            t={t}
            onSignIn={handleSignIn}
            onSignOut={handleSignOut}
            onLoadBrief={handleLoadSavedBrief}
            onOpenSharePreview={handleOpenSharePreview}
            onNotify={notify}
          />
          <PublicReviewsSection
            user={user}
            authReady={authReady}
            reviews={publicReviews}
            t={t}
            onSignIn={handleSignIn}
            onNotify={notify}
          />
        </main>

        <footer className="border-t border-slate-200 bg-white text-slate-600">
          <Reveal
            direction="up"
            distance={14}
            className="mx-auto flex max-w-[1180px] flex-col items-center justify-between gap-4 px-5 py-8 text-center text-sm sm:flex-row sm:px-8 sm:text-left"
          >
            <div className="flex items-center gap-2.5">
              <span
                aria-hidden="true"
                className="grid h-7 w-7 place-items-center rounded-md bg-[#0f172a] text-xs font-bold text-white"
              >
                B
              </span>
              <span className="font-semibold text-slate-950">BriefReady</span>
              <span aria-hidden="true" className="text-slate-300">
                ·
              </span>
              <span className="text-slate-600">
                Built by HALCYON OVERFLOW
              </span>
            </div>

            <p className="text-xs text-slate-500 sm:text-sm">
              Structured client brief verification, OCR extraction &amp; cloud
              sign-off links.
            </p>
          </Reveal>
        </footer>

        {/* Refined Toast Notification */}
        <AnimatePresence>
          {toastMsg && (
            <motion.div
              key="toast"
              role="status"
              aria-live="polite"
              initial={{ opacity: 0, y: 32, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 24, scale: 0.96 }}
              transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
              className="fixed bottom-6 left-1/2 z-50 -translate-x-1/2 whitespace-nowrap rounded-lg border border-slate-700 bg-[#0f172a] px-4 py-2.5 text-sm font-medium text-white shadow-lg"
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
              initial={{ opacity: 0, scale: 0.85, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.85, y: 12 }}
              transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
              className="fixed bottom-6 right-5 z-40 grid h-10 w-10 cursor-pointer place-items-center rounded-full border border-slate-200 bg-white text-slate-700 shadow-md transition-colors hover:bg-slate-50 hover:text-slate-950"
            >
              <ArrowUp className="h-4 w-4" aria-hidden="true" />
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
