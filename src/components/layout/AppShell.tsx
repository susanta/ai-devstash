import type { ReactNode } from "react";

import { ItemDrawerProvider } from "@/components/items/ItemDrawerProvider";
import { AppSidebar } from "@/components/layout/AppSidebar";
import { TopBar } from "@/components/layout/TopBar";
import { CommandPaletteProvider } from "@/components/search/CommandPaletteProvider";
import { EditorPreferencesProvider } from "@/components/settings/EditorPreferencesProvider";
import { SidebarInset, SidebarProvider } from "@/components/ui/sidebar";

/** Signed-in app chrome: top bar, collapsible sidebar and main content area. */
export function AppShell({ children }: { children: ReactNode }) {
  return (
    <SidebarProvider className="flex-col">
      <EditorPreferencesProvider>
        <ItemDrawerProvider>
          <CommandPaletteProvider>
            <TopBar />
            <div className="flex flex-1">
              <AppSidebar />
              {/* min-w-0 keeps wide content (code previews) from stretching the page past the viewport. */}
            <SidebarInset className="min-w-0 p-4 sm:p-6 lg:p-8">{children}</SidebarInset>
            </div>
          </CommandPaletteProvider>
        </ItemDrawerProvider>
      </EditorPreferencesProvider>
    </SidebarProvider>
  );
}
