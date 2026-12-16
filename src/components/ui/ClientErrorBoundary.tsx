"use client";

import React from "react";
import { AlertTriangle, RotateCcw, Home } from "lucide-react";
import { Button } from "./Button";

interface ClientErrorBoundaryProps {
  children: React.ReactNode;
  fallbackTitle?: string;
  fallbackDescription?: string;
}

interface ClientErrorBoundaryState {
  hasError: boolean;
}

export class ClientErrorBoundary extends React.Component<
  ClientErrorBoundaryProps,
  ClientErrorBoundaryState
> {
  constructor(props: ClientErrorBoundaryProps) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError(): ClientErrorBoundaryState {
    return { hasError: true };
  }

  componentDidCatch(error: Error) {
    if (process.env.NODE_ENV !== "production") {
      console.error("ClientErrorBoundary caught:", error);
    }
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="mx-auto my-8 max-w-md px-4">
          <div
            role="alert"
            className="flex flex-col items-center justify-center rounded-2xl border border-danger/30 bg-card px-6 py-10 text-center shadow-[var(--shadow-sm)]"
          >
            <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-danger/15 text-danger">
              <AlertTriangle className="h-6 w-6" />
            </div>
            <h2 className="text-base font-bold text-ink">
              {this.props.fallbackTitle || "Something went wrong"}
            </h2>
            <p className="mt-1 text-sm text-muted">
              {this.props.fallbackDescription ||
                "This section hit an unexpected error. Your session is safe."}
            </p>
            <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => this.setState({ hasError: false })}
              >
                <RotateCcw className="h-4 w-4" />
                Try again
              </Button>
              <Button
                variant="primary"
                size="sm"
                onClick={() => {
                  window.location.href = "/home";
                }}
              >
                <Home className="h-4 w-4" />
                Go Home
              </Button>
            </div>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
