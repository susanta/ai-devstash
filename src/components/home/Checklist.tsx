import { Check } from "lucide-react";
import { cn } from "@/lib/utils";

interface ChecklistProps {
  items: string[];
  compact?: boolean;
}

export function Checklist({ items, compact = false }: ChecklistProps) {
  return (
    <ul
      className={cn(
        "text-sm",
        compact ? "space-y-2.5" : "space-y-3.5 sm:text-base",
      )}
    >
      {items.map((item) => (
        <li key={item} className="flex items-start gap-3">
          <span className="mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full bg-link/15 text-link">
            <Check className="size-3.5" aria-hidden />
          </span>
          <span className="text-muted-foreground">{item}</span>
        </li>
      ))}
    </ul>
  );
}
