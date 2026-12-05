import { AppSidebar } from "@/components/layout/AppSidebar";
import { TopBar } from "@/components/layout/TopBar";
import { SidebarInset, SidebarProvider } from "@/components/ui/sidebar";

export default function DashboardLayout({
  children,
}: LayoutProps<"/dashboard">) {
  return (
    <SidebarProvider className="flex-col">
      <TopBar />
      <div className="flex flex-1">
        <AppSidebar />
        <SidebarInset className="p-8">{children}</SidebarInset>
      </div>
    </SidebarProvider>
  );
}
