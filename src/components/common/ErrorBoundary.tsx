import React from 'react';

type ErrorBoundaryState = {
  hasError: boolean;
};

/**
 * Top-level React error boundary.
 * Catches unexpected runtime rendering errors and renders a friendly recovery screen.
 */
export class ErrorBoundary extends React.Component<React.PropsWithChildren, ErrorBoundaryState> {
  state: ErrorBoundaryState = { hasError: false };

  static getDerivedStateFromError(): ErrorBoundaryState {
    return { hasError: true };
  }

  componentDidCatch(error: Error, info: React.ErrorInfo) {
    console.error('Uloko frontend error:', error, info);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center bg-brand-bg-primary px-4">
          <div className="max-w-md text-center space-y-4">
            <h1 className="font-serif font-bold text-2xl text-brand-text-primary">Something went wrong</h1>
            <p className="text-sm text-brand-text-secondary">
              Please reload the page. If the problem continues, contact Uloko support.
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="px-4 py-2.5 rounded-brand bg-brand-text-primary text-brand-bg-surface text-sm font-semibold"
            >
              Reload page
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
