// Temporary mock data for the dashboard UI. Replace with Prisma queries once the database is set up.

export type ContentType = 'TEXT' | 'FILE' | 'URL';

export interface MockUser {
  id: string;
  name: string;
  email: string;
  image: string | null;
  isPro: boolean;
}

export interface MockItemType {
  id: string;
  name: string;
  icon: string;
  color: string;
  isSystem: boolean;
  isPro: boolean;
  itemCount: number;
}

export interface MockCollection {
  id: string;
  name: string;
  description: string;
  isFavorite: boolean;
  itemCount: number;
  typeIds: string[];
}

export interface MockItem {
  id: string;
  title: string;
  description: string;
  contentType: ContentType;
  content: string | null;
  url: string | null;
  fileName: string | null;
  language: string | null;
  isFavorite: boolean;
  isPinned: boolean;
  tags: string[];
  itemTypeId: string;
  collectionIds: string[];
  createdAt: string;
  updatedAt: string;
}

export const currentUser: MockUser = {
  id: 'user_1',
  name: 'Jordan Diaz',
  email: 'jordan@devstash.io',
  image: null,
  isPro: true,
};

export const itemTypes: MockItemType[] = [
  { id: 'type_snippet', name: 'snippet', icon: 'Code', color: '#3b82f6', isSystem: true, isPro: false, itemCount: 48 },
  { id: 'type_prompt', name: 'prompt', icon: 'Sparkles', color: '#8b5cf6', isSystem: true, isPro: false, itemCount: 24 },
  { id: 'type_command', name: 'command', icon: 'Terminal', color: '#f97316', isSystem: true, isPro: false, itemCount: 31 },
  { id: 'type_note', name: 'note', icon: 'StickyNote', color: '#fde047', isSystem: true, isPro: false, itemCount: 17 },
  { id: 'type_file', name: 'file', icon: 'File', color: '#6b7280', isSystem: true, isPro: true, itemCount: 6 },
  { id: 'type_image', name: 'image', icon: 'Image', color: '#ec4899', isSystem: true, isPro: true, itemCount: 4 },
  { id: 'type_link', name: 'link', icon: 'Link', color: '#10b981', isSystem: true, isPro: false, itemCount: 12 },
];

export const collections: MockCollection[] = [
  {
    id: 'col_react',
    name: 'React Patterns',
    description: 'Hooks, composition patterns and render tricks.',
    isFavorite: true,
    itemCount: 18,
    typeIds: ['type_snippet', 'type_note', 'type_link'],
  },
  {
    id: 'col_ai',
    name: 'AI Workflows',
    description: 'System prompts, agent contexts and evals.',
    isFavorite: true,
    itemCount: 22,
    typeIds: ['type_prompt', 'type_note', 'type_file'],
  },
  {
    id: 'col_python',
    name: 'Python Snippets',
    description: 'Data wrangling helpers and CLI scripts.',
    isFavorite: false,
    itemCount: 14,
    typeIds: ['type_snippet', 'type_command'],
  },
  {
    id: 'col_devops',
    name: 'DevOps Toolkit',
    description: 'Docker, k8s and CI one-liners I always forget.',
    isFavorite: true,
    itemCount: 27,
    typeIds: ['type_command', 'type_snippet', 'type_link'],
  },
  {
    id: 'col_interview',
    name: 'Interview Prep',
    description: 'Algorithms, system design notes, behavioral.',
    isFavorite: false,
    itemCount: 11,
    typeIds: ['type_note', 'type_snippet', 'type_link', 'type_image'],
  },
  {
    id: 'col_context',
    name: 'Context Files',
    description: 'AGENTS.md, cursor rules and project briefs.',
    isFavorite: false,
    itemCount: 9,
    typeIds: ['type_file', 'type_prompt'],
  },
];

