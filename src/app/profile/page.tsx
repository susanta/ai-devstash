import { Suspense } from "react";
import { redirect } from "next/navigation";
import { KeyRound, TriangleAlert } from "lucide-react";

import { auth } from "@/auth";
import { SectionHeader } from "@/components/dashboard/SectionHeader";
import { ChangePasswordForm } from "@/components/profile/ChangePasswordForm";
import { DeleteAccountDialog } from "@/components/profile/DeleteAccountDialog";
import { ProfileInfo, ProfileInfoSkeleton } from "@/components/profile/ProfileInfo";
import { ProfileStats, ProfileStatsSkeleton } from "@/components/profile/ProfileStats";
import { Card } from "@/components/ui/card";
import { SIGN_IN_PATH } from "@/lib/auth/routes";
import { getProfileUser } from "@/lib/db/users";

async function ProfileContent() {
  const session = await auth();
  const userId = session?.user?.id;
  if (!userId) redirect(SIGN_IN_PATH);

  const user = await getProfileUser(userId);
  if (!user) redirect(SIGN_IN_PATH);

  return (
    <>
      <ProfileInfo user={user} />
      <Suspense fallback={<ProfileStatsSkeleton />}>
        <ProfileStats userId={userId} />
      </Suspense>
      {user.hasPassword && (
        <section>
          <SectionHeader title="Change password" icon={KeyRound} />
          <Card className="px-6">
            <ChangePasswordForm />
          </Card>
        </section>
      )}
      <section>
        <SectionHeader title="Danger zone" icon={TriangleAlert} />
        <Card className="flex-row items-center justify-between gap-4 border-destructive/40 px-6">
          <div className="grid gap-1">
            <p className="text-sm font-medium">Delete account</p>
            <p className="text-sm text-muted-foreground">
              Permanently delete your account and everything in it.
            </p>
          </div>
          <DeleteAccountDialog />
        </Card>
      </section>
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
