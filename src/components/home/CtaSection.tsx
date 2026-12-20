import Link from "next/link";
import { Reveal } from "@/components/home/Reveal";
import { GRADIENT_BUTTON, HOME_CONTAINER } from "@/components/home/styles";
import { buttonVariants } from "@/components/ui/button";
import { REGISTER_PATH } from "@/lib/auth/routes";
import { cn } from "@/lib/utils";

export function CtaSection() {
  return (
    <section aria-labelledby="cta-title" className="pb-24">
      <div className={HOME_CONTAINER}>
        <Reveal className="rounded-3xl border bg-card bg-[radial-gradient(circle_at_20%_0%,color-mix(in_oklab,var(--color-prompt)_25%,transparent),transparent_55%),radial-gradient(circle_at_85%_100%,color-mix(in_oklab,var(--color-image)_18%,transparent),transparent_55%)] px-6 py-16 text-center sm:px-12">
          <h2
            id="cta-title"
            className="text-3xl font-bold tracking-tight sm:text-4xl"
          >
            Ready to Organize Your Knowledge?
          </h2>
          <p className="mx-auto mt-4 max-w-xl text-muted-foreground sm:text-lg">
            Join developers who stopped searching and started finding.
          </p>
          <Link
            href={REGISTER_PATH}
            className={cn(
              buttonVariants({ size: "lg" }),
              GRADIENT_BUTTON,
              "mt-8 h-11 px-6",
            )}
          >
            Get Started Free
          </Link>
        </Reveal>
      </div>
    </section>
  );
}
