import { ArrowRight, Star } from "lucide-react";

import { SidebarMenuSkeletons } from "@/components/layout/sidebar/SidebarMenuSkeletons";
import { SidebarNavButton } from "@/components/layout/SidebarNavButton";
import {
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarMenu,
  SidebarMenuBadge,
  SidebarMenuItem,
} from "@/components/ui/sidebar";
import { ITEM_TYPE_DOT_COLORS } from "@/lib/constants/item-types";
import { getSidebarCollections, type CollectionSummary } from "@/lib/db/collections";
import { getCurrentUser } from "@/lib/db/users";
import { cn } from "@/lib/utils";

const FAVORITE_COLLECTIONS_LIMIT = 10;
const RECENT_COLLECTIONS_LIMIT = 5;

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

/** Dot in the colour of the collection's most-used type. */
function CollectionDot({ dominantType }: { dominantType: string | null }) {
  return (
    <span className="flex size-4 shrink-0 items-center justify-center">
      <span
        className={cn(
          "size-2.5 rounded-full",
          (dominantType && ITEM_TYPE_DOT_COLORS[dominantType]) || "bg-muted-foreground",
        )}
      />
    </span>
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
                  <CollectionDot dominantType={collection.dominantType} />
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

/** Favorite collections, recent collections and the "View all collections" link. */
export async function SidebarCollectionsGroups() {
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
      <SidebarGroup className="pt-0">
        <SidebarMenu>
          <ViewAllMenuItem href="/collections" label="View all collections" />
        </SidebarMenu>
      </SidebarGroup>
    </>
  );
}

export function SidebarCollectionsGroupsSkeleton() {
  return (
    <SidebarGroup>
      <SidebarGroupLabel>Collections</SidebarGroupLabel>
      <SidebarGroupContent>
        <SidebarMenuSkeletons count={RECENT_COLLECTIONS_LIMIT} />
      </SidebarGroupContent>
    </SidebarGroup>
  );
}
