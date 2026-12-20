"use client";

import { useRef } from "react";
import { useChaosAnimation } from "@/hooks/use-chaos-animation";
import { CHAOS_ICONS } from "@/lib/constants/homepage";
import { cn } from "@/lib/utils";

/** The floating tool icons in the hero's "Your knowledge today..." box. */
export function ChaosIcons() {
  const fieldRef = useRef<HTMLDivElement>(null);
  const iconRefs = useRef<(HTMLDivElement | null)[]>([]);
  useChaosAnimation(fieldRef, iconRefs);

  return (
    <div
      ref={fieldRef}
      className="group/field relative h-64 overflow-hidden sm:h-72"
    >
      {CHAOS_ICONS.map(({ label, icon: Icon, colorClass }, i) => (
        <div
          key={label}
          ref={(el) => {
            iconRefs.current[i] = el;
          }}
          title={label}
          className={cn(
            // Hidden until the animation has placed it, so the icons don't flash stacked in a corner.
            "absolute top-0 left-0 flex size-13 items-center justify-center rounded-xl border border-current/20 bg-current/10 opacity-0 shadow-lg shadow-black/40 transition-opacity duration-300 will-change-transform group-data-ready/field:opacity-100",
            colorClass,
          )}
        >
          <Icon className="size-6" aria-hidden />
          <span className="sr-only">{label}</span>
        </div>
      ))}
    </div>
  );
}
