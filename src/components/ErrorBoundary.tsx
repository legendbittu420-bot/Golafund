import React from 'react';
import { RefreshCw, ShieldAlert } from 'lucide-react';
import { isChunkLoadError, performForceAppUpdate, triggerManualUpdateCheck } from '../utils/techGuard';

interface State {
  hasError: boolean;
  message: string;
  isStaleChunk: boolean;
}

export class ErrorBoundary extends React.Component<{ children: React.ReactNode }, State> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '', isStaleChunk: false };
  }

  static getDerivedStateFromError(error: Error): State {
    return {
      hasError: true,
      message: error.message || 'Unexpected application error',
      isStaleChunk: isChunkLoadError(error),
    };
  }

  componentDidCatch(error: Error) {
    if (isChunkLoadError(error)) {
      triggerManualUpdateCheck();
    }
  }

  render() {
    if (this.state.hasError) {
      return (
        <div
          className="min-h-screen flex items-center justify-center p-5"
          style={{ backgroundColor: 'var(--bg-canvas)', color: 'var(--text-primary)' }}
        >
          <div className="surface-card rounded-3xl p-6 sm:p-7 max-w-md w-full space-y-4 border-2 border-amber-400/60 shadow-2xl text-center">
            <div className="w-14 h-14 mx-auto rounded-2xl bg-[#0b2a66] text-amber-300 flex items-center justify-center border border-amber-400/50">
              <ShieldAlert className="w-7 h-7" />
            </div>
            <h2 className="font-display text-lg sm:text-xl font-extrabold">
              {this.state.isStaleChunk
                ? 'অ্যাপের নতুন ভার্সন এসেছে · Update Needed'
                : 'কিছু একটা সমস্যা হয়েছে · Something Went Wrong'}
            </h2>
            <p className="text-xs sm:text-sm text-theme-secondary leading-relaxed break-words">
              {this.state.isStaleChunk
                ? 'পুরনো ক্যাশ ফাইল থাকার কারণে পেজটি লোড হয়নি। নিচের বাটনে ক্লিক করে নতুন ভার্সন লোড করুন — আপনার ডেটা নিরাপদ থাকবে।'
                : this.state.message}
            </p>
            <div className="flex flex-col sm:flex-row gap-2.5 pt-1">
              <button
                type="button"
                onClick={() => void performForceAppUpdate()}
                className="flex-1 bg-[#0b2a66] hover:bg-[#153a8a] text-amber-200 border border-amber-400/60 px-4 py-2.5 rounded-xl text-xs sm:text-sm font-extrabold inline-flex items-center justify-center gap-2 cursor-pointer"
              >
                <RefreshCw className="w-4 h-4" />
                <span>ক্যাশ ক্লিয়ার ও আপডেট</span>
              </button>
              <button
                type="button"
                onClick={() => window.location.reload()}
                className="surface-alt px-4 py-2.5 rounded-xl text-xs sm:text-sm font-bold text-theme-primary cursor-pointer"
              >
                Reload
              </button>
            </div>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
