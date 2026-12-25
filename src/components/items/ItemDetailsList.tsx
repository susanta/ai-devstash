import type { ReactNode } from "react";

import type { ItemDetail } from "@/types/item";

const DATE_FORMAT = new Intl.DateTimeFormat("en-US", {
  month: "short",
  day: "numeric",
  year: "numeric",
});

function DetailRow({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-4">
      <dt className="text-muted-foreground">{label}</dt>
      <dd className="text-right">{children}</dd>
    </div>
  );
}

/** Dates and type info; `showLanguage` is off in edit mode, where language is an input. */
export function ItemDetailsList({ item, showLanguage = true }: { item: ItemDetail; showLanguage?: boolean }) {
  return (
    <dl className="space-y-3 rounded-lg border p-4">
      <DetailRow label="Created">{DATE_FORMAT.format(new Date(item.createdAt))}</DetailRow>
      <DetailRow label="Updated">{DATE_FORMAT.format(new Date(item.updatedAt))}</DetailRow>
      {showLanguage && item.language && (
        <DetailRow label="Language">
          <span className="font-mono text-xs">{item.language}</span>
        </DetailRow>
      )}
      <DetailRow label="Content type">
        <span className="font-mono text-xs">{item.contentType}</span>
      </DetailRow>
    </dl>
  );
}
