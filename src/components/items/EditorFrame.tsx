import type { ReactNode } from "react";

import { cn } from "@/lib/utils";

interface EditorFrameProps {
  /** Header row content: tabs on the left, actions on the right. */
  header: ReactNode;
  children: ReactNode;
  invalid?: boolean;
  className?: string;
  /** Frame background; the code editor passes its theme's. */
  bodyClassName?: string;
  /** Header background and padding; the code editor passes its theme's. */
  headerClassName?: string;
}

/** Dark rounded frame with a header bar, shared by the Markdown, prompt and code editors. */
export function EditorFrame({
  header,
  children,
  invalid = false,
  className,
  bodyClassName = "bg-[#1e1e1e]",
  headerClassName = "bg-[#2d2d2d] px-2 py-1.5",
}: EditorFrameProps) {
  return (
    <div
      className={cn(
        "overflow-hidden rounded-lg border",
        bodyClassName,
        invalid && "border-destructive ring-3 ring-destructive/20",
        className,
      )}
    >
      <div className={cn("flex items-center justify-between gap-3 border-b border-white/10", headerClassName)}>
        {header}
      </div>
      {children}
    </div>
  );
}
