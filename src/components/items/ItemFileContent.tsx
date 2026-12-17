"use client";

import { Download, File as FileIcon, ImageOff } from "lucide-react";
import { useState } from "react";

import { buttonVariants } from "@/components/ui/button";
import { formatFileSize } from "@/lib/uploads";
import { cn } from "@/lib/utils";
import type { ItemDetail } from "@/types/item";

function getDownloadUrl(itemId: string, inline = false): string {
  const url = `/api/items/${encodeURIComponent(itemId)}/download`;
  return inline ? `${url}?inline=1` : url;
}

function ImagePreview({ item }: { item: ItemDetail }) {
  const [failed, setFailed] = useState(false);
  if (failed) {
    return (
      <div className="flex h-40 items-center justify-center gap-2 rounded-lg border bg-muted/30 text-sm text-muted-foreground">
        <ImageOff className="size-4" />
        Preview unavailable
      </div>
    );
  }
  return (
    // Served by our download proxy (auth + sandbox headers); next/image would need it as a remote pattern.
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={getDownloadUrl(item.id, true)}
      alt={item.title}
      onError={() => setFailed(true)}
      className="max-h-80 w-full rounded-lg border bg-muted/30 object-contain"
    />
  );
}

/** File and image items in the drawer: image preview, file name and size, and a download button. */
export function ItemFileContent({ item }: { item: ItemDetail }) {
  return (
    <div className="space-y-3">
      {item.typeName === "image" && <ImagePreview item={item} />}
      <div className="flex items-center gap-3 rounded-lg border bg-background px-4 py-3">
        <FileIcon className="size-4 shrink-0 text-muted-foreground" />
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm">{item.fileName}</p>
          {item.fileSize !== null && (
            <p className="text-xs text-muted-foreground">{formatFileSize(item.fileSize)}</p>
          )}
        </div>
        <a
          href={getDownloadUrl(item.id)}
          download={item.fileName ?? true}
          className={cn(buttonVariants({ variant: "outline", size: "sm" }), "shrink-0")}
        >
          <Download />
          Download
        </a>
      </div>
    </div>
  );
}
