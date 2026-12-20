import Link from "next/link";
import { cacheLife } from "next/cache";
import { Logo } from "@/components/home/Logo";
import { HOME_CONTAINER } from "@/components/home/styles";
import { FOOTER_LINK_GROUPS } from "@/lib/constants/homepage";
import { cn } from "@/lib/utils";

const FOOTER_LINK_CLASSES =
  "rounded-sm text-sm text-muted-foreground transition-colors outline-none hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring";

export function HomeFooter() {
  return (
    <footer className="border-t bg-card/40">
      <div
        className={cn(
          HOME_CONTAINER,
          "flex flex-col gap-10 py-12 sm:flex-row sm:justify-between",
        )}
      >
        <div className="max-w-xs">
          <Logo />
          <p className="mt-4 text-sm text-muted-foreground">
            One hub for your developer knowledge.
          </p>
        </div>
        <nav aria-label="Footer" className="grid grid-cols-2 gap-10 sm:gap-16">
          {FOOTER_LINK_GROUPS.map((group) => (
            <div key={group.title}>
              <h3 className="text-sm font-semibold">{group.title}</h3>
              <ul className="mt-4 space-y-3">
                {group.links.map((link) => (
                  <li key={link.href}>
                    {/* In-page anchors stay plain links; routes go through next/link. */}
                    {link.href.startsWith("#") ? (
                      <a href={link.href} className={FOOTER_LINK_CLASSES}>
                        {link.label}
                      </a>
                    ) : (
                      <Link href={link.href} className={FOOTER_LINK_CLASSES}>
                        {link.label}
                      </Link>
                    )}
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </nav>
      </div>
      <div
        className={cn(
          HOME_CONTAINER,
          "border-t py-6 text-sm text-muted-foreground",
        )}
      >
        <p>
          &copy; <CopyrightYear /> DevStash. All rights reserved.
        </p>
      </div>
    </footer>
  );
}

/** Cached so the static page can show the current year without reading the request. */
async function CopyrightYear() {
  "use cache";
  cacheLife("days");
  return new Date().getFullYear();
}
