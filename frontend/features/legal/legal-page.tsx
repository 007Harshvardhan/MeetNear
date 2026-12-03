import { FileWarning } from "lucide-react";
import { Container } from "@/components/layout/container";

export interface LegalSection {
  id: string;
  title: string;
  body: string[];
}

/** Shared layout for policy pages: table of contents + numbered sections. */
export function LegalPage({ title, updated, intro, sections }: { title: string; updated: string; intro: string; sections: LegalSection[] }) {
  return (
    <Container className="py-12 md:py-16">
      <div className="max-w-3xl">
        <h1 className="text-4xl font-extrabold">{title}</h1>
        <p className="mt-2 text-sm text-muted-foreground">Last updated {updated}</p>
        <p className="mt-6 flex gap-3 rounded-md border border-warning/40 bg-warning/10 px-4 py-3 text-sm text-foreground">
          <FileWarning className="mt-0.5 size-4 shrink-0 text-amber-600 dark:text-warning" aria-hidden />
          Draft for the pre-launch preview. This document will be finalised with legal review before MeetNear accepts real users.
        </p>
        <p className="mt-6 leading-relaxed text-muted-foreground">{intro}</p>
      </div>

      <div className="mt-10 grid gap-10 lg:grid-cols-[220px_1fr]">
        <nav aria-label="On this page" className="hidden lg:block">
          <ol className="sticky top-24 space-y-2 text-sm">
            {sections.map((s, i) => (
              <li key={s.id}>
                <a href={`#${s.id}`} className="text-muted-foreground hover:text-foreground">
                  {i + 1}. {s.title}
                </a>
              </li>
            ))}
          </ol>
        </nav>
        <div className="max-w-3xl space-y-10">
          {sections.map((s, i) => (
            <section key={s.id} id={s.id} className="scroll-mt-24">
              <h2 className="text-xl font-bold">
                {i + 1}. {s.title}
              </h2>
              {s.body.map((p) => (
                <p key={p} className="mt-3 leading-relaxed text-muted-foreground">
                  {p}
                </p>
              ))}
            </section>
          ))}
        </div>
      </div>
    </Container>
  );
}
