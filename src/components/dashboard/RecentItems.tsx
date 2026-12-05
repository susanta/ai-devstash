import { Clock } from "lucide-react";
import { Card } from "@/components/ui/card";
import { SectionHeader } from "@/components/dashboard/SectionHeader";
import { TagList } from "@/components/dashboard/TagList";
import { TypeIcon } from "@/components/dashboard/TypeIcon";
import { formatShortDate, getItemTypeById } from "@/lib/dashboard";
import type { MockItem } from "@/lib/mock-data";

interface RecentItemsProps {
  items: MockItem[];
}

function RecentItemRow({ item }: { item: MockItem }) {
  const type = getItemTypeById(item.itemTypeId);

  return (
    <li className="flex items-center gap-3 px-4 py-3 transition-colors hover:bg-muted/50">
      {type && <TypeIcon typeName={type.name} size="md" />}
      <div className="min-w-0 flex-1">
        <p className="truncate font-medium">{item.title}</p>
        <p className="truncate text-xs text-muted-foreground">{item.description}</p>
      </div>
      <div className="hidden md:block">
        <TagList tags={item.tags} />
      </div>
      <span className="w-14 shrink-0 text-right text-xs text-muted-foreground">
        {formatShortDate(item.updatedAt)}
      </span>
    </li>
  );
}

export function RecentItems({ items }: RecentItemsProps) {
  return (
    <section>
      <SectionHeader title="Recent Items" icon={Clock} />
      <Card className="py-0">
        <ul className="divide-y">
          {items.map((item) => (
            <RecentItemRow key={item.id} item={item} />
          ))}
        </ul>
      </Card>
    </section>
  );
}
