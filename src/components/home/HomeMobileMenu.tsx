"use client";

import { Menu } from "lucide-react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { HOME_NAV_LINKS } from "@/lib/constants/homepage";

interface HomeMobileMenuProps {
  /** Sign-in link for signed-out visitors; the nav hides its Sign In button below `sm`. */
  signInHref?: string;
}

/** Menu button with the section links (and Sign In), shown below `sm` where they're hidden. */
export function HomeMobileMenu({ signInHref }: HomeMobileMenuProps) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        render={
          <Button
            variant="ghost"
            size="icon-lg"
            className="sm:hidden"
            aria-label="Open menu"
          />
        }
      >
        <Menu />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-40">
        {HOME_NAV_LINKS.map((link) => (
          <DropdownMenuItem key={link.href} render={<a href={link.href} />}>
            {link.label}
          </DropdownMenuItem>
        ))}
        {signInHref && (
          <DropdownMenuItem render={<Link href={signInHref} />}>
            Sign In
          </DropdownMenuItem>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
