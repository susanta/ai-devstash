"use client";

import { Download } from "lucide-react";
import type { KeyboardEvent, MouseEvent } from "react";

import { buttonVariants } from "@/components/ui/button";
import { getItemDownloadUrl } from "@/lib/item-files";
import { cn } from "@/lib/utils";

interface FileDownloadButtonProps {
  itemId: string;
  fileName: string | null;
}

/** Direct download link for a file row. Stops the click and Enter/Space so the row doesn't open the drawer. */
export function FileDownloadButton({ itemId, fileName }: FileDownloadButtonProps) {
  function stopPropagation(event: MouseEvent | KeyboardEvent) {
    event.stopPropagation();
  }

  return (
    <a
      href={getItemDownloadUrl(itemId)}
      download={fileName ?? true}
      onClick={stopPropagation}
      onKeyDown={stopPropagation}
      aria-label={fileName ? `Download ${fileName}` : "Download file"}
      title="Download"
      className={cn(buttonVariants({ variant: "ghost", size: "icon-sm" }), "shrink-0")}
    >
      <Download />
    </a>
  );
}
