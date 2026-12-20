import { Suspense } from "react";
import type { Metadata } from "next";
import { AiSection } from "@/components/home/AiSection";
import { CtaSection } from "@/components/home/CtaSection";
import { FeaturesSection } from "@/components/home/FeaturesSection";
import { HeroSection } from "@/components/home/HeroSection";
import { HomeFooter } from "@/components/home/HomeFooter";
import { HomeNav } from "@/components/home/HomeNav";
import { NavActions, NavActionsFallback } from "@/components/home/NavActions";
import { PricingSection } from "@/components/home/PricingSection";

export const metadata: Metadata = {
  title: "DevStash — Stop Losing Your Developer Knowledge",
  description:
    "DevStash is one fast, searchable hub for your code snippets, AI prompts, commands, notes, files, images and links.",
};

export default function HomePage() {
  return (
    <>
      <a
        href="#main"
        className="sr-only z-60 rounded-md bg-background px-4 py-2 text-sm focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:ring-2 focus:ring-ring"
      >
        Skip to content
      </a>
      <HomeNav
        actions={
          <Suspense fallback={<NavActionsFallback />}>
            <NavActions />
          </Suspense>
        }
      />
      <main id="main">
        <HeroSection />
        <FeaturesSection />
        <AiSection />
        <PricingSection />
        <CtaSection />
      </main>
      <HomeFooter />
    </>
  );
}
