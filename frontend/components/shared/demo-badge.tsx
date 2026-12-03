import { FlaskConical } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

/** Required on any content rendered from the mock service. */
export function DemoBadge({ className }: { className?: string }) {
  return (
    <Badge variant="solid" className={cn("text-[11px]", className)} title="Sample content for demonstration — not a real activity">
      <FlaskConical aria-hidden />
      Demo
    </Badge>
  );
}
