"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useTransition } from "react";
import { ChevronsUpDown, LogOut, Settings, User } from "lucide-react";

import { signOutUser } from "@/actions/auth";
import { UserAvatar } from "@/components/shared/UserAvatar";
import { Badge } from "@/components/ui/badge";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { SidebarMenu, SidebarMenuButton, SidebarMenuItem } from "@/components/ui/sidebar";
import { isNavLinkActive } from "@/lib/navigation";
import { cn } from "@/lib/utils";
import type { SessionUser } from "@/types/user";

interface UserMenuProps {
  user: SessionUser;
}

export function UserMenu({ user }: UserMenuProps) {
  const [isSigningOut, startTransition] = useTransition();
  const displayName = user.name ?? user.email ?? "Account";
  const settingsActive = isNavLinkActive(usePathname(), "/settings");

  function handleSignOut() {
    startTransition(async () => {
      await signOutUser();
    });
  }

  return (
    <SidebarMenu>
      <SidebarMenuItem className="flex items-center gap-1">
        <DropdownMenu>
          <DropdownMenuTrigger render={<SidebarMenuButton size="lg" aria-label="Open user menu" />}>
            <UserAvatar name={user.name} email={user.email} image={user.image} />
            <div className="grid min-w-0 flex-1 text-left leading-tight">
              <span className="flex items-center gap-1.5 truncate font-medium">
                {displayName}
                {user.isPro && <Badge className="h-4 px-1 text-[10px]">PRO</Badge>}
              </span>
              <span className="truncate text-xs text-muted-foreground">{user.email}</span>
            </div>
            <ChevronsUpDown className="ml-auto size-4 text-muted-foreground" />
          </DropdownMenuTrigger>
          <DropdownMenuContent side="top" className="min-w-56">
            <DropdownMenuGroup>
              <DropdownMenuLabel className="truncate">{displayName}</DropdownMenuLabel>
              <DropdownMenuItem render={<Link href="/profile" />}>
                <User />
                Profile
              </DropdownMenuItem>
            </DropdownMenuGroup>
            <DropdownMenuSeparator />
            <DropdownMenuItem onClick={handleSignOut} disabled={isSigningOut}>
              <LogOut />
              {isSigningOut ? "Signing out..." : "Sign out"}
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
        <Link
          href="/settings"
          aria-label="Settings"
          aria-current={settingsActive ? "page" : undefined}
          className={cn(
            "flex size-8 shrink-0 items-center justify-center rounded-md text-muted-foreground outline-none hover:bg-sidebar-accent hover:text-sidebar-accent-foreground focus-visible:ring-2 focus-visible:ring-sidebar-ring group-data-[collapsible=icon]:hidden",
            settingsActive && "bg-sidebar-accent text-sidebar-accent-foreground",
          )}
        >
          <Settings className="size-4" />
        </Link>
      </SidebarMenuItem>
    </SidebarMenu>
  );
}
