import { Suspense } from "react";

import { SidebarMenuSkeletons } from "@/components/layout/sidebar/SidebarMenuSkeletons";
import { SidebarNavButton } from "@/components/layout/SidebarNavButton";
import { Badge } from "@/components/ui/badge";
import {
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarMenu,
  SidebarMenuBadge,
  SidebarMenuItem,
} from "@/components/ui/sidebar";
import {
  ITEM_TYPE_ICONS,
  ITEM_TYPE_TEXT_COLORS,
  PRO_ITEM_TYPES,
  getItemTypeHref,
  getItemTypeLabel,
} from "@/lib/constants/item-types";
import { getSidebarItemTypes } from "@/lib/db/items";
import { getCurrentUser } from "@/lib/db/users";

const SYSTEM_TYPE_COUNT = 7;

function ProBadge() {
  return (
    <Badge
      variant="outline"
      className="mr-6 ml-auto h-4 border-sidebar-border px-1.5 text-[10px] font-semibold tracking-wider text-sidebar-foreground/60 uppercase group-data-[collapsible=icon]:hidden"
    >
      PRO
    </Badge>
  );
}

async function TypesMenu() {
  const user = await getCurrentUser();
  const types = user ? await getSidebarItemTypes(user.id) : [];

  return (
    <SidebarMenu>
      {types.map((type) => {
        const Icon = ITEM_TYPE_ICONS[type.name];
        const label = getItemTypeLabel(type.name);
        return (
          <SidebarMenuItem key={type.id}>
            <SidebarNavButton tooltip={label} href={getItemTypeHref(type.name)} match="prefix">
              {Icon && <Icon className={ITEM_TYPE_TEXT_COLORS[type.name]} />}
              <span>{label}</span>
              {PRO_ITEM_TYPES.has(type.name) && <ProBadge />}
            </SidebarNavButton>
            <SidebarMenuBadge>{type.itemCount}</SidebarMenuBadge>
          </SidebarMenuItem>
        );
      })}
    </SidebarMenu>
  );
}

/** Item types with counts, linking to `/items/<type>`; Pro types get a PRO badge. */
export function SidebarTypesGroup() {
  return (
    <SidebarGroup>
      <SidebarGroupLabel>Types</SidebarGroupLabel>
      <SidebarGroupContent>
        <Suspense fallback={<SidebarMenuSkeletons count={SYSTEM_TYPE_COUNT} />}>
          <TypesMenu />
        </Suspense>
      </SidebarGroupContent>
    </SidebarGroup>
  );
}
