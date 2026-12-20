import { Reveal } from "@/components/home/Reveal";

interface SectionHeaderProps {
  id: string;
  eyebrow: string;
  title: string;
  lead: string;
}

/** Centered eyebrow, heading and lead for a homepage section; `id` labels the section. */
export function SectionHeader({
  id,
  eyebrow,
  title,
  lead,
}: SectionHeaderProps) {
  return (
    <Reveal className="mx-auto mb-12 max-w-2xl text-center">
      <Eyebrow>{eyebrow}</Eyebrow>
      <h2
        id={id}
        className="mt-3 text-3xl font-bold tracking-tight sm:text-4xl"
      >
        {title}
      </h2>
      <p className="mt-4 text-muted-foreground sm:text-lg">{lead}</p>
    </Reveal>
  );
}

export function Eyebrow({ children }: { children: React.ReactNode }) {
  return (
    <p className="text-xs font-semibold tracking-widest text-prompt uppercase">
      {children}
    </p>
  );
}
