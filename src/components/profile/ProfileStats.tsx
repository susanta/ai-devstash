import { FolderOpen, Layers } from "lucide-react";

import { SectionHeader } from "@/components/dashboard/SectionHeader";
import { TypeIcon } from "@/components/dashboard/TypeIcon";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { ITEM_TYPE_ICONS, getItemTypeLabel } from "@/lib/constants/item-types";
import { getCollectionStats } from "@/lib/db/collections";
import { getItemStats, getSidebarItemTypes } from "@/lib/db/items";

interface ProfileStatsProps {
  userId: string;
}

const SYSTEM_TYPE_COUNT = Object.keys(ITEM_TYPE_ICONS).length;

export async function ProfileStats({ userId }: ProfileStatsProps) {
  const [{ totalItems }, { totalCollections }, types] = await Promise.all([
    getItemStats(userId),
    getCollectionStats(userId),
    getSidebarItemTypes(userId),
  ]);
  const systemTypes = types.filter((type) => type.name in ITEM_TYPE_ICONS);

  return (
    <section>
      <SectionHeader title="Usage" icon={Layers} />
      <div className="grid gap-4">
        <div className="grid grid-cols-2 gap-4">
          <StatCard label="Items" value={totalItems} icon={<Layers className="size-4" />} />
          <StatCard
            label="Collections"
            value={totalCollections}
            icon={<FolderOpen className="size-4" />}
          />
        </div>
        <Card className="gap-0 py-2">
          <ul className="divide-y">
            {systemTypes.map((type) => (
              <li key={type.id} className="flex items-center gap-3 px-4 py-2.5">
                <TypeIcon typeName={type.name} />
                <span className="flex-1 text-sm">{getItemTypeLabel(type.name)}</span>
                <span className="text-sm font-medium tabular-nums">{type.itemCount}</span>
              </li>
            ))}
          </ul>
        </Card>
      </div>
    </section>
  );
}

interface StatCardProps {
  label: string;
  value: number;
  icon: React.ReactNode;
}

function StatCard({ label, value, icon }: StatCardProps) {
  return (
    <Card className="gap-1 px-4">
      <div className="flex items-center justify-between text-muted-foreground">
        <span className="text-xs font-medium">{label}</span>
        {icon}
      </div>
      <span className="text-2xl font-semibold tabular-nums">{value}</span>
    </Card>
  );
}

export function ProfileStatsSkeleton() {
  return (
    <section>
      <SectionHeader title="Usage" icon={Layers} />
      <div className="grid gap-4">
        <div className="grid grid-cols-2 gap-4">
          {Array.from({ length: 2 }, (_, i) => (
            <Card key={i} className="gap-1 px-4">
              <Skeleton className="h-4 w-20" />
              <Skeleton className="h-8 w-10" />
            </Card>
          ))}
        </div>
        <Card className="gap-0 py-2">
          {Array.from({ length: SYSTEM_TYPE_COUNT }, (_, i) => (
            <div key={i} className="flex items-center gap-3 px-4 py-2.5">
              <Skeleton className="size-6" />
              <Skeleton className="h-4 flex-1" />
            </div>
          ))}
        </Card>
      </div>
    </section>
  );
}
