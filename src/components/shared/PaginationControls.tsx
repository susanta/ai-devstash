import Link from "next/link";
import { ChevronLeft, ChevronRight } from "lucide-react";

import { buttonVariants } from "@/components/ui/button";
import { Pagination, PaginationContent, PaginationEllipsis, PaginationItem } from "@/components/ui/pagination";
import { getPageHref, getPageList } from "@/lib/pagination";
import { cn } from "@/lib/utils";

interface PaginationControlsProps {
  /** The list's path without a query string, e.g. "/items/snippets" */
  pathname: string;
  currentPage: number;
  totalPages: number;
}

/**
 * Numbered page links with Previous / Next for a server-rendered list; hidden when there's
 * only one page. Previous and Next are greyed out and not links at either end.
 */
export function PaginationControls({ pathname, currentPage, totalPages }: PaginationControlsProps) {
  if (totalPages <= 1) return null;

  return (
    <Pagination>
      <PaginationContent>
        <PaginationItem>
          <StepLink pathname={pathname} page={currentPage - 1} disabled={currentPage <= 1} direction="previous" />
        </PaginationItem>
        {getPageList(currentPage, totalPages).map((entry, index) => (
          <PaginationItem key={entry === "ellipsis" ? `ellipsis-${index}` : entry}>
            {entry === "ellipsis" ? (
              <PaginationEllipsis />
            ) : (
              <Link
                href={getPageHref(pathname, entry)}
                aria-current={entry === currentPage ? "page" : undefined}
                aria-label={`Page ${entry}`}
                className={buttonVariants({ variant: entry === currentPage ? "outline" : "ghost", size: "icon" })}
              >
                {entry}
              </Link>
            )}
          </PaginationItem>
        ))}
        <PaginationItem>
          <StepLink pathname={pathname} page={currentPage + 1} disabled={currentPage >= totalPages} direction="next" />
        </PaginationItem>
      </PaginationContent>
    </Pagination>
  );
}

interface StepLinkProps {
  pathname: string;
  page: number;
  disabled: boolean;
  direction: "previous" | "next";
}

function StepLink({ pathname, page, disabled, direction }: StepLinkProps) {
  const isPrevious = direction === "previous";
  const label = isPrevious ? "Previous" : "Next";
  const className = cn(buttonVariants({ variant: "ghost" }), isPrevious ? "pl-1.5" : "pr-1.5");
  const content = (
    <>
      {isPrevious && <ChevronLeft />}
      <span className="hidden sm:block">{label}</span>
      {!isPrevious && <ChevronRight />}
    </>
  );

  if (disabled) {
    return (
      <span aria-disabled="true" aria-label={`${label} page`} className={cn(className, "pointer-events-none opacity-50")}>
        {content}
      </span>
    );
  }
  return (
    <Link href={getPageHref(pathname, page)} aria-label={`${label} page`} className={className}>
      {content}
    </Link>
  );
}
