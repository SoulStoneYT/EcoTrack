import Link from "next/link";
import { AppShell } from "@/frontend/components";

export default function NotFound() {
  return (
    <AppShell>
      <div className="mx-auto flex max-w-[640px] flex-col items-center justify-center px-4 py-20 text-center">
        <span className="font-mono text-sm font-bold text-text-link">404</span>
        <h1 className="mt-2 font-display text-3xl font-bold text-text-primary">
          Page not found
        </h1>
        <p className="mt-2 text-base text-text-secondary">
          The water body or report you are looking for could not be found.
        </p>
        <div className="mt-6 flex flex-wrap gap-3">
          <Link
            href="/"
            className="inline-flex h-[42px] items-center justify-center rounded-lg bg-bg-brand px-5 text-sm font-medium text-text-on-brand hover:bg-bg-brand-strong transition-colors"
          >
            Back to Home
          </Link>
          <Link
            href="/explore"
            className="inline-flex h-[42px] items-center justify-center rounded-lg border border-text-primary px-5 text-sm font-medium text-text-primary hover:bg-text-primary/5 transition-colors"
          >
            Explore map
          </Link>
        </div>
      </div>
    </AppShell>
  );
}
