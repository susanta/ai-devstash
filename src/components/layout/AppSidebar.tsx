import Link from "next/link";
import { Folder, Settings, Star } from "lucide-react";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarMenu,
  SidebarMenuBadge,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarSeparator,
} from "@/components/ui/sidebar";
import {
  ITEM_TYPE_ICONS,
  ITEM_TYPE_TEXT_COLORS,
  getItemTypeHref,
  getItemTypeLabel,
} from "@/lib/constants/item-types";
import {
  collections,
  currentUser,
  itemTypes,
  items,
  type MockCollection,
} from "@/lib/mock-data";

const RECENT_COLLECTIONS_LIMIT = 5;

function getLastActivity(collectionId: string): number {
  return items
    .filter((item) => item.collectionIds.includes(collectionId))
    .reduce((latest, item) => Math.max(latest, Date.parse(item.updatedAt)), 0);
}

function getRecentCollections(): MockCollection[] {
  return collections
    .filter((collection) => !collection.isFavorite)
    .sort((a, b) => getLastActivity(b.id) - getLastActivity(a.id))
    .slice(0, RECENT_COLLECTIONS_LIMIT);
}

function getInitials(name: string): string {
  return name
    .split(" ")
    .map((part) => part[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();
}

function TypesGroup() {
  return (
    <SidebarGroup>
      <SidebarGroupLabel>Types</SidebarGroupLabel>
      <SidebarGroupContent>
        <SidebarMenu>
          {itemTypes.map((type) => {
            const Icon = ITEM_TYPE_ICONS[type.name];
            const label = getItemTypeLabel(type.name);
            return (
              <SidebarMenuItem key={type.id}>
                <SidebarMenuButton
                  tooltip={label}
                  render={<Link href={getItemTypeHref(type.name)} />}
                >
                  <Icon className={ITEM_TYPE_TEXT_COLORS[type.name]} />
                  <span>{label}</span>
                  {type.isPro && (
                    <Badge variant="outline" className="mr-6 ml-auto h-4 px-1 text-[10px]">
                      PRO
                    </Badge>
                  )}
                </SidebarMenuButton>
                <SidebarMenuBadge>{type.itemCount}</SidebarMenuBadge>
              </SidebarMenuItem>
            );
          })}
        </SidebarMenu>
      </SidebarGroupContent>
    </SidebarGroup>
  );
}

interface CollectionsGroupProps {
  label: string;
  collections: MockCollection[];
  favorite?: boolean;
}

function CollectionsGroup({ label, collections, favorite }: CollectionsGroupProps) {
  return (
    <SidebarGroup>
      <SidebarGroupLabel>{label}</SidebarGroupLabel>
      <SidebarGroupContent>
        <SidebarMenu>
          {collections.map((collection) => (
            <SidebarMenuItem key={collection.id}>
              <SidebarMenuButton
                tooltip={collection.name}
                render={<Link href={`/collections/${collection.id}`} />}
              >
                {favorite ? (
                  <Star className="fill-note text-note" />
                ) : (
                  <Folder className="text-muted-foreground" />
                )}
                <span>{collection.name}</span>
              </SidebarMenuButton>
              <SidebarMenuBadge>{collection.itemCount}</SidebarMenuBadge>
            </SidebarMenuItem>
          ))}
        </SidebarMenu>
      </SidebarGroupContent>
    </SidebarGroup>
  );
}

function UserArea() {
  return (
    <SidebarMenu>
      <SidebarMenuItem className="flex items-center gap-1">
        <SidebarMenuButton size="lg" tooltip={currentUser.name}>
          <Avatar className="size-8">
            <AvatarFallback>{getInitials(currentUser.name)}</AvatarFallback>
          </Avatar>
          <div className="grid min-w-0 flex-1 text-left leading-tight">
            <span className="flex items-center gap-1.5 truncate font-medium">
              {currentUser.name}
              {currentUser.isPro && (
                <Badge className="h-4 px-1 text-[10px]">PRO</Badge>
              )}
            </span>
            <span className="truncate text-xs text-muted-foreground">
              {currentUser.email}
            </span>
          </div>
        </SidebarMenuButton>
        <button
          type="button"
          aria-label="Settings"
          className="flex size-8 shrink-0 items-center justify-center rounded-md text-muted-foreground hover:bg-sidebar-accent hover:text-sidebar-accent-foreground group-data-[collapsible=icon]:hidden"
        >
          <Settings className="size-4" />
        </button>
      </SidebarMenuItem>
    </SidebarMenu>
  );
}

export function AppSidebar() {
  const favoriteCollections = collections.filter((c) => c.isFavorite);

  return (
    <Sidebar
      collapsible="icon"
      className="top-14 h-[calc(100svh-3.5rem)]"
    >
      <SidebarContent>
        <TypesGroup />
        <SidebarSeparator />
        <CollectionsGroup label="Favorites" collections={favoriteCollections} favorite />
        <CollectionsGroup label="Recent Collections" collections={getRecentCollections()} />
      </SidebarContent>
      <SidebarFooter className="border-t">
        <UserArea />
      </SidebarFooter>
    </Sidebar>
  );
}
