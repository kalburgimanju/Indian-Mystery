import React, { Component, ReactNode } from "react";

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends Component<Props, State> {
  constructor(props: Props) {
    super(props);
    this.state = { hasError: false, message: "" };
  }

  static getDerivedStateFromError(error: Error): State {
    let readable = error.message;
    try {
      const parsed = JSON.parse(error.message) as { error?: string; operationType?: string; path?: string };
      if (parsed.error) {
        readable = `${parsed.error} (${parsed.operationType || "operation"} on ${parsed.path || "resource"})`;
      }
    } catch {
      // keep raw message
    }
    return { hasError: true, message: readable };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#F8F9FA] flex items-center justify-center p-6">
          <div className="max-w-lg w-full bg-white border border-[#E2E4E9] rounded-xl p-8">
            <p className="text-xs font-mono text-[#DC2626] mb-2">Application Error</p>
            <h2 className="text-xl font-semibold text-[#111318] mb-3">
              Something interrupted this workspace
            </h2>
            <p className="text-sm text-[#4A505C] leading-relaxed mb-6 break-words">
              {this.state.message}
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="px-4 py-2 text-sm font-medium bg-[#111318] text-white rounded-lg hover:bg-[#272B35] transition-colors"
            >
              Reload Indian Mystery
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
