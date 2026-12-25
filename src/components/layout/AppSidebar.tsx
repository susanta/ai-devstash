import { Suspense } from "react";

import {
  SidebarCollectionsGroups,
  SidebarCollectionsGroupsSkeleton,
} from "@/components/layout/sidebar/SidebarCollectionsGroups";
import { SidebarDashboardGroup } from "@/components/layout/sidebar/SidebarDashboardGroup";
import { SidebarTypesGroup } from "@/components/layout/sidebar/SidebarTypesGroup";
import { SidebarUserArea, SidebarUserAreaSkeleton } from "@/components/layout/sidebar/SidebarUserArea";
import { Sidebar, SidebarContent, SidebarFooter, SidebarSeparator } from "@/components/ui/sidebar";

export function AppSidebar() {
  return (
    <Sidebar collapsible="icon" className="top-14 h-[calc(100svh-3.5rem)]">
      <SidebarContent>
        <SidebarDashboardGroup />
        <SidebarTypesGroup />
        <SidebarSeparator />
        <Suspense fallback={<SidebarCollectionsGroupsSkeleton />}>
          <SidebarCollectionsGroups />
        </Suspense>
      </SidebarContent>
      <SidebarFooter className="border-t">
        <Suspense fallback={<SidebarUserAreaSkeleton />}>
          <SidebarUserArea />
        </Suspense>
      </SidebarFooter>
    </Sidebar>
  );
}
