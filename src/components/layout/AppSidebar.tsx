import { Suspense } from "react";
import Link from "next/link";
import { ArrowRight, Settings, Star } from "lucide-react";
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
import { Skeleton } from "@/components/ui/skeleton";
import {
  ITEM_TYPE_DOT_COLORS,
  ITEM_TYPE_ICONS,
  ITEM_TYPE_TEXT_COLORS,
  PRO_ITEM_TYPES,
  getItemTypeHref,
  getItemTypeLabel,
} from "@/lib/constants/item-types";
import { getSidebarCollections, type CollectionSummary } from "@/lib/db/collections";
import { getSidebarItemTypes } from "@/lib/db/items";
import { getCurrentUser } from "@/lib/db/users";
import { cn } from "@/lib/utils";
import { currentUser } from "@/lib/mock-data";

const FAVORITE_COLLECTIONS_LIMIT = 10;
const RECENT_COLLECTIONS_LIMIT = 5;
const SYSTEM_TYPE_COUNT = 7;

function getInitials(name: string): string {
  return name
    .split(" ")
    .map((part) => part[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();
}

function SidebarMenuSkeletons({ count }: { count: number }) {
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
            <SidebarMenuButton
              tooltip={label}
              render={<Link href={getItemTypeHref(type.name)} />}
            >
              {Icon && <Icon className={ITEM_TYPE_TEXT_COLORS[type.name]} />}
              <span>{label}</span>
              {PRO_ITEM_TYPES.has(type.name) && (
                <Badge
                  variant="outline"
                  className="mr-6 ml-auto h-4 border-sidebar-border px-1.5 text-[10px] font-semibold tracking-wider text-sidebar-foreground/60 uppercase group-data-[collapsible=icon]:hidden"
                >
                  PRO
                </Badge>
              )}
            </SidebarMenuButton>
            <SidebarMenuBadge>{type.itemCount}</SidebarMenuBadge>
          </SidebarMenuItem>
        );
      })}
    </SidebarMenu>
  );
}

function TypesGroup() {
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

interface CollectionsGroupProps {
  label: string;
  collections: CollectionSummary[];
  favorite?: boolean;
}

function CollectionsGroup({ label, collections, favorite }: CollectionsGroupProps) {
  if (collections.length === 0) return null;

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
                  <span className="flex size-4 shrink-0 items-center justify-center">
                    <span
                      className={cn(
                        "size-2.5 rounded-full",
                        (collection.dominantType &&
                          ITEM_TYPE_DOT_COLORS[collection.dominantType]) ||
                          "bg-muted-foreground",
                      )}
                    />
                  </span>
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

function ViewAllCollectionsLink() {
  return (
    <SidebarGroup className="pt-0">
      <SidebarMenu>
        <SidebarMenuItem>
          <SidebarMenuButton
            tooltip="View all collections"
            render={<Link href="/collections" />}
            className="text-muted-foreground"
          >
            <ArrowRight />
            <span>View all collections</span>
          </SidebarMenuButton>
        </SidebarMenuItem>
      </SidebarMenu>
    </SidebarGroup>
  );
}

async function CollectionsGroups() {
  const user = await getCurrentUser();
  const { favorites, recents } = user
    ? await getSidebarCollections(user.id, FAVORITE_COLLECTIONS_LIMIT, RECENT_COLLECTIONS_LIMIT)
    : { favorites: [], recents: [] };

  return (
    <>
      <CollectionsGroup label="Favorites" collections={favorites} favorite />
      <CollectionsGroup label="Recent Collections" collections={recents} />
      <ViewAllCollectionsLink />
    </>
  );
}

function CollectionsGroupsSkeleton() {
  return (
    <SidebarGroup>
      <SidebarGroupLabel>Collections</SidebarGroupLabel>
      <SidebarGroupContent>
        <SidebarMenuSkeletons count={RECENT_COLLECTIONS_LIMIT} />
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
  return (
    <Sidebar
      collapsible="icon"
      className="top-14 h-[calc(100svh-3.5rem)]"
    >
      <SidebarContent>
        <TypesGroup />
        <SidebarSeparator />
        <Suspense fallback={<CollectionsGroupsSkeleton />}>
          <CollectionsGroups />
        </Suspense>
      </SidebarContent>
      <SidebarFooter className="border-t">
        <UserArea />
      </SidebarFooter>
    </Sidebar>
  );
}
