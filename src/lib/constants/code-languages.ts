export interface CodeLanguageOption {
  /** Stored on the item; `null` is "Plain text" (stored as an empty language). */
  value: string | null;
  label: string;
}

/**
 * Languages offered for snippets and commands. Each value is one `getMonacoLanguage`
 * maps to a Monaco language id, so picking one highlights the editor straight away.
 */
export const CODE_LANGUAGES: readonly CodeLanguageOption[] = [
  { value: null, label: "Plain text" },
  { value: "bash", label: "Bash / Shell" },
  { value: "c", label: "C" },
  { value: "cpp", label: "C++" },
  { value: "csharp", label: "C#" },
  { value: "css", label: "CSS" },
  { value: "dockerfile", label: "Dockerfile" },
  { value: "go", label: "Go" },
  { value: "graphql", label: "GraphQL" },
  { value: "html", label: "HTML" },
  { value: "java", label: "Java" },
  { value: "javascript", label: "JavaScript" },
  { value: "json", label: "JSON" },
  { value: "kotlin", label: "Kotlin" },
  { value: "markdown", label: "Markdown" },
  { value: "php", label: "PHP" },
  { value: "powershell", label: "PowerShell" },
  { value: "python", label: "Python" },
  { value: "ruby", label: "Ruby" },
  { value: "rust", label: "Rust" },
  { value: "scss", label: "SCSS" },
  { value: "sql", label: "SQL" },
  { value: "swift", label: "Swift" },
  { value: "typescript", label: "TypeScript" },
  { value: "xml", label: "XML" },
  { value: "yaml", label: "YAML" },
];

/** The form's language string as the dropdown's value: blank is "Plain text" (`null`). */
export function toLanguageSelectValue(language: string): string | null {
  const trimmed = language.trim();
  if (!trimmed) return null;
  const match = CODE_LANGUAGES.find((option) => option.value === trimmed.toLowerCase());
  return match ? match.value : trimmed;
}

/**
 * The dropdown's options for an item's current language. A language that isn't in the
 * list (free text saved before the dropdown) is added after "Plain text" under its own
 * name, so opening and saving the item never changes it.
 */
export function getCodeLanguageOptions(language: string): readonly CodeLanguageOption[] {
  const value = toLanguageSelectValue(language);
  if (value === null || CODE_LANGUAGES.some((option) => option.value === value)) {
    return CODE_LANGUAGES;
  }
  const [plainText, ...rest] = CODE_LANGUAGES;
  return [plainText, { value, label: value }, ...rest];
}
