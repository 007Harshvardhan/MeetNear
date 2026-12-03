import { cn } from "@/lib/utils";
import { Container } from "./container";

export function PageHero({
  eyebrow,
  title,
  description,
  children,
  className,
}: {
  eyebrow?: string;
  title: string;
  description?: string;
  children?: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("relative border-b border-border", className)}>
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(50%_80%_at_80%_0%,color-mix(in_srgb,var(--primary)_10%,transparent),transparent)]"
      />
      <Container className="py-14 md:py-20">
        <div className="max-w-3xl">
          {eyebrow && <p className="mb-3 text-sm font-semibold text-primary">{eyebrow}</p>}
          <h1 className="text-4xl font-extrabold leading-tight md:text-5xl">{title}</h1>
          {description && <p className="mt-4 text-lg leading-relaxed text-muted-foreground">{description}</p>}
          {children}
        </div>
      </Container>
    </div>
  );
}
