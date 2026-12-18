import { toast } from "sonner";

const COPY_FAILED_MESSAGE = "Couldn't copy to clipboard";

/** Thrown by a text loader for `copyLoadedTextToClipboard`; its message is shown to the user. */
export class CopySourceError extends Error {}

/** Copies text in the browser and reports the result as a toast. */
export async function copyToClipboard(text: string): Promise<void> {
  try {
    await navigator.clipboard.writeText(text);
    toast.success("Copied to clipboard");
  } catch {
    toast.error(COPY_FAILED_MESSAGE);
  }
}

/**
 * Copies text that still has to be fetched, and reports the result as a toast. The pending
 * text goes straight into a ClipboardItem so the copy keeps the click's user activation
 * (Safari needs that); browsers without ClipboardItem copy once the text arrives.
 */
export async function copyLoadedTextToClipboard(loadText: () => Promise<string>): Promise<void> {
  let loadError: unknown;
  const text = loadText().catch((error: unknown) => {
    loadError = error;
    throw error;
  });

  try {
    if (typeof ClipboardItem !== "undefined" && navigator.clipboard.write) {
      const blob = text.then((value) => new Blob([value], { type: "text/plain" }));
      await navigator.clipboard.write([new ClipboardItem({ "text/plain": blob })]);
    } else {
      await navigator.clipboard.writeText(await text);
    }
    toast.success("Copied to clipboard");
  } catch (error) {
    const cause = loadError ?? error;
    toast.error(cause instanceof CopySourceError ? cause.message : COPY_FAILED_MESSAGE);
  }
}
