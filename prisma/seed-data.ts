export type SystemTypeName =
  | "snippet"
  | "prompt"
  | "command"
  | "note"
  | "file"
  | "image"
  | "link";

export interface SeedItem {
  title: string;
  type: SystemTypeName;
  description?: string;
  content?: string;
  url?: string;
  language?: string;
  isFavorite?: boolean;
  isPinned?: boolean;
}

export interface SeedCollection {
  name: string;
  description: string;
  isFavorite?: boolean;
  items: SeedItem[];
}

export const DEMO_USER = {
  email: "demo@devstash.io",
  name: "Demo User",
  password: "12345678",
  isPro: false,
};

export const SYSTEM_ITEM_TYPES: { name: SystemTypeName; icon: string; color: string }[] = [
  { name: "snippet", icon: "Code", color: "#3b82f6" },
  { name: "prompt", icon: "Sparkles", color: "#8b5cf6" },
  { name: "command", icon: "Terminal", color: "#f97316" },
  { name: "note", icon: "StickyNote", color: "#fde047" },
  { name: "file", icon: "File", color: "#6b7280" },
  { name: "image", icon: "Image", color: "#ec4899" },
  { name: "link", icon: "Link", color: "#10b981" },
];

const reactPatterns: SeedCollection = {
  name: "React Patterns",
  description: "Reusable React patterns and hooks",
  isFavorite: true,
  items: [
    {
      title: "useDebounce & useLocalStorage hooks",
      type: "snippet",
      language: "typescript",
      description: "Debounce a changing value and persist state to localStorage",
      isPinned: true,
      isFavorite: true,
      content: `import { useEffect, useState } from "react";

export function useDebounce<T>(value: T, delay = 300): T {
  const [debounced, setDebounced] = useState(value);

  useEffect(() => {
    const id = setTimeout(() => setDebounced(value), delay);
    return () => clearTimeout(id);
  }, [value, delay]);

  return debounced;
}

export function useLocalStorage<T>(key: string, initialValue: T) {
  const [value, setValue] = useState<T>(() => {
    if (typeof window === "undefined") return initialValue;
    const stored = window.localStorage.getItem(key);
    return stored ? (JSON.parse(stored) as T) : initialValue;
  });

  useEffect(() => {
    window.localStorage.setItem(key, JSON.stringify(value));
  }, [key, value]);

  return [value, setValue] as const;
}`,
    },
    {
      title: "Context provider with compound components",
      type: "snippet",
      language: "typescript",
      description: "Typed context provider plus a compound Tabs component",
      content: `import { createContext, useContext, useState, type ReactNode } from "react";

interface TabsContextValue {
  active: string;
  setActive: (id: string) => void;
}

const TabsContext = createContext<TabsContextValue | null>(null);

function useTabs() {
  const ctx = useContext(TabsContext);
  if (!ctx) throw new Error("Tabs components must be used inside <Tabs>");
  return ctx;
}

export function Tabs({ defaultTab, children }: { defaultTab: string; children: ReactNode }) {
  const [active, setActive] = useState(defaultTab);
  return <TabsContext.Provider value={{ active, setActive }}>{children}</TabsContext.Provider>;
}

Tabs.Trigger = function TabsTrigger({ id, children }: { id: string; children: ReactNode }) {
  const { active, setActive } = useTabs();
  return (
    <button aria-selected={active === id} onClick={() => setActive(id)}>
      {children}
    </button>
  );
};

Tabs.Panel = function TabsPanel({ id, children }: { id: string; children: ReactNode }) {
  const { active } = useTabs();
  return active === id ? <div>{children}</div> : null;
};`,
    },
    {
      title: "cn, formatDate & sleep utilities",
      type: "snippet",
      language: "typescript",
      description: "Small utility functions used across React projects",
      content: `import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatDate(date: Date | string, locale = "en-US") {
  return new Intl.DateTimeFormat(locale, { dateStyle: "medium" }).format(new Date(date));
}

export const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));`,
    },
  ],
};

