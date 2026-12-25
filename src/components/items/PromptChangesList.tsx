import { Check } from "lucide-react";

/** "What changed" box above an optimized prompt; nothing when there are no changes listed. */
export function PromptChangesList({ changes }: { changes: string[] }) {
  if (changes.length === 0) return null;

  return (
    <div className="mb-4 rounded-md border border-white/10 bg-white/[0.03] p-3">
      <p className="text-xs font-medium tracking-wider text-neutral-400 uppercase">What changed</p>
      <ul className="mt-2 space-y-1 text-sm text-neutral-200">
        {changes.map((change) => (
          <li key={change} className="flex gap-2">
            <Check className="mt-0.5 size-3.5 shrink-0 text-prompt" aria-hidden />
            <span>{change}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
