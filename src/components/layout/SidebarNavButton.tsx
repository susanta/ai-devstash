"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";

import { SidebarMenuButton } from "@/components/ui/sidebar";
import { isNavLinkActive, type NavMatch } from "@/lib/navigation";

interface SidebarNavButtonProps {
  href: string;
  tooltip: string;
  match?: NavMatch;
  className?: string;
  children: ReactNode;
}

/** Sidebar link that highlights itself (and sets `aria-current="page"`) on the current page. */
export function SidebarNavButton({ href, tooltip, match = "exact", className, children }: SidebarNavButtonProps) {
  const isActive = isNavLinkActive(usePathname(), href, match);

  return (
    <SidebarMenuButton
      tooltip={tooltip}
      isActive={isActive}
      className={className}
      render={<Link href={href} aria-current={isActive ? "page" : undefined} />}
    >
      {children}
    </SidebarMenuButton>
  );
}
