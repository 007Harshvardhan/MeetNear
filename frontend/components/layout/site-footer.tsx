import { Smartphone } from "lucide-react";
import Link from "next/link";
import { site } from "@/lib/config";
import { Container } from "./container";
import { Logo } from "./logo";
import { footerNav } from "./nav-links";

function InstagramIcon() {
  return (
    <svg viewBox="0 0 24 24" className="size-4" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
      <rect x="3" y="3" width="18" height="18" rx="5" />
      <circle cx="12" cy="12" r="4" />
      <circle cx="17.5" cy="6.5" r="1" fill="currentColor" stroke="none" />
    </svg>
  );
}
function XIcon() {
  return (
    <svg viewBox="0 0 24 24" className="size-4" fill="currentColor" aria-hidden>
      <path d="M17.75 3h3.07l-6.7 7.66L22 21h-6.17l-4.83-6.32L5.47 21H2.4l7.17-8.2L2 3h6.33l4.37 5.77L17.75 3Zm-1.08 16.2h1.7L7.4 4.73H5.58L16.67 19.2Z" />
    </svg>
  );
}
function LinkedInIcon() {
  return (
    <svg viewBox="0 0 24 24" className="size-4" fill="currentColor" aria-hidden>
      <path d="M4.98 3.5a2.5 2.5 0 1 1 0 5 2.5 2.5 0 0 1 0-5ZM3 9.75h4v11H3v-11Zm7 0h3.8v1.5h.06c.53-1 1.83-2.05 3.77-2.05 4.03 0 4.77 2.65 4.77 6.1v5.45h-4v-4.83c0-1.15-.02-2.63-1.6-2.63-1.6 0-1.85 1.25-1.85 2.55v4.91h-4v-11Z" />
    </svg>
  );
}

// Social handles are placeholders until the brand accounts exist; links point to the contact page meanwhile.
const socials = [
  { label: "Instagram", Icon: InstagramIcon },
  { label: "X (Twitter)", Icon: XIcon },
  { label: "LinkedIn", Icon: LinkedInIcon },
];

export function SiteFooter() {
  return (
    <footer className="border-t border-border bg-surface">
      <Container className="py-14">
        <div className="grid gap-10 md:grid-cols-12">
          <div className="md:col-span-4">
            <Logo />
            <p className="mt-4 max-w-xs text-sm text-muted-foreground">{site.tagline}</p>
            <ul className="mt-6 flex gap-2" aria-label="Social links">
              {socials.map(({ label, Icon }) => (
                <li key={label}>
                  <Link
                    href="/contact"
                    aria-label={`${label} (coming soon)`}
                    className="flex size-9 items-center justify-center rounded-full border border-border text-muted-foreground transition-colors hover:border-primary hover:text-primary"
                  >
                    <Icon />
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {Object.entries(footerNav).map(([group, links]) => (
            <div key={group} className="md:col-span-2">
              <h3 className="font-sans text-sm font-semibold tracking-normal text-foreground">{group}</h3>
              <ul className="mt-4 space-y-3">
                {links.map((l) => (
                  <li key={l.href}>
                    <Link href={l.href} className="text-sm text-muted-foreground transition-colors hover:text-foreground">
                      {l.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}

          <div className="md:col-span-2">
            <div className="rounded-lg border border-dashed border-border p-4">
              <Smartphone className="size-5 text-primary" aria-hidden />
              <p className="mt-2 text-sm font-semibold">App coming soon</p>
              <p className="mt-1 text-xs text-muted-foreground">Android and iOS apps are on the way.</p>
            </div>
          </div>
        </div>

        <div className="mt-12 flex flex-col gap-2 border-t border-border pt-6 text-xs text-muted-foreground sm:flex-row sm:justify-between">
          <p>© {new Date().getFullYear()} MeetNear. Made in India.</p>
          <p>Meet in public places. Look out for each other.</p>
        </div>
      </Container>
    </footer>
  );
}
