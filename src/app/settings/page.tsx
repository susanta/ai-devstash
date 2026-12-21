import { Suspense } from "react";
import { redirect } from "next/navigation";
import { KeyRound, SquareCode, TriangleAlert } from "lucide-react";

import { SectionHeader } from "@/components/dashboard/SectionHeader";
import { ChangePasswordForm } from "@/components/profile/ChangePasswordForm";
import { DeleteAccountDialog } from "@/components/profile/DeleteAccountDialog";
import { BillingSection } from "@/components/settings/BillingSection";
import { EditorPreferencesForm } from "@/components/settings/EditorPreferencesForm";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { SIGN_IN_PATH } from "@/lib/auth/routes";
import { getSessionUserId } from "@/lib/auth/session";
import { getProfileUser } from "@/lib/db/users";

/**
 * Editor preferences, billing, then account actions: change password (accounts with a
 * password only) and delete account.
 */
async function SettingsContent() {
  const userId = await getSessionUserId();
  if (!userId) redirect(SIGN_IN_PATH);

  const user = await getProfileUser(userId);
  if (!user) redirect(SIGN_IN_PATH);

  return (
    <>
      <section>
        <SectionHeader title="Editor preferences" icon={SquareCode} />
        <Card className="px-6">
          <EditorPreferencesForm />
        </Card>
      </section>
      <BillingSection userId={userId} />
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

function SettingsContentSkeleton() {
  return (
    <>
      <Skeleton className="h-80 w-full rounded-xl" />
      <Skeleton className="h-40 w-full rounded-xl" />
      <Skeleton className="h-64 w-full rounded-xl" />
      <Skeleton className="h-24 w-full rounded-xl" />
    </>
  );
}

export default function SettingsPage() {
  return (
    <div className="grid max-w-2xl gap-8">
      <h1 className="text-2xl font-semibold tracking-tight">Settings</h1>
      <Suspense fallback={<SettingsContentSkeleton />}>
        <SettingsContent />
      </Suspense>
    </div>
  );
}
