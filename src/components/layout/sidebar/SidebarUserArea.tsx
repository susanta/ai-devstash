import { connection } from "next/server";

import { auth } from "@/auth";
import { UserMenu } from "@/components/layout/UserMenu";
import { Skeleton } from "@/components/ui/skeleton";
import { getUserIsPro } from "@/lib/db/users";

/** The signed-in user's avatar menu at the bottom of the sidebar; nothing on an errored session. */
export async function SidebarUserArea() {
  // Per-request data: opt out of prerendering before auth() touches crypto (JWT handling).
  await connection();
  const session = await auth();
  if (!session?.user || session.error) return null;

  const { id, name, email, image } = session.user;
  const isPro = await getUserIsPro(id);

  return <UserMenu user={{ name: name ?? null, email: email ?? null, image: image ?? null, isPro }} />;
}

export function SidebarUserAreaSkeleton() {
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
