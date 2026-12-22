import Link from "next/link";
import type { ReactNode } from "react";

import { Button } from "@/components/ui/button";

export default function AppLayout({ children }: Readonly<{ children: ReactNode }>) {
  return (
    <div className="flex min-h-dvh flex-col">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:absolute focus:top-2 focus:left-2 focus:rounded-lg focus:bg-background focus:px-4 focus:py-2"
      >
        Skip to content
      </a>
      <header className="border-b">
        <div className="mx-auto flex w-full max-w-5xl flex-wrap items-center gap-x-6 gap-y-2 px-4 py-3">
          <span className="font-semibold">Feast Planner</span>
          <nav aria-label="Primary" className="order-last w-full sm:order-none sm:w-auto">
            <ul className="flex flex-wrap gap-1">
              <li>
                {/* ponytail: aria-current is fixed while there is one route; derive it from the pathname with the second. */}
                <Link
                  href="/"
                  aria-current="page"
                  className="inline-flex h-11 items-center rounded-lg bg-muted px-3 text-sm font-medium"
                >
                  Dashboard
                </Link>
              </li>
            </ul>
          </nav>
          {/* Placeholder: issue #7 wires logout. */}
          <Button type="button" variant="outline" className="ml-auto h-11 border-input px-4">
            Log out
          </Button>
        </div>
      </header>
      <main id="main-content" tabIndex={-1} className="mx-auto w-full max-w-5xl flex-1 px-4 py-8">
        {children}
      </main>
    </div>
  );
}
