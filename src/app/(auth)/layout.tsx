import { Suspense, type ReactNode } from "react";

import { HomeNav } from "@/components/home/HomeNav";
import { NavActions, NavActionsFallback } from "@/components/home/NavActions";

export default function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <>
      <HomeNav
        actions={
          <Suspense fallback={<NavActionsFallback />}>
            <NavActions />
          </Suspense>
        }
      />
      {/* pt-22 = the fixed nav's 64px plus the usual 24px of padding. */}
      <main className="flex flex-1 flex-col items-center justify-center gap-6 p-6 pt-22">
        {children}
      </main>
    </>
  );
}
