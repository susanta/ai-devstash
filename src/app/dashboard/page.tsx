import { Suspense } from "react";
import { PinnedItems } from "@/components/dashboard/PinnedItems";
import {
  RecentCollections,
  RecentCollectionsSkeleton,
} from "@/components/dashboard/RecentCollections";
import { RecentItems } from "@/components/dashboard/RecentItems";
import { StatsCards, StatsCardsSkeleton } from "@/components/dashboard/StatsCards";
import { Skeleton } from "@/components/ui/skeleton";
import { getPinnedItems, getRecentItems, type DashboardStats } from "@/lib/dashboard";
import { getCollectionStats, getRecentCollections } from "@/lib/db/collections";
import { getItemStats } from "@/lib/db/items";
import { getCurrentUser } from "@/lib/db/users";
import { currentUser } from "@/lib/mock-data";

const RECENT_COLLECTIONS_LIMIT = 6;
const RECENT_ITEMS_LIMIT = 10;
const EMPTY_STATS: DashboardStats = {
  totalItems: 0,
  totalCollections: 0,
  favoriteItems: 0,
  favoriteCollections: 0,
};

async function getStats(): Promise<DashboardStats> {
  const user = await getCurrentUser();
  if (!user) return EMPTY_STATS;

  const [itemStats, collectionStats] = await Promise.all([
    getItemStats(user.id),
    getCollectionStats(user.id),
  ]);
  return { ...itemStats, ...collectionStats };
}

async function DashboardSummary() {
  const stats = await getStats();
  return (
    <p className="mt-1 text-muted-foreground">
      {stats.totalItems} items across {stats.totalCollections} collections. Pick up where
      you left off.
    </p>
  );
}

async function DashboardStatsCards() {
  return <StatsCards stats={await getStats()} />;
}

async function RecentCollectionsSection() {
  const user = await getCurrentUser();
  const collections = user ? await getRecentCollections(user.id, RECENT_COLLECTIONS_LIMIT) : [];
  return <RecentCollections collections={collections} />;
}

export default function DashboardPage() {
  const firstName = currentUser.name.split(" ")[0];

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-10">
      <header>
        <h1 className="text-2xl font-semibold">Welcome back, {firstName}</h1>
        <Suspense fallback={<Skeleton className="mt-2 h-5 w-72" />}>
          <DashboardSummary />
        </Suspense>
      </header>
      <Suspense fallback={<StatsCardsSkeleton />}>
        <DashboardStatsCards />
      </Suspense>
      <Suspense fallback={<RecentCollectionsSkeleton count={RECENT_COLLECTIONS_LIMIT} />}>
        <RecentCollectionsSection />
      </Suspense>
      <PinnedItems items={getPinnedItems()} />
      <RecentItems items={getRecentItems(RECENT_ITEMS_LIMIT)} />
    </div>
  );
}