export const items: MockItem[] = [
  {
    id: 'item_1',
    title: 'useDebounce hook',
    description: 'Debounce any fast-changing value with a configurable delay.',
    contentType: 'TEXT',
    content: `import { useEffect, useState } from "react";

// Returns the value only after it stops changing for 'delay' ms
export function useDebounce<T>(value: T, delay = 300) {
  const [debounced, setDebounced] = useState(value);

  useEffect(() => {
    const id = setTimeout(() => setDebounced(value), delay);
    return () => clearTimeout(id);
  }, [value, delay]);

  return debounced;
}`,
    url: null,
    fileName: null,
    language: 'typescript',
    isFavorite: true,
    isPinned: true,
    tags: ['react', 'hooks', 'performance'],
    itemTypeId: 'type_snippet',
    collectionIds: ['col_react'],
    createdAt: '2026-12-01T10:00:00.000Z',
    updatedAt: '2026-12-03T12:00:00.000Z',
  },
  {
    id: 'item_2',
    title: 'Senior code reviewer',
    description: 'System prompt for thorough, actionable PR reviews.',
    contentType: 'TEXT',
    content: `You are a senior staff engineer reviewing a pull request.

For each file:
1. Flag correctness bugs and edge cases first.
2. Point out security or performance risks.
3. Suggest simpler alternatives where possible.`,
    url: null,
    fileName: null,
    language: null,
    isFavorite: false,
    isPinned: true,
    tags: ['review', 'system-prompt'],
    itemTypeId: 'type_prompt',
    collectionIds: ['col_ai'],
    createdAt: '2026-11-30T09:00:00.000Z',
    updatedAt: '2026-12-03T09:00:00.000Z',
  },
  {
    id: 'item_3',
    title: 'Undo last commit (keep nothing)',
    description: 'Hard reset the branch to the previous commit.',
    contentType: 'TEXT',
    content: 'git reset --hard HEAD~1',
    url: null,
    fileName: null,
    language: 'bash',
    isFavorite: false,
    isPinned: false,
    tags: ['git'],
    itemTypeId: 'type_command',
    collectionIds: ['col_devops'],
    createdAt: '2026-11-28T15:00:00.000Z',
    updatedAt: '2026-12-02T15:00:00.000Z',
  },
  {
    id: 'item_4',
    title: 'Docker prune everything',
    description: 'Remove unused containers, images, networks and volumes.',
    contentType: 'TEXT',
    content: 'docker system prune -a --volumes',
    url: null,
    fileName: null,
    language: 'bash',
    isFavorite: true,
    isPinned: false,
    tags: ['docker', 'cleanup'],
    itemTypeId: 'type_command',
    collectionIds: ['col_devops'],
    createdAt: '2026-11-25T11:00:00.000Z',
    updatedAt: '2026-12-01T11:00:00.000Z',
  },
  {
    id: 'item_5',
    title: 'Pandas group & aggregate',
    description: 'Group a DataFrame and compute multiple aggregates.',
    contentType: 'TEXT',
    content: `df.groupby("category").agg(
    total=("amount", "sum"),
    avg=("amount", "mean"),
    count=("id", "count"),
)`,
    url: null,
    fileName: null,
    language: 'python',
    isFavorite: false,
    isPinned: false,
    tags: ['python', 'pandas'],
    itemTypeId: 'type_snippet',
    collectionIds: ['col_python'],
    createdAt: '2026-11-22T08:00:00.000Z',
    updatedAt: '2026-11-30T08:00:00.000Z',
  },
  {
    id: 'item_6',
    title: 'System design checklist',
    description: 'Talking points to cover in a system design interview.',
    contentType: 'TEXT',
    content: `- Clarify requirements & scale
- Define APIs and data model
- High-level architecture
- Bottlenecks, caching, sharding
- Trade-offs and failure modes`,
    url: null,
    fileName: null,
    language: 'markdown',
    isFavorite: false,
    isPinned: false,
    tags: ['interview', 'system-design'],
    itemTypeId: 'type_note',
    collectionIds: ['col_interview'],
    createdAt: '2026-11-20T14:00:00.000Z',
    updatedAt: '2026-11-29T14:00:00.000Z',
  },
  {
    id: 'item_7',
    title: 'React docs – Hooks reference',
    description: 'Official reference for all built-in React hooks.',
    contentType: 'URL',
    content: null,
    url: 'https://react.dev/reference/react/hooks',
    fileName: null,
    language: null,
    isFavorite: false,
    isPinned: false,
    tags: ['react', 'docs'],
    itemTypeId: 'type_link',
    collectionIds: ['col_react', 'col_interview'],
    createdAt: '2026-11-18T16:00:00.000Z',
    updatedAt: '2026-11-28T16:00:00.000Z',
  },
  {
    id: 'item_8',
    title: 'AGENTS.md template',
    description: 'Starter project brief for AI coding agents.',
    contentType: 'FILE',
    content: null,
    url: null,
    fileName: 'AGENTS.md',
    language: 'markdown',
    isFavorite: false,
    isPinned: false,
    tags: ['ai', 'context'],
    itemTypeId: 'type_file',
    collectionIds: ['col_context', 'col_ai'],
    createdAt: '2026-11-15T10:00:00.000Z',
    updatedAt: '2026-11-27T10:00:00.000Z',
  },
];
