import Link from "next/link";

import { AuthCard, AuthDivider } from "@/components/auth/AuthCard";
import { GitHubSignInButton } from "@/components/auth/GitHubSignInButton";
import { RegisterForm } from "@/components/auth/RegisterForm";
import { DEFAULT_SIGNED_IN_PATH, SIGN_IN_PATH } from "@/lib/auth/routes";

export default function RegisterPage() {
  return (
    <AuthCard
      title="Create an account"
      description="Start stashing your developer knowledge"
      footer={
        <p>
          Already have an account?{" "}
          <Link href={SIGN_IN_PATH} className="font-medium text-foreground hover:underline">
            Sign in
          </Link>
        </p>
      }
    >
      <GitHubSignInButton callbackUrl={DEFAULT_SIGNED_IN_PATH} label="Continue with GitHub" />
      <AuthDivider />
      <RegisterForm />
    </AuthCard>
  );
}
