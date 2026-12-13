import { CalendarDays } from "lucide-react";

import { UserAvatar } from "@/components/shared/UserAvatar";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import type { ProfileUser } from "@/lib/db/users";

interface ProfileInfoProps {
  user: ProfileUser;
}

const MEMBER_SINCE_FORMAT = new Intl.DateTimeFormat("en-US", {
  year: "numeric",
  month: "long",
  day: "numeric",
});

export function ProfileInfo({ user }: ProfileInfoProps) {
  return (
    <Card className="flex-row items-center gap-4 px-6">
      <UserAvatar
        name={user.name}
        email={user.email}
        image={user.image}
        className="size-16 text-lg"
      />
      <div className="grid min-w-0 gap-1">
        <p className="truncate text-lg font-medium">{user.name ?? "Unnamed user"}</p>
        <p className="truncate text-sm text-muted-foreground">{user.email}</p>
        <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
          <CalendarDays className="size-3.5" />
          Member since {MEMBER_SINCE_FORMAT.format(user.createdAt)}
        </p>
      </div>
    </Card>
  );
}

export function ProfileInfoSkeleton() {
  return (
    <Card className="flex-row items-center gap-4 px-6">
      <Skeleton className="size-16 rounded-full" />
      <div className="grid gap-2">
        <Skeleton className="h-5 w-40" />
        <Skeleton className="h-4 w-56" />
        <Skeleton className="h-3 w-36" />
      </div>
    </Card>
  );
}
