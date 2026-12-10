import { Suspense } from "react";
import { redirect } from "next/navigation";

import { auth } from "@/auth";
import { UserAvatar } from "@/components/shared/UserAvatar";
import { Skeleton } from "@/components/ui/skeleton";
import { SIGN_IN_PATH } from "@/lib/auth/routes";

async function ProfileDetails() {
  const session = await auth();
  if (!session?.user) redirect(SIGN_IN_PATH);

  const { name, email, image } = session.user;

  return (
    <div className="flex items-center gap-4">
      <UserAvatar name={name} email={email} image={image} className="size-16 text-lg" />
      <div className="grid gap-1">
        <p className="text-lg font-medium">{name ?? "Unnamed user"}</p>
        <p className="text-sm text-muted-foreground">{email}</p>
      </div>
    </div>
  );
}

function ProfileDetailsSkeleton() {
  return (
    <div className="flex items-center gap-4">
      <Skeleton className="size-16 rounded-full" />
      <div className="grid gap-2">
        <Skeleton className="h-5 w-40" />
        <Skeleton className="h-4 w-56" />
      </div>
    </div>
  );
}

export default function ProfilePage() {
  return (
    <div className="grid max-w-2xl gap-6">
      <h1 className="text-2xl font-semibold tracking-tight">Profile</h1>
      <Suspense fallback={<ProfileDetailsSkeleton />}>
        <ProfileDetails />
      </Suspense>
    </div>
  );
}
