import React from 'react';
import { AlertTriangle, RotateCcw } from 'lucide-react';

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
    let readable = error.message || 'An unexpected application error occurred.';
    try {
      const parsed = JSON.parse(error.message) as { error?: string; operationType?: string; path?: string };
      if (parsed && typeof parsed.error === 'string') {
        readable = `Sync error (${parsed.operationType || 'write'} ${parsed.path || ''}): ${parsed.error}`;
      }
    } catch {
      // Plain error message
    }
    return { hasError: true, message: readable };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="flex min-h-[100dvh] items-center justify-center bg-[#231812] p-6 text-[#fff8f0]">
          <div className="max-w-md rounded-2xl border border-[#e3ceb8]/30 bg-[#2f2018] p-6 text-center shadow-2xl">
            <AlertTriangle className="mx-auto mb-3 h-9 w-9 text-[#f4b942]" />
            <h1 className="font-display text-lg font-bold">Motka &amp; Motki paused safely</h1>
            <p className="mt-2 text-xs leading-relaxed text-[#e8d5c0]">{this.state.message}</p>
            <button
              type="button"
              onClick={() => this.setState({ hasError: false, message: '' })}
              className="mt-5 inline-flex cursor-pointer items-center gap-2 rounded-xl bg-[#c8624d] px-4 py-2 text-xs font-bold text-white hover:bg-[#b55440]"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Resume World
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
