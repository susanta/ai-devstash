import Link from "next/link";
import { Layers } from "lucide-react";
import { GRADIENT_BG } from "@/components/home/styles";
import { cn } from "@/lib/utils";

export function Logo() {
  return (
    <Link
      href="/"
      aria-label="DevStash home"
      className="flex items-center gap-2 rounded-lg outline-none focus-visible:ring-2 focus-visible:ring-ring"
    >
      <span
        className={cn(
          "flex size-8 items-center justify-center rounded-lg text-white",
          GRADIENT_BG,
        )}
      >
        <Layers className="size-4" aria-hidden />
      </span>
      <span className="font-semibold">DevStash</span>
    </Link>
  );
}
