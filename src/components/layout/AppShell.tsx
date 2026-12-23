import type { ReactNode } from "react";

import { SidebarProvider, SidebarTrigger } from "@/components/ui/sidebar";
import { PROTOTYPE_NOTICE } from "@/lib/emission/constants";

import { AppSidebar } from "./AppSidebar";

/** Page frame: sidebar, top bar with the ACT 2K26 label, and the prototype notice. */
export function AppShell({ children }: { children: ReactNode }) {
  return (
    <SidebarProvider>
      <div className="flex min-h-screen w-full bg-background">
        <AppSidebar />
        <div className="flex min-w-0 flex-1 flex-col">
          <header className="sticky top-0 z-20 flex h-14 items-center gap-3 border-b bg-card px-4">
            <SidebarTrigger aria-label="Toggle navigation" />
            <p className="min-w-0 flex-1 truncate text-sm font-medium text-muted-foreground">
              Industrial emission prediction and decision support
            </p>
            <span className="shrink-0 rounded-md border border-primary/30 bg-accent px-2.5 py-1 text-xs font-semibold tracking-wide text-primary">
              ACT 2K26
            </span>
          </header>
          <div
            role="note"
            className="border-b border-notice-border bg-notice px-4 py-2 text-xs leading-relaxed text-notice-foreground sm:text-sm"
          >
            {PROTOTYPE_NOTICE}
          </div>
          <main className="flex-1 px-4 py-6 sm:px-6 lg:px-8">
            <div className="mx-auto w-full max-w-7xl space-y-6">{children}</div>
          </main>
        </div>
      </div>
    </SidebarProvider>
  );
}
