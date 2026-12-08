import React from 'react';

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      message: error?.message || 'An unexpected error occurred.',
    };
  }

  componentDidCatch(error: Error) {
    console.error('BriefReady ErrorBoundary caught:', error);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="flex min-h-screen items-center justify-center bg-[#f8f9fb] p-6 text-slate-900">
          <div className="sticker-card max-w-lg rounded-xl bg-white p-7">
            <h1 className="text-xl font-bold tracking-tight text-slate-950">
              Something went wrong
            </h1>
            <p className="mt-2 text-sm leading-relaxed text-slate-600">
              BriefReady ran into a cloud sync or rendering issue. You can reload
              to continue working safely.
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="mt-5 cursor-pointer rounded-lg bg-slate-900 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-slate-800"
            >
              Reload BriefReady
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
