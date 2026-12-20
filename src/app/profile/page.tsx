import { Suspense } from "react";
import { redirect } from "next/navigation";

import { ProfileInfo, ProfileInfoSkeleton } from "@/components/profile/ProfileInfo";
import { ProfileStats, ProfileStatsSkeleton } from "@/components/profile/ProfileStats";
import { SIGN_IN_PATH } from "@/lib/auth/routes";
import { getSessionUserId } from "@/lib/auth/session";
import { getProfileUser } from "@/lib/db/users";

async function ProfileContent() {
  const userId = await getSessionUserId();
  if (!userId) redirect(SIGN_IN_PATH);

  const user = await getProfileUser(userId);
  if (!user) redirect(SIGN_IN_PATH);

  return (
    <>
      <ProfileInfo user={user} />
      <Suspense fallback={<ProfileStatsSkeleton />}>
        <ProfileStats userId={userId} />
      </Suspense>
    </>
  );
}

export default function ProfilePage() {
  return (
    <div className="grid max-w-2xl gap-8">
      <h1 className="text-2xl font-semibold tracking-tight">Profile</h1>
      <Suspense fallback={<ProfileInfoSkeleton />}>
        <ProfileContent />
      </Suspense>
    </div>
  );
}
