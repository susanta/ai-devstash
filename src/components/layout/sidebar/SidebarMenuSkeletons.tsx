import { SidebarMenu, SidebarMenuItem } from "@/components/ui/sidebar";
import { Skeleton } from "@/components/ui/skeleton";

/** Icon + label placeholders for a sidebar menu while it streams in. */
export function SidebarMenuSkeletons({ count }: { count: number }) {
  return (
    <SidebarMenu>
      {Array.from({ length: count }, (_, i) => (
        <SidebarMenuItem key={i} className="flex h-8 items-center gap-2 px-2">
          <Skeleton className="size-4 rounded-md" />
          <Skeleton className="h-4 flex-1 group-data-[collapsible=icon]:hidden" />
        </SidebarMenuItem>
      ))}
    </SidebarMenu>
  );
}