const aiWorkflows: SeedCollection = {
  name: "AI Workflows",
  description: "AI prompts and workflow automations",
  isFavorite: true,
  items: [
    {
      title: "Code review prompt",
      type: "prompt",
      description: "Thorough review focused on bugs, security and readability",
      isPinned: true,
      content: `You are a senior software engineer reviewing a pull request.

Review the code below and report:
1. Bugs and logic errors (with the line and a concrete failing case)
2. Security issues (input validation, auth, injection, secrets)
3. Performance problems (N+1 queries, unnecessary re-renders, heavy loops)
4. Readability and naming improvements

Rank findings by severity. Suggest a fix for each. Do not comment on formatting.

Code:
{{code}}`,
    },
    {
      title: "Documentation generator",
      type: "prompt",
      description: "Generate README-style docs for a module",
      content: `Write developer documentation for the module below.

Include:
- A one-paragraph overview of what it does and when to use it
- Installation / setup steps
- API reference: every exported function with parameters, return type and an example
- Common pitfalls

Use Markdown with headings and fenced code blocks. Keep it concise.

Module:
{{code}}`,
    },
    {
      title: "Refactoring assistant",
      type: "prompt",
      description: "Refactor code without changing behavior",
      isFavorite: true,
      content: `Refactor the following code to improve readability and maintainability.

Rules:
- Do not change external behavior or public APIs
- Prefer small, focused functions and descriptive names
- Remove duplication and dead code
- Keep the same language and framework conventions

Return the refactored code, then a short bullet list explaining each change.

Code:
{{code}}`,
    },
  ],
};

const devOps: SeedCollection = {
  name: "DevOps",
  description: "Infrastructure and deployment resources",
  items: [
    {
      title: "Next.js Dockerfile + GitHub Actions CI",
      type: "snippet",
      language: "dockerfile",
      description: "Multi-stage Docker build for a Next.js app",
      content: `FROM node:22-alpine AS deps
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci

FROM node:22-alpine AS build
WORKDIR /app
COPY --from=deps /app/node_modules ./node_modules
COPY . .
RUN npm run build

FROM node:22-alpine AS runner
WORKDIR /app
ENV NODE_ENV=production
COPY --from=build /app/.next/standalone ./
COPY --from=build /app/.next/static ./.next/static
COPY --from=build /app/public ./public
EXPOSE 3000
CMD ["node", "server.js"]`,
    },
    {
      title: "Deploy with migrations",
      type: "command",
      language: "bash",
      description: "Install, apply Prisma migrations and build for production",
      content: `npm ci && npx prisma migrate deploy && npm run build && npm run start`,
    },
    {
      title: "Docker documentation",
      type: "link",
      url: "https://docs.docker.com/",
      description: "Official Docker docs: build, run and ship containers",
    },
    {
      title: "GitHub Actions documentation",
      type: "link",
      url: "https://docs.github.com/en/actions",
      description: "Automate CI/CD workflows with GitHub Actions",
    },
  ],
};

const terminalCommands: SeedCollection = {
  name: "Terminal Commands",
  description: "Useful shell commands for everyday development",
  items: [
    {
      title: "Undo last commit but keep changes",
      type: "command",
      language: "bash",
      description: "Git: move HEAD back one commit, keep changes staged",
      isPinned: true,
      content: `git reset --soft HEAD~1`,
    },
    {
      title: "Remove stopped containers and unused images",
      type: "command",
      language: "bash",
      description: "Docker: reclaim disk space",
      content: `docker system prune -a --volumes`,
    },
    {
      title: "Find and kill process on a port",
      type: "command",
      language: "bash",
      description: "Free up a port held by a stuck dev server",
      isFavorite: true,
      content: `lsof -ti tcp:3000 | xargs kill -9`,
    },
    {
      title: "List outdated npm packages",
      type: "command",
      language: "bash",
      description: "Check which dependencies have newer versions",
      content: `npm outdated`,
    },
  ],
};

const designResources: SeedCollection = {
  name: "Design Resources",
  description: "UI/UX resources and references",
  items: [
    {
      title: "Tailwind CSS documentation",
      type: "link",
      url: "https://tailwindcss.com/docs",
      description: "Utility classes reference for Tailwind CSS",
    },
    {
      title: "shadcn/ui",
      type: "link",
      url: "https://ui.shadcn.com",
      description: "Accessible, copy-paste React components",
      isFavorite: true,
    },
    {
      title: "Material Design 3",
      type: "link",
      url: "https://m3.material.io",
      description: "Google's open-source design system",
    },
    {
      title: "Lucide icons",
      type: "link",
      url: "https://lucide.dev/icons",
      description: "Open-source icon library used in DevStash",
    },
  ],
};

export const COLLECTIONS: SeedCollection[] = [
  reactPatterns,
  aiWorkflows,
  devOps,
  terminalCommands,
  designResources,
];
