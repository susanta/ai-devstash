"use client";

import { ImageOff } from "lucide-react";
import { useState } from "react";

import { getItemDownloadUrl } from "@/lib/item-files";

interface ImageThumbnailProps {
  itemId: string;
  alt: string;
}

/** 16:9 image that fills its box (may crop) and zooms slightly when the parent card is hovered. */
export function ImageThumbnail({ itemId, alt }: ImageThumbnailProps) {
  const [failed, setFailed] = useState(false);

  return (
    <div className="relative aspect-video overflow-hidden bg-muted/30">
      {failed ? (
        <div className="flex size-full items-center justify-center gap-2 text-sm text-muted-foreground">
          <ImageOff className="size-4" />
          Preview unavailable
        </div>
      ) : (
        // Served by our download proxy (auth + sandbox headers); next/image would need it as a remote pattern.
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={getItemDownloadUrl(itemId, true)}
          alt={alt}
          loading="lazy"
          onError={() => setFailed(true)}
          className="size-full object-cover transition-transform duration-300 group-hover/card:scale-105"
        />
      )}
    </div>
  );
}
