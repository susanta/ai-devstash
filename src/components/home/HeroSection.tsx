import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { ChaosIcons } from "@/components/home/ChaosIcons";
import { DashboardPreview } from "@/components/home/DashboardPreview";
import { HeroPanel } from "@/components/home/HeroPanel";
import { Reveal } from "@/components/home/Reveal";
import { Eyebrow } from "@/components/home/SectionHeader";
import {
  GRADIENT_BG,
  GRADIENT_BUTTON,
  GRADIENT_TEXT,
  HOME_CONTAINER,
} from "@/components/home/styles";
import { buttonVariants } from "@/components/ui/button";
import { REGISTER_PATH } from "@/lib/auth/routes";
import { cn } from "@/lib/utils";

export function HeroSection() {
  return (
    <section
      aria-labelledby="hero-title"
      className="relative overflow-hidden pt-32 pb-20 sm:pt-40"
    >
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(closest-side_at_30%_30%,color-mix(in_oklab,var(--color-prompt)_22%,transparent),transparent_70%),radial-gradient(closest-side_at_70%_20%,color-mix(in_oklab,var(--color-image)_14%,transparent),transparent_70%)]"
      />
      <div className={cn(HOME_CONTAINER, "relative")}>
        <HeroText />
        <Reveal className="mt-16 grid grid-cols-1 items-center gap-6 md:grid-cols-[1fr_auto_1fr]">
          <HeroPanel
            label="Your knowledge today..."
            className="bg-[radial-gradient(circle_at_50%_60%,color-mix(in_oklab,var(--color-destructive)_7%,transparent),transparent_70%)]"
          >
            <ChaosIcons />
          </HeroPanel>
          <TransformArrow />
          <HeroPanel label="...with DevStash">
            <DashboardPreview />
          </HeroPanel>
        </Reveal>
      </div>
    </section>
  );
}

function HeroText() {
  return (
    <Reveal className="mx-auto max-w-3xl text-center">
      <Eyebrow>Your developer knowledge hub</Eyebrow>
      <h1
        id="hero-title"
        className="mt-4 text-4xl font-bold tracking-tight sm:text-6xl"
      >
        Stop Losing Your{" "}
        <span className={cn("block pb-1", GRADIENT_TEXT)}>
          Developer Knowledge
        </span>
      </h1>
      <p className="mx-auto mt-6 max-w-2xl text-muted-foreground sm:text-lg">
        Snippets in VS Code, prompts buried in chat history, commands in a{" "}
        <code className="rounded bg-muted px-1.5 py-0.5 font-mono text-[0.9em] text-foreground">
          .txt
        </code>{" "}
        file, links lost in bookmarks. DevStash brings it all into one fast,
        searchable place.
      </p>
      <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
        <Link
          href={REGISTER_PATH}
          className={cn(
            buttonVariants({ size: "lg" }),
            GRADIENT_BUTTON,
            "h-11 px-6",
          )}
        >
          Get Started Free
        </Link>
        <a
          href="#features"
          className={cn(
            buttonVariants({ variant: "outline", size: "lg" }),
            "h-11 px-6",
          )}
        >
          See Features
        </a>
      </div>
    </Reveal>
  );
}

/** Points from chaos to order; turns to point down when the hero stacks on small screens. */
function TransformArrow() {
  return (
    <div aria-hidden className="flex justify-center">
      <span
        className={cn(
          "flex size-12 rotate-90 items-center justify-center rounded-full text-white shadow-lg shadow-prompt/40 md:rotate-0",
          GRADIENT_BG,
        )}
      >
        <ArrowRight className="size-5 animate-arrow-nudge motion-reduce:animate-none" />
      </span>
    </div>
  );
}
