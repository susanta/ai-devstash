import { cn } from "@/lib/utils";

interface HeroPanelProps {
  label: string;
  children: React.ReactNode;
  className?: string;
}

/** Captioned box used for both sides of the hero's "chaos to order" visual. */
export function HeroPanel({ label, children, className }: HeroPanelProps) {
  return (
    <figure
      className={cn(
        "min-w-0 overflow-hidden rounded-2xl border bg-card shadow-2xl shadow-black/50",
        className,
      )}
    >
      <figcaption className="border-b px-4 py-3 font-mono text-xs text-muted-foreground">
        {label}
      </figcaption>
      {children}
    </figure>
  );
}
