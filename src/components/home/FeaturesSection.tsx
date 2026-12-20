import { Reveal } from "@/components/home/Reveal";
import { SectionHeader } from "@/components/home/SectionHeader";
import { HOME_CONTAINER, HOME_SECTION } from "@/components/home/styles";
import { Card } from "@/components/ui/card";
import {
  ITEM_TYPE_BG_COLORS,
  ITEM_TYPE_DOT_COLORS,
  ITEM_TYPE_RING_COLORS,
  ITEM_TYPE_TEXT_COLORS,
} from "@/lib/constants/item-types";
import { FEATURES, type Feature } from "@/lib/constants/homepage";
import { cn } from "@/lib/utils";

export function FeaturesSection() {
  return (
    <section
      id="features"
      aria-labelledby="features-title"
      className={HOME_SECTION}
    >
      <div className={HOME_CONTAINER}>
        <SectionHeader
          id="features-title"
          eyebrow="Features"
          title="Everything you reach for, in one place"
          lead="Every kind of developer knowledge gets its own home, color and shortcut."
        />
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {FEATURES.map((feature) => (
            <Reveal key={feature.title}>
              <FeatureCard feature={feature} />
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}

function FeatureCard({
  feature: { title, description, icon: Icon, type },
}: {
  feature: Feature;
}) {
  return (
    <Card
      className={cn(
        "relative h-full gap-0 px-6 pt-7 pb-6 transition duration-200 hover:-translate-y-1",
        ITEM_TYPE_RING_COLORS[type],
      )}
    >
      <div
        aria-hidden
        className={cn(
          "absolute inset-x-0 top-0 h-1",
          ITEM_TYPE_DOT_COLORS[type],
        )}
      />
      <span
        className={cn(
          "flex size-11 items-center justify-center rounded-xl",
          ITEM_TYPE_BG_COLORS[type],
          ITEM_TYPE_TEXT_COLORS[type],
        )}
      >
        <Icon className="size-5" aria-hidden />
      </span>
      <h3 className="mt-5 text-lg font-semibold">{title}</h3>
      <p className="mt-2 text-muted-foreground">{description}</p>
    </Card>
  );
}
