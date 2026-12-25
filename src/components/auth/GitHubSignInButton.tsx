import { signInWithGitHub } from "@/actions/auth";
import { GitHubIcon } from "@/components/auth/GitHubIcon";
import { Button } from "@/components/ui/button";

interface GitHubSignInButtonProps {
  callbackUrl: string;
  label?: string;
}

export function GitHubSignInButton({ callbackUrl, label = "Sign in with GitHub" }: GitHubSignInButtonProps) {
  return (
    <form action={signInWithGitHub}>
      {/* Autofill extensions add attributes (e.g. wfd-id) to inputs before hydration. */}
      <input type="hidden" name="callbackUrl" value={callbackUrl} suppressHydrationWarning />
      <Button type="submit" variant="outline" className="w-full">
        <GitHubIcon className="size-4" />
        {label}
      </Button>
    </form>
  );
}
