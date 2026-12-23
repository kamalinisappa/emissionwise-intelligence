import type { ReactNode } from "react";

import { cn } from "@/lib/utils";

/** A white card with a heading. Used for every section on every page. */
export function Panel({
  title,
  description,
  action,
  className,
  children,
}: {
  title?: string;
  description?: string;
  action?: ReactNode;
  className?: string;
  children: ReactNode;
}) {
  return (
    <section className={cn("rounded-lg border bg-card p-5", className)}>
      {(title || action) && (
        <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0">
            {title && <h2 className="text-base font-semibold text-foreground">{title}</h2>}
            {description && <p className="mt-1 text-sm text-muted-foreground">{description}</p>}
          </div>
          {action}
        </div>
      )}
      {children}
    </section>
  );
}

/** A small card showing one headline number. */
export function StatCard({
  label,
  value,
  unit,
  hint,
}: {
  label: string;
  value: string;
  unit?: string;
  hint?: string;
}) {
  return (
    <div className="rounded-lg border bg-card p-4">
      <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">{label}</p>
      <p className="mt-2 text-2xl font-semibold text-foreground">
        {value}
        {unit && <span className="ml-1.5 text-sm font-normal text-muted-foreground">{unit}</span>}
      </p>
      {hint && <p className="mt-1 text-xs text-muted-foreground">{hint}</p>}
    </div>
  );
}

/** A quiet information box for explanations and cautions. */
export function Note({ children, tone = "info" }: { children: ReactNode; tone?: "info" | "caution" }) {
  return (
    <div
      className={cn(
        "rounded-md border px-4 py-3 text-sm leading-relaxed",
        tone === "caution"
          ? "border-notice-border bg-notice text-notice-foreground"
          : "border-primary/20 bg-accent text-accent-foreground",
      )}
    >
      {children}
    </div>
  );
}

/** Shown when a page has nothing to work with. */
export function EmptyState({ message }: { message: string }) {
  return (
    <div className="rounded-lg border border-dashed bg-card p-8 text-center text-sm text-muted-foreground">
      {message}
    </div>
  );
}
