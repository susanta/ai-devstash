import { FolderOpen, Layers, Star, type LucideIcon } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import type { DashboardStats } from "@/lib/dashboard";

interface StatsCardsProps {
  stats: DashboardStats;
}

interface StatCard {
  label: string;
  value: number;
  icon: LucideIcon;
}

export function StatsCards({ stats }: StatsCardsProps) {
  const cards: StatCard[] = [
    { label: "Items", value: stats.totalItems, icon: Layers },
    { label: "Collections", value: stats.totalCollections, icon: FolderOpen },
    { label: "Favorite items", value: stats.favoriteItems, icon: Star },
    { label: "Favorite collections", value: stats.favoriteCollections, icon: Star },
  ];

  return (
    <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
      {cards.map(({ label, value, icon: Icon }) => (
        <Card key={label} className="gap-1 px-4">
          <div className="flex items-center justify-between text-muted-foreground">
            <span className="text-xs font-medium">{label}</span>
            <Icon className="size-4" />
          </div>
          <span className="text-2xl font-semibold tabular-nums">{value}</span>
        </Card>
      ))}
    </div>
  );
}

export function StatsCardsSkeleton() {
  return (
    <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
      {Array.from({ length: 4 }, (_, i) => (
        <Card key={i} className="gap-1 px-4">
          <Skeleton className="h-4 w-24" />
          <Skeleton className="h-8 w-10" />
        </Card>
      ))}
    </div>
  );
}
