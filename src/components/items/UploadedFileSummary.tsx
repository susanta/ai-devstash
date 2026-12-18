import { File as FileIcon, ImageIcon, X } from "lucide-react";

import { Button } from "@/components/ui/button";
import { formatFileSize, type UploadKind } from "@/lib/uploads";

interface UploadedFileSummaryProps {
  kind: UploadKind;
  fileName: string;
  fileSize: number;
  /** Blob URL of the chosen image, if there is one. */
  previewUrl: string | null;
  /** Upload progress in percent while uploading, otherwise null. */
  progress: number | null;
  onRemove: () => void;
  disabled: boolean;
}

function UploadProgress({ progress }: { progress: number }) {
  return (
    <div className="space-y-1">
      <progress
        value={progress}
        max={100}
        aria-label="Upload progress"
        className="block h-1.5 w-full appearance-none overflow-hidden rounded-full bg-muted [&::-moz-progress-bar]:bg-primary [&::-webkit-progress-bar]:bg-muted [&::-webkit-progress-value]:bg-primary [&::-webkit-progress-value]:transition-[width] [&::-webkit-progress-value]:duration-150"
      />
      <p className="text-xs text-muted-foreground">Uploading… {progress}%</p>
    </div>
  );
}

/** The chosen or uploaded file: thumbnail or icon, name, size, progress and a remove/cancel button. */
export function UploadedFileSummary({
  kind,
  fileName,
  fileSize,
  previewUrl,
  progress,
  onRemove,
  disabled,
}: UploadedFileSummaryProps) {
  const Icon = kind === "image" ? ImageIcon : FileIcon;

  return (
    <div className="flex items-start gap-3 rounded-lg border bg-muted/30 p-3">
      {previewUrl ? (
        // A local blob: preview of the chosen image; next/image can't optimize blob URLs.
        // eslint-disable-next-line @next/next/no-img-element
        <img src={previewUrl} alt="" className="size-16 shrink-0 rounded-md border object-cover" />
      ) : (
        <div className="flex size-16 shrink-0 items-center justify-center rounded-md border bg-background">
          <Icon className="size-6 text-muted-foreground" />
        </div>
      )}
      <div className="min-w-0 flex-1 space-y-2">
        <div>
          <p className="truncate text-sm font-medium">{fileName}</p>
          <p className="text-xs text-muted-foreground">{formatFileSize(fileSize)}</p>
        </div>
        {progress !== null && <UploadProgress progress={progress} />}
      </div>
      <Button
        type="button"
        variant="ghost"
        size="icon-sm"
        onClick={onRemove}
        disabled={disabled}
        aria-label={progress !== null ? "Cancel upload" : "Remove file"}
      >
        <X />
      </Button>
    </div>
  );
}
