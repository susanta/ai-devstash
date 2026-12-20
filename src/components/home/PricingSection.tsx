import { PricingPlans } from "@/components/home/PricingPlans";
import { SectionHeader } from "@/components/home/SectionHeader";
import { HOME_CONTAINER, HOME_SECTION } from "@/components/home/styles";

export function PricingSection() {
  return (
    <section
      id="pricing"
      aria-labelledby="pricing-title"
      className={HOME_SECTION}
    >
      <div className={HOME_CONTAINER}>
        <SectionHeader
          id="pricing-title"
          eyebrow="Pricing"
          title="Simple pricing, no surprises"
          lead="Start free. Upgrade when your stash outgrows it."
        />
        <PricingPlans />
      </div>
    </section>
  );
}
