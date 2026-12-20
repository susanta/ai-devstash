import Link from "next/link";
import { connection } from "next/server";
import { GRADIENT_BUTTON } from "@/components/home/styles";
import { buttonVariants } from "@/components/ui/button";
import {
  DEFAULT_SIGNED_IN_PATH,
  REGISTER_PATH,
  SIGN_IN_PATH,
} from "@/lib/auth/routes";
import { getSessionUserId } from "@/lib/auth/session";
import { cn } from "@/lib/utils";

const PRIMARY = cn(buttonVariants({ size: "lg" }), GRADIENT_BUTTON);

/** Nav links for the visitor: Dashboard when signed in, otherwise Sign In and Get Started. */
export async function NavActions() {
  // Reading the session needs the request; without this, prerendering trips over auth's crypto.
  await connection();
  const userId = await getSessionUserId();

  if (userId) {
    return (
      <Link href={DEFAULT_SIGNED_IN_PATH} className={PRIMARY}>
        Dashboard
      </Link>
    );
  }

  return (
    <>
      <Link
        href={SIGN_IN_PATH}
        className={buttonVariants({ variant: "ghost", size: "lg" })}
      >
        Sign In
      </Link>
      <Link href={REGISTER_PATH} className={PRIMARY}>
        Get Started
      </Link>
    </>
  );
}

/** Same footprint as the signed-out links while the session is read. */
export function NavActionsFallback() {
  return <div className="h-9 w-44" aria-hidden />;
}
