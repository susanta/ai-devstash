"use client";

import { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";

/**
 * - `static`: shown with no animation (server render, no JS, reduced motion, already on screen)
 * - `hidden`: below the fold, waiting to scroll into view
 * - `shown`: faded in
 */
type RevealState = "static" | "hidden" | "shown";

interface RevealProps {
  children: React.ReactNode;
  className?: string;
}

/**
 * Fades its children in the first time they scroll into view. Content starts visible, so it
 * shows without JS; only elements still off screen once mounted are hidden and animated.
 * Children can react with `group-data-[state=shown]/reveal:` classes.
 */
export function Reveal({ children, className }: RevealProps) {
  const ref = useRef<HTMLDivElement>(null);
  const [state, setState] = useState<RevealState>("static");

  useEffect(() => {
    const element = ref.current;
    if (
      !element ||
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    )
      return;

    let seen = false;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          // Already on screen at mount: leave it static rather than flashing it.
          if (seen) setState("shown");
          observer.disconnect();
        } else {
          setState("hidden");
        }
        seen = true;
      },
      { threshold: 0.15, rootMargin: "0px 0px -40px 0px" },
    );
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  return (
    <div
      ref={ref}
      data-state={state}
      className={cn(
        "group/reveal transition duration-700 ease-out data-[state=hidden]:translate-y-6 data-[state=hidden]:opacity-0",
        className,
      )}
    >
      {children}
    </div>
  );
}
