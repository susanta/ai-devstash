import { Suspense } from "react";
import Link from "next/link";
import { connection } from "next/server";
import { ArrowRight, LayoutDashboard, Star } from "lucide-react";
import { auth } from "@/auth";
import { SidebarNavButton } from "@/components/layout/SidebarNavButton";
import { UserMenu } from "@/components/layout/UserMenu";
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
import { DEFAULT_SIGNED_IN_PATH } from "@/lib/auth/routes";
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
import { getCurrentUser, getUserIsPro } from "@/lib/db/users";
import { cn } from "@/lib/utils";

const FAVORITE_COLLECTIONS_LIMIT = 10;
const RECENT_COLLECTIONS_LIMIT = 5;
const SYSTEM_TYPE_COUNT = 7;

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
            <SidebarNavButton tooltip={label} href={getItemTypeHref(type.name)} match="prefix">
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
            </SidebarNavButton>
            <SidebarMenuBadge>{type.itemCount}</SidebarMenuBadge>
          </SidebarMenuItem>
        );
      })}
    </SidebarMenu>
  );
}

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
function DashboardGroup() {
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

interface ViewAllMenuItemProps {
  href: string;
  label: string;
}

function ViewAllMenuItem({ href, label }: ViewAllMenuItemProps) {
  return (
    <SidebarMenuItem>
      <SidebarNavButton tooltip={label} href={href} className="text-muted-foreground">
        <ArrowRight />
        <span>{label}</span>
      </SidebarNavButton>
    </SidebarMenuItem>
  );
}

interface CollectionsGroupProps {
  label: string;
  collections: CollectionSummary[];
  favorite?: boolean;
  /** Link at the end of the group; a group with one stays visible when it has no collections. */
  viewAll?: ViewAllMenuItemProps;
}

function CollectionsGroup({ label, collections, favorite, viewAll }: CollectionsGroupProps) {
  if (collections.length === 0 && !viewAll) return null;

  return (
    <SidebarGroup>
      <SidebarGroupLabel>{label}</SidebarGroupLabel>
      <SidebarGroupContent>
        <SidebarMenu>
          {collections.map((collection) => (
            <SidebarMenuItem key={collection.id}>
              <SidebarNavButton tooltip={collection.name} href={`/collections/${collection.id}`}>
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
              </SidebarNavButton>
              <SidebarMenuBadge>{collection.itemCount}</SidebarMenuBadge>
            </SidebarMenuItem>
          ))}
          {viewAll && <ViewAllMenuItem {...viewAll} />}
        </SidebarMenu>
      </SidebarGroupContent>
    </SidebarGroup>
  );
}

function ViewAllCollectionsLink() {
  return (
    <SidebarGroup className="pt-0">
      <SidebarMenu>
        <ViewAllMenuItem href="/collections" label="View all collections" />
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
      <CollectionsGroup
        label="Favorites"
        collections={favorites}
        favorite
        viewAll={{ href: "/favorites", label: "View all favorites" }}
      />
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

async function UserArea() {
  // Per-request data: opt out of prerendering before auth() touches crypto (JWT handling).
  await connection();
  const session = await auth();
  if (!session?.user || session.error) return null;

  const { id, name, email, image } = session.user;
  const isPro = await getUserIsPro(id);

  return (
    <UserMenu
      user={{ name: name ?? null, email: email ?? null, image: image ?? null, isPro }}
    />
  );
}

function UserAreaSkeleton() {
  return (
    <div className="flex h-12 items-center gap-2 px-2">
      <Skeleton className="size-8 rounded-full" />
      <div className="grid flex-1 gap-1 group-data-[collapsible=icon]:hidden">
        <Skeleton className="h-3.5 w-24" />
        <Skeleton className="h-3 w-32" />
      </div>
    </div>
  );
}

export function AppSidebar() {
  return (
    <Sidebar
      collapsible="icon"
      className="top-14 h-[calc(100svh-3.5rem)]"
    >
      <SidebarContent>
        <DashboardGroup />
        <TypesGroup />
        <SidebarSeparator />
        <Suspense fallback={<CollectionsGroupsSkeleton />}>
          <CollectionsGroups />
        </Suspense>
      </SidebarContent>
      <SidebarFooter className="border-t">
        <Suspense fallback={<UserAreaSkeleton />}>
          <UserArea />
        </Suspense>
      </SidebarFooter>
    </Sidebar>
  );
}
