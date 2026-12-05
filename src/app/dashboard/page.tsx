import { PinnedItems } from "@/components/dashboard/PinnedItems";
import { RecentCollections } from "@/components/dashboard/RecentCollections";
import { RecentItems } from "@/components/dashboard/RecentItems";
import { StatsCards } from "@/components/dashboard/StatsCards";
import {
  getDashboardStats,
  getPinnedItems,
  getRecentCollections,
  getRecentItems,
} from "@/lib/dashboard";
import { currentUser } from "@/lib/mock-data";

const RECENT_COLLECTIONS_LIMIT = 6;
const RECENT_ITEMS_LIMIT = 10;

export default function DashboardPage() {
  const stats = getDashboardStats();
  const firstName = currentUser.name.split(" ")[0];

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-10">
      <header>
        <h1 className="text-2xl font-semibold">Welcome back, {firstName}</h1>
        <p className="mt-1 text-muted-foreground">
          {stats.totalItems} items across {stats.totalCollections} collections. Pick
          up where you left off.
        </p>
      </header>
      <StatsCards stats={stats} />
      <RecentCollections
        collections={getRecentCollections({ limit: RECENT_COLLECTIONS_LIMIT })}
      />
      <PinnedItems items={getPinnedItems()} />
      <RecentItems items={getRecentItems(RECENT_ITEMS_LIMIT)} />
    </div>
  );
}
