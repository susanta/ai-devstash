"use client";

import { useSyncExternalStore } from "react";
import { Logo } from "@/components/home/Logo";
import { HOME_CONTAINER } from "@/components/home/styles";
import { HOME_NAV_LINKS } from "@/lib/constants/homepage";
import { cn } from "@/lib/utils";

const SCROLLED_OFFSET = 16;

function subscribeToScroll(onChange: () => void) {
  window.addEventListener("scroll", onChange, { passive: true });
  return () => window.removeEventListener("scroll", onChange);
}

const getScrolled = () => window.scrollY > SCROLLED_OFFSET;
const getServerScrolled = () => false;

interface HomeNavProps {
  /** Sign in / get started or dashboard links, rendered on the server from the session. */
  actions: React.ReactNode;
}

/** Fixed top nav that turns more opaque once the page scrolls. */
export function HomeNav({ actions }: HomeNavProps) {
  const scrolled = useSyncExternalStore(
    subscribeToScroll,
    getScrolled,
    getServerScrolled,
  );

  return (
    <header
      className={cn(
        "fixed inset-x-0 top-0 z-50 border-b backdrop-blur-md transition-colors duration-200",
        scrolled
          ? "border-border bg-background/90"
          : "border-transparent bg-background/40",
      )}
    >
      <div className={cn(HOME_CONTAINER, "flex h-16 items-center gap-6")}>
        <Logo />
        <nav aria-label="Primary" className="hidden items-center gap-6 sm:flex">
          {HOME_NAV_LINKS.map((link) => (
            <a
              key={link.href}
              href={link.href}
              className="rounded-sm text-sm text-muted-foreground transition-colors outline-none hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring"
            >
              {link.label}
            </a>
          ))}
        </nav>
        <div className="ml-auto flex items-center gap-2">{actions}</div>
      </div>
    </header>
  );
}
