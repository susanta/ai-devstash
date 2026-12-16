import type { ReactNode } from "react";

import { ItemDrawerProvider } from "@/components/items/ItemDrawerProvider";
import { AppSidebar } from "@/components/layout/AppSidebar";
import { TopBar } from "@/components/layout/TopBar";
import { SidebarInset, SidebarProvider } from "@/components/ui/sidebar";

/** Signed-in app chrome: top bar, collapsible sidebar and main content area. */
export function AppShell({ children }: { children: ReactNode }) {
  return (
    <SidebarProvider className="flex-col">
      <ItemDrawerProvider>
        <TopBar />
        <div className="flex flex-1">
          <AppSidebar />
          <SidebarInset className="p-8">{children}</SidebarInset>
        </div>
      </ItemDrawerProvider>
    </SidebarProvider>
  );
}
