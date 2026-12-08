import { cn } from "@/lib/utils";

/**
 * Phones: a horizontal, snap-scrolling row (app-style, keeps pages short).
 * Larger screens: a normal grid using `gridClassName`.
 */
export function SwipeRow({
  children,
  gridClassName,
  itemClassName = "w-[82%] sm:w-auto",
  label,
}: {
  children: React.ReactNode[];
  gridClassName: string;
  itemClassName?: string;
  label?: string;
}) {
  return (
    <div
      role={label ? "region" : undefined}
      aria-label={label}
      className={cn(
        "-mx-4 flex snap-x snap-mandatory scroll-pl-4 gap-4 overflow-x-auto px-4 pb-3 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden",
        "sm:mx-0 sm:grid sm:overflow-visible sm:px-0 sm:pb-0",
        gridClassName,
      )}
    >
      {children.map((child, i) => (
        <div key={i} className={cn("shrink-0 snap-start [&>*]:h-full", itemClassName)}>
          {child}
        </div>
      ))}
    </div>
  );
}
