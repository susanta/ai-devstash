import { Sparkles } from "lucide-react";
import { Checklist } from "@/components/home/Checklist";
import { Reveal } from "@/components/home/Reveal";
import {
  GRADIENT_BG,
  HOME_CONTAINER,
  HOME_SECTION,
} from "@/components/home/styles";
import { Badge } from "@/components/ui/badge";
import { AI_FEATURES, AI_TAGS } from "@/lib/constants/homepage";
import { cn } from "@/lib/utils";

type TokenKind = "keyword" | "function" | "type" | "number";
type Token = string | [string, TokenKind];

const TOKEN_CLASSES: Record<TokenKind, string> = {
  keyword: "text-violet-400",
  function: "text-sky-400",
  type: "text-amber-300",
  number: "text-orange-400",
};

const CODE_LINES: Token[][] = [
  [
    ["export function", "keyword"],
    " ",
    ["useDebounce", "function"],
    "<",
    ["T", "type"],
    ">(value: ",
    ["T", "type"],
    ", delay = ",
    ["300", "number"],
    ") {",
  ],
  [
    "  ",
    ["const", "keyword"],
    " [debounced, setDebounced] = ",
    ["useState", "function"],
    "(value);",
  ],
  [],
  ["  ", ["useEffect", "function"], "(() => {"],
  ["    ", ["const", "keyword"], " id = ", ["setTimeout", "function"], "("],
  ["      () => ", ["setDebounced", "function"], "(value),"],
  ["      delay,"],
  ["    );"],
  [
    "    ",
    ["return", "keyword"],
    " () => ",
    ["clearTimeout", "function"],
    "(id);",
  ],
  ["  }, [value, delay]);"],
  [],
  ["  ", ["return", "keyword"], " debounced;"],
  ["}"],
];

/**
 * Wrapped lines get a hanging indent 2ch past their own indentation (static classes, keyed by
 * leading spaces, so Tailwind can see them); the indentation itself comes from the padding.
 */
const INDENT_CLASSES: Record<number, string> = {
  0: "pl-[2ch]",
  2: "pl-[4ch]",
  4: "pl-[6ch]",
  6: "pl-[8ch]",
};

/** Splits a line's leading spaces off its first token so they can become padding. */
function splitIndent(tokens: Token[]): { indent: number; tokens: Token[] } {
  const [first, ...rest] = tokens;
  if (typeof first !== "string") return { indent: 0, tokens };
  const trimmed = first.trimStart();
  return {
    indent: first.length - trimmed.length,
    tokens: trimmed ? [trimmed, ...rest] : rest,
  };
}

/** Stagger for the AI tags as the editor fades in (static classes so Tailwind can see them). */
const TAG_DELAYS = [
  "delay-200",
  "delay-350",
  "delay-500",
  "delay-650",
  "delay-800",
];

export function AiSection() {
  return (
    <section
      aria-labelledby="ai-title"
      className={cn(HOME_SECTION, "bg-card/40")}
    >
      <div
        className={cn(
          HOME_CONTAINER,
          "grid grid-cols-1 items-center gap-12 lg:grid-cols-2",
        )}
      >
        <Reveal>
          <Badge className={cn("text-white", GRADIENT_BG)}>Pro Feature</Badge>
          <h2
            id="ai-title"
            className="mt-4 text-3xl font-bold tracking-tight sm:text-4xl"
          >
            Let AI do the busywork
          </h2>
          <p className="mt-4 mb-8 text-muted-foreground sm:text-lg">
            DevStash reads what you save and keeps it organized for you.
          </p>
          <Checklist items={AI_FEATURES} />
        </Reveal>
        <Reveal className="min-w-0">
          <EditorMockup />
        </Reveal>
      </div>
    </section>
  );
}

function EditorMockup() {
  return (
    <figure className="overflow-hidden rounded-2xl border bg-[#1e1e1e] shadow-2xl shadow-black/50">
      <figcaption className="sr-only">
        Example: AI generated tags for a code snippet
      </figcaption>
      <div
        className="flex items-center gap-2 bg-[#2d2d2d] px-4 py-3"
        aria-hidden
      >
        <span className="size-3 rounded-full bg-red-500/80" />
        <span className="size-3 rounded-full bg-yellow-500/80" />
        <span className="size-3 rounded-full bg-green-500/80" />
        <span className="ml-2 font-mono text-xs text-muted-foreground">
          useDebounce.ts
        </span>
      </div>
      <pre className="p-4 font-mono text-[11px] leading-relaxed text-neutral-200 sm:p-5 sm:text-sm">
        <code>
          {CODE_LINES.map((line, index) => {
            const { indent, tokens } = splitIndent(line);
            return (
              <span
                key={index}
                className={cn(
                  "block min-h-[1lh] -indent-[2ch] break-words whitespace-pre-wrap",
                  INDENT_CLASSES[indent],
                )}
              >
                {tokens.map((token, i) =>
                  typeof token === "string" ? (
                    token
                  ) : (
                    <span key={i} className={TOKEN_CLASSES[token[1]]}>
                      {token[0]}
                    </span>
                  ),
                )}
              </span>
            );
          })}
        </code>
      </pre>
      <div className="flex flex-wrap items-center gap-2 border-t border-white/10 px-5 py-4">
        <span className="mr-1 flex items-center gap-1.5 text-xs font-medium text-prompt">
          <Sparkles className="size-3.5" aria-hidden />
          AI Generated Tags
        </span>
        {AI_TAGS.map((tag, i) => (
          <span
            key={tag}
            className={cn(
              "rounded-full border border-prompt/30 bg-prompt/10 px-2.5 py-0.5 font-mono text-xs text-prompt",
              "fill-mode-both duration-300 group-data-[state=shown]/reveal:animate-in group-data-[state=shown]/reveal:fade-in group-data-[state=shown]/reveal:zoom-in-75",
              TAG_DELAYS[i],
            )}
          >
            {tag}
          </span>
        ))}
      </div>
    </figure>
  );
}
