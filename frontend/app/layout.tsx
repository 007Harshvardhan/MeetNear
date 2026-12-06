import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import { config, site } from "@/lib/config";
import "@/styles/globals.css";
import { Providers } from "./providers";

// Self-hosted (app/fonts) so builds never depend on reaching Google Fonts.
// Each font is split into latin + latin-ext files; the CSS variables chain both so ₹ and accented
// characters still use the brand fonts.
const interLatin = localFont({ src: "./fonts/inter-latin-wght-normal.woff2", weight: "100 900", variable: "--font-inter-latin", display: "swap" });
const interExt = localFont({ src: "./fonts/inter-latin-ext-wght-normal.woff2", weight: "100 900", variable: "--font-inter-ext", display: "swap", preload: false });
const jakartaLatin = localFont({
  src: [
    { path: "./fonts/plus-jakarta-sans-latin-600-normal.woff2", weight: "600", style: "normal" },
    { path: "./fonts/plus-jakarta-sans-latin-700-normal.woff2", weight: "700", style: "normal" },
    { path: "./fonts/plus-jakarta-sans-latin-800-normal.woff2", weight: "800", style: "normal" },
  ],
  variable: "--font-jakarta-latin",
  display: "swap",
});
const jakartaExt = localFont({
  src: [
    { path: "./fonts/plus-jakarta-sans-latin-ext-600-normal.woff2", weight: "600", style: "normal" },
    { path: "./fonts/plus-jakarta-sans-latin-ext-700-normal.woff2", weight: "700", style: "normal" },
    { path: "./fonts/plus-jakarta-sans-latin-ext-800-normal.woff2", weight: "800", style: "normal" },
  ],
  variable: "--font-jakarta-ext",
  display: "swap",
  preload: false,
});

export const metadata: Metadata = {
  metadataBase: new URL(config.siteUrl),
  title: { default: `${site.name} — ${site.tagline}`, template: `%s · ${site.name}` },
  description: site.description,
  applicationName: site.name,
  openGraph: {
    type: "website",
    siteName: site.name,
    locale: "en_IN",
    title: `${site.name} — ${site.tagline}`,
    description: site.description,
  },
  twitter: { card: "summary_large_image" },
  alternates: { canonical: "/" },
  // Previews and demo deployments must not appear in search results.
  ...(config.allowIndexing ? {} : { robots: { index: false, follow: false } }),
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#F8FAFC" },
    { media: "(prefers-color-scheme: dark)", color: "#0B1120" },
  ],
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en-IN" suppressHydrationWarning className={`${interLatin.variable} ${interExt.variable} ${jakartaLatin.variable} ${jakartaExt.variable}`}>
      <body className="min-h-dvh">
        <a
          href="#main"
          className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-md focus:bg-primary focus:px-4 focus:py-2 focus:text-primary-foreground"
        >
          Skip to content
        </a>
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
