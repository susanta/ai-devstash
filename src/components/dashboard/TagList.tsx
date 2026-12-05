interface TagListProps {
  tags: string[];
}

export function TagList({ tags }: TagListProps) {
  return (
    <div className="flex min-w-0 flex-wrap gap-1.5">
      {tags.map((tag) => (
        <span
          key={tag}
          className="rounded-md bg-muted px-1.5 py-0.5 font-mono text-xs text-muted-foreground"
        >
          #{tag}
        </span>
      ))}
    </div>
  );
}
