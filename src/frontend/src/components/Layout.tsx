import { useAccess } from "@/hooks/useAccess";
import { useInternetIdentity } from "@caffeineai/core-infrastructure";
import { useQueryClient } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import type { ReactNode } from "react";

const NAV_LINK =
  "label-mono inline-flex min-h-11 items-center px-3 text-muted-foreground transition-smooth hover:text-accent focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring";

function AdminSignIn() {
  const { login, clear, isAuthenticated, isInitializing, isLoggingIn } =
    useInternetIdentity();
  const queryClient = useQueryClient();
  const busy = isInitializing || isLoggingIn;

  return (
    <button
      type="button"
      data-ocid="footer.admin_signin_button"
      disabled={busy}
      onClick={() => {
        if (isAuthenticated) {
          clear();
          queryClient.clear();
        } else {
          login();
        }
      }}
      className="label-mono inline-flex min-h-6 items-center text-[0.6rem] text-muted-foreground/70 underline-offset-4 transition-smooth hover:text-accent hover:underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring disabled:opacity-50"
    >
      {isLoggingIn ? "Signing in…" : isAuthenticated ? "Sign out" : "Admin"}
    </button>
  );
}

export default function Layout({ children }: { children: ReactNode }) {
  const access = useAccess();
  const year = new Date().getFullYear();

  return (
    <div className="flex min-h-dvh flex-col bg-background text-foreground">
      <header className="bg-card shadow-subtle">
        <div className="mx-auto flex max-w-3xl flex-wrap items-center justify-between gap-x-4 gap-y-2 px-4 py-3">
          <Link
            to="/"
            data-ocid="nav.home_link"
            className="chrome-text text-3xl tracking-tight focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring sm:text-4xl"
          >
            Roaring 80s
          </Link>
          {access.isAdmin && (
            <nav
              aria-label="Main"
              className="flex flex-wrap items-center gap-1"
            >
              <Link
                to="/admin"
                data-ocid="nav.admin_link"
                className={NAV_LINK}
                activeProps={{ className: `${NAV_LINK} text-accent` }}
              >
                Approvals
              </Link>
            </nav>
          )}
        </div>
        <div className="relative h-px overflow-hidden" aria-hidden="true">
          <div className="laser-line laser-sweep absolute inset-x-0 top-0" />
        </div>
      </header>

      <main className="relative flex-1">{children}</main>

      <footer className="bg-muted/40">
        <div className="rainbow-stripe h-0.5" aria-hidden="true" />
        <div className="mx-auto flex max-w-3xl flex-col items-center justify-between gap-1 px-4 py-4 text-center sm:flex-row">
          <p className="label-mono text-[0.65rem] text-muted-foreground">
            Press print. Roar.
          </p>
          <div className="flex flex-col items-center gap-1 sm:flex-row sm:gap-3">
            <p className="font-mono text-xs text-muted-foreground">
              © {year} · pictures by{" "}
              <a
                href="https://pollinations.ai"
                target="_blank"
                rel="noopener noreferrer"
                className="text-accent underline-offset-4 hover:underline"
              >
                Pollinations
              </a>{" "}
              · built with{" "}
              <a
                href="https://kiro.dev"
                target="_blank"
                rel="noopener noreferrer"
                className="text-accent underline-offset-4 hover:underline"
              >
                Kiro
              </a>
            </p>
            <AdminSignIn />
          </div>
        </div>
      </footer>
    </div>
  );
}
