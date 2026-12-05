"use client";

import { Menu, PanelLeft } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useSidebar } from "@/components/ui/sidebar";

export function SidebarToggle() {
  const { toggleSidebar } = useSidebar();

  return (
    <Button variant="ghost" size="icon-sm" onClick={toggleSidebar}>
      <Menu className="md:hidden" />
      <PanelLeft className="hidden md:block" />
      <span className="sr-only">Toggle sidebar</span>
    </Button>
  );
}
