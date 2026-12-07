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
        <div className="flex min-h-screen items-center justify-center bg-[#f2f4f8] p-6 text-[#101a2c]">
          <div className="sticker-card max-w-lg rounded-[16px] bg-white p-7">
            <h1 className="text-2xl font-bold tracking-tight">
              Something went wrong
            </h1>
            <p className="mt-2 text-sm leading-relaxed text-[#526077]">
              BriefReady ran into a cloud sync or rendering issue. You can reload
              to continue working safely.
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="sticker-btn mt-5 cursor-pointer rounded-[10px] bg-[#ffe14d] px-5 py-2.5 text-sm font-bold text-[#101a2c]"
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
