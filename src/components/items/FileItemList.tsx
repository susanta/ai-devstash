import {
  File,
  FileBraces,
  FileCode,
  FileCog,
  FileSpreadsheet,
  FileText,
  Pin,
  Star,
  type LucideIcon,
} from "lucide-react";

import { Skeleton } from "@/components/ui/skeleton";
import { FileDownloadButton } from "@/components/items/FileDownloadButton";
import { ItemDrawerTrigger } from "@/components/items/ItemDrawerTrigger";
import { formatShortDate } from "@/lib/dashboard";
import type { DashboardItem } from "@/lib/db/items";
import { getFileIconKind, type FileIconKind } from "@/lib/item-files";
import { formatFileSize } from "@/lib/uploads";

const FILE_ICONS: Readonly<Record<FileIconKind, LucideIcon>> = {
  text: FileText,
  json: FileBraces,
  code: FileCode,
  config: FileCog,
  spreadsheet: FileSpreadsheet,
  file: File,
};

// From sm: name | size | uploaded | download. On mobile size and date stack under the name.
const ROW_COLUMNS = "sm:grid sm:grid-cols-[minmax(0,1fr)_6rem_7rem_2rem] sm:gap-4";
const LIST_CLASSES = "overflow-hidden rounded-xl border bg-card";

function FileRow({ item }: { item: DashboardItem }) {
  const Icon = FILE_ICONS[getFileIconKind(item.fileName)];
  const size = item.fileSize !== null ? formatFileSize(item.fileSize) : "â€”";
  const uploaded = formatShortDate(item.createdAt);

  return (
    <li className="border-b last:border-b-0">
      <ItemDrawerTrigger
        itemId={item.id}
        className="rounded-none focus-visible:ring-inset focus-visible:ring-offset-0"
      >
        <div className={`flex items-center gap-3 px-4 py-3 transition-colors hover:bg-muted/50 ${ROW_COLUMNS}`}>
          <div className="flex min-w-0 flex-1 items-center gap-3">
            <div className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-file/15 text-file">
              <Icon className="size-5" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <p className="truncate font-medium">{item.title}</p>
                {item.isPinned && <Pin className="size-3.5 shrink-0 text-muted-foreground" />}
                {item.isFavorite && <Star className="size-3.5 shrink-0 fill-note text-note" />}
              </div>
              {item.fileName && (
                <p className="truncate text-xs text-muted-foreground">{item.fileName}</p>
              )}
              <p className="text-xs text-muted-foreground sm:hidden">
                {size} Â· {uploaded}
              </p>
            </div>
          </div>
          <span className="hidden text-sm text-muted-foreground sm:block">{size}</span>
          <span className="hidden text-sm text-muted-foreground sm:block">{uploaded}</span>
          <FileDownloadButton itemId={item.id} fileName={item.fileName} />
        </div>
      </ItemDrawerTrigger>
    </li>
  );
}

function FileListHeader() {
  return (
    <div
      aria-hidden
      className={`hidden border-b px-4 py-2 text-xs font-medium text-muted-foreground ${ROW_COLUMNS}`}
    >
      <span>Name</span>
      <span>Size</span>
      <span>Uploaded</span>
      <span />
    </div>
  );
}

interface FileItemListProps {
  items: DashboardItem[];
}

/** Single-column list of file items: icon, name, size, upload date and a download button per row. */
export function FileItemList({ items }: FileItemListProps) {
  return (
    <div className={LIST_CLASSES}>
      <FileListHeader />
      <ul>
        {items.map((item) => (
          <FileRow key={item.id} item={item} />
        ))}
      </ul>
    </div>
  );
}

export function FileItemListSkeleton({ count }: { count: number }) {
  return (
    <div className={LIST_CLASSES}>
      {Array.from({ length: count }, (_, i) => (
        <div key={i} className="flex items-center gap-3 border-b px-4 py-3 last:border-b-0">
          <Skeleton className="size-9 rounded-lg" />
          <div className="flex-1 space-y-2">
            <Skeleton className="h-4 w-1/3" />
            <Skeleton className="h-3 w-1/4" />
          </div>
          <Skeleton className="size-7" />
        </div>
      ))}
    </div>
  );
}
