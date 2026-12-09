import { Component, ErrorInfo, ReactNode } from "react";
import { ShieldAlert } from "lucide-react";

interface State {
  hasError: boolean;
  message?: string;
}

export class ErrorBoundary extends Component<{ children: ReactNode }, State> {
  state: State = { hasError: false };

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, message: error.message };
  }

  componentDidCatch(error: Error, info: ErrorInfo): void {
    console.error("SmartPark UI error", error, info.componentStack);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="flex min-h-screen flex-col items-center justify-center gap-4 bg-ink px-6 text-center">
          <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-lime/10 text-lime">
            <ShieldAlert className="h-6 w-6" />
          </span>
          <h1 className="font-display text-2xl font-semibold text-chalk">Something went wrong</h1>
          <p className="max-w-md text-sm text-muted">
            The page hit an unexpected error. Reload to try again; if it persists, check the browser console.
          </p>
          <button
            onClick={() => window.location.assign("/dashboard")}
            className="rounded-xl bg-lime px-5 py-2.5 text-sm font-semibold text-black transition hover:bg-lime/85"
          >
            Reload dashboard
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}
