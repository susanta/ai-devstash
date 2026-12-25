import { Suspense } from "react";
import Link from "next/link";
import { LayoutDashboard } from "lucide-react";

import { SidebarNavButton } from "@/components/layout/SidebarNavButton";
import {
  SidebarGroup,
  SidebarGroupContent,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
} from "@/components/ui/sidebar";
import { DEFAULT_SIGNED_IN_PATH } from "@/lib/auth/routes";

function DashboardMenu({ active }: { active?: boolean }) {
  return (
    <SidebarMenu>
      <SidebarMenuItem>
        {active === undefined ? (
          <SidebarNavButton tooltip="Dashboard" href={DEFAULT_SIGNED_IN_PATH}>
            <LayoutDashboard />
            <span>Dashboard</span>
          </SidebarNavButton>
        ) : (
          <SidebarMenuButton tooltip="Dashboard" render={<Link href={DEFAULT_SIGNED_IN_PATH} />}>
            <LayoutDashboard />
            <span>Dashboard</span>
          </SidebarMenuButton>
        )}
      </SidebarMenuItem>
    </SidebarMenu>
  );
}

/** Dashboard link; highlighting reads the URL, so it streams in behind a plain copy of the link. */
export function SidebarDashboardGroup() {
  return (
    <SidebarGroup className="pb-0">
      <SidebarGroupContent>
        <Suspense fallback={<DashboardMenu active={false} />}>
          <DashboardMenu />
        </Suspense>
      </SidebarGroupContent>
    </SidebarGroup>
  );
}
