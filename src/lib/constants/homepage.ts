import {
  AppWindow,
  BookOpenText,
  Bookmark,
  Code,
  CodeXml,
  File,
  FileText,
  FolderOpen,
  GitBranch,
  Hash,
  Search,
  Sparkles,
  SquareTerminal,
  Terminal,
  type LucideIcon,
} from "lucide-react";
import { FREE_COLLECTION_LIMIT, FREE_ITEM_LIMIT } from "@/lib/pricing";
import { REGISTER_PATH, SIGN_IN_PATH } from "@/lib/auth/routes";

export interface HomeLink {
  label: string;
  href: string;
}

/** Homepage sections; rooted at `/` so they also work from the auth pages' nav. */
export const HOME_NAV_LINKS: HomeLink[] = [
  { label: "Features", href: "/#features" },
  { label: "Pricing", href: "/#pricing" },
];

/** Generic stand-ins for the tools developers scatter knowledge across (not their real logos). */
export interface ChaosIcon {
  label: string;
  icon: LucideIcon;
  colorClass: string;
}

export const CHAOS_ICONS: ChaosIcon[] = [
  { label: "Notion", icon: BookOpenText, colorClass: "text-neutral-200" },
  { label: "GitHub", icon: GitBranch, colorClass: "text-neutral-100" },
  { label: "Slack", icon: Hash, colorClass: "text-rose-500" },
  { label: "VS Code", icon: CodeXml, colorClass: "text-sky-500" },
  { label: "Browser tabs", icon: AppWindow, colorClass: "text-violet-400" },
  { label: "Terminal", icon: SquareTerminal, colorClass: "text-cyan-500" },
  { label: "Text file", icon: FileText, colorClass: "text-slate-300" },
  { label: "Bookmark", icon: Bookmark, colorClass: "text-amber-500" },
];

/** Item types listed in the hero's dashboard preview sidebar (all system types). */
export const PREVIEW_SIDEBAR_TYPES = [
  "snippet",
  "prompt",
  "command",
  "note",
  "file",
  "image",
  "link",
];

export const PREVIEW_CARDS: { title: string; type: string }[] = [
  { title: "useDebounce", type: "snippet" },
  { title: "Code review", type: "prompt" },
  { title: "git reset", type: "command" },
  { title: "Interview prep", type: "note" },
  { title: "Diagram", type: "image" },
  { title: "Docs link", type: "link" },
];

export interface Feature {
  title: string;
  description: string;
  icon: LucideIcon;
  /** Item type whose color the card uses. */
  type: string;
}

export const FEATURES: Feature[] = [
  {
    title: "Code Snippets",
    description:
      "Save reusable code with syntax highlighting for every language you write.",
    icon: Code,
    type: "snippet",
  },
  {
    title: "AI Prompts",
    description:
      "Keep your best prompts, system messages and workflows out of chat history.",
    icon: Sparkles,
    type: "prompt",
  },
  {
    title: "Instant Search",
    description:
      "Find anything by title, content, tag or type with a single keyboard shortcut.",
    icon: Search,
    type: "link",
  },
  {
    title: "Commands",
    description:
      "Stop digging through shell history. Copy the exact command in one click.",
    icon: Terminal,
    type: "command",
  },
  {
    title: "Files & Docs",
    description:
      "Upload context files, configs and images next to the notes that explain them.",
    icon: File,
    type: "file",
  },
  {
    title: "Collections",
    description:
      'Group mixed items into collections like "React Patterns" or "Interview Prep".',
    icon: FolderOpen,
    type: "note",
  },
];

export const AI_FEATURES = [
  "Auto-tag suggestions for every new item",
  "One-line summaries of long notes and files",
  '"Explain this code" for any snippet',
  "Prompt optimizer that sharpens your AI prompts",
];

export const AI_TAGS = [
  "react",
  "hooks",
  "typescript",
  "debounce",
  "performance",
];

export interface Plan {
  name: string;
  description: string;
  features: string[];
  cta: HomeLink;
  featured?: boolean;
}

export const FREE_PLAN: Plan = {
  name: "Free",
  description: "For trying DevStash and small personal stashes.",
  features: [
    `${FREE_ITEM_LIMIT} items`,
    `${FREE_COLLECTION_LIMIT} collections`,
    "Snippets, prompts, commands, notes and links",
    "Basic search",
  ],
  cta: { label: "Start for free", href: REGISTER_PATH },
};

// Upgrade starts from Settings → Billing; signed-out visitors go through sign-in first (protected route).
export const PRO_PLAN: Plan = {
  name: "Pro",
  description: "For developers who live in their stash.",
  features: [
    "Unlimited items and collections",
    "File and image uploads",
    "AI auto-tagging, summaries and code explanations",
    "Prompt optimizer",
    "Export to JSON or ZIP",
    "Priority support",
  ],
  cta: { label: "Upgrade to Pro", href: "/settings#billing" },
  featured: true,
};

export const FOOTER_LINK_GROUPS: { title: string; links: HomeLink[] }[] = [
  { title: "Product", links: HOME_NAV_LINKS },
  {
    title: "Account",
    links: [
      { label: "Sign In", href: SIGN_IN_PATH },
      { label: "Get Started", href: REGISTER_PATH },
    ],
  },
];
