import Link from "next/link";
import { Logo } from "@/components/layout/logo";
import { accountsEnabled } from "@/services";

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="relative flex min-h-dvh flex-col">
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(60%_50%_at_50%_0%,color-mix(in_srgb,var(--primary)_12%,transparent),transparent)]"
      />
      <header className="mx-auto flex w-full max-w-7xl items-center justify-between px-4 py-5 sm:px-6 lg:px-8">
        <Logo />
        <Link href="/" className="text-sm font-medium text-muted-foreground hover:text-foreground">Back to home</Link>
      </header>
      <main id="main" className="flex flex-1 items-start justify-center px-4 pb-16 pt-6 sm:items-center sm:pt-0">
        <div className="w-full max-w-md">
          {!accountsEnabled && (
            <p className="mb-4 rounded-md border border-dashed border-border bg-surface px-4 py-2.5 text-center text-xs text-muted-foreground">
              Preview mode: accounts aren&apos;t live yet, so sign-in and sign-up can&apos;t be completed.
            </p>
          )}
          {children}
        </div>
      </main>
    </div>
  );
}
