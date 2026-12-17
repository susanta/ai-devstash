/** Common names and file extensions that Monaco knows under a different language id. */
const MONACO_LANGUAGE_ALIASES: Readonly<Record<string, string>> = {
  bash: "shell",
  sh: "shell",
  zsh: "shell",
  shell: "shell",
  ts: "typescript",
  tsx: "typescript",
  js: "javascript",
  jsx: "javascript",
  py: "python",
  rb: "ruby",
  yml: "yaml",
  md: "markdown",
  docker: "dockerfile",
  ps1: "powershell",
  cs: "csharp",
  "c#": "csharp",
  "c++": "cpp",
  golang: "go",
  rs: "rust",
  kt: "kotlin",
};

/** Maps an item's free-text language to a Monaco language id; empty means plain text. */
export function getMonacoLanguage(language: string | null | undefined): string {
  const normalized = language?.trim().toLowerCase();
  if (!normalized) return "plaintext";
  return MONACO_LANGUAGE_ALIASES[normalized] ?? normalized;
}
