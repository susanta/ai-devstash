import { Suspense } from "react";
import { PinnedItems, PinnedItemsSkeleton } from "@/components/dashboard/PinnedItems";
import {
  RecentCollections,
  RecentCollectionsSkeleton,
} from "@/components/dashboard/RecentCollections";
import { RecentItems, RecentItemsSkeleton } from "@/components/dashboard/RecentItems";
import { StatsCards, StatsCardsSkeleton } from "@/components/dashboard/StatsCards";
import { Skeleton } from "@/components/ui/skeleton";
import { DASHBOARD_COLLECTIONS_LIMIT, DASHBOARD_RECENT_ITEMS_LIMIT } from "@/lib/constants/pagination";
import type { DashboardStats } from "@/lib/dashboard";
import { getCollectionStats, getRecentCollections } from "@/lib/db/collections";
import { getItemStats, getPinnedItems, getRecentItems } from "@/lib/db/items";
import { getCurrentUser } from "@/lib/db/users";

const PINNED_ITEMS_LIMIT = 6;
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

async function WelcomeHeading() {
  const user = await getCurrentUser();
  const firstName = user?.name?.trim().split(/\s+/)[0];
  return (
    <h1 className="text-2xl font-semibold">
      {firstName ? `Welcome back, ${firstName}` : "Welcome back"}
    </h1>
  );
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
  const collections = user ? await getRecentCollections(user.id, DASHBOARD_COLLECTIONS_LIMIT) : [];
  return <RecentCollections collections={collections} />;
}

async function PinnedItemsSection() {
  const user = await getCurrentUser();
  const items = user ? await getPinnedItems(user.id, PINNED_ITEMS_LIMIT) : [];
  return <PinnedItems items={items} />;
}

async function RecentItemsSection() {
  const user = await getCurrentUser();
  const items = user ? await getRecentItems(user.id, DASHBOARD_RECENT_ITEMS_LIMIT) : [];
  return <RecentItems items={items} />;
}

export default function DashboardPage() {
  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-10">
      <header>
        <Suspense fallback={<Skeleton className="h-8 w-56" />}>
          <WelcomeHeading />
        </Suspense>
        <Suspense fallback={<Skeleton className="mt-2 h-5 w-72" />}>
          <DashboardSummary />
        </Suspense>
      </header>
      <Suspense fallback={<StatsCardsSkeleton />}>
        <DashboardStatsCards />
      </Suspense>
      <Suspense fallback={<RecentCollectionsSkeleton count={DASHBOARD_COLLECTIONS_LIMIT} />}>
        <RecentCollectionsSection />
      </Suspense>
      <Suspense fallback={<PinnedItemsSkeleton />}>
        <PinnedItemsSection />
      </Suspense>
      <Suspense fallback={<RecentItemsSkeleton count={DASHBOARD_RECENT_ITEMS_LIMIT} />}>
        <RecentItemsSection />
      </Suspense>
    </div>
  );
}
