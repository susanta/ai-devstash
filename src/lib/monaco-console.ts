/**
 * On Safari/WebKit (every iOS browser) Monaco's clipboard service runs a workaround on each click
 * and keydown: it starts a clipboard write and cancels the previous one. Safari rejects the
 * cancelled write with Monaco's CancellationError, which Monaco logs as `console.error("%c  ERR",
 * "color: #f33", error)`. The rejection is harmless (the workaround only serves VS Code extensions
 * in web workers), but in development Next.js shows every console error as an overlay.
 */

const MONACO_ERROR_PREFIX = /^%c\s+ERR$/;
const CANCELED = "Canceled";

/** Monaco's CancellationError: an Error whose name and message are both "Canceled". */
function isMonacoCancellationError(value: unknown): boolean {
  return value instanceof Error && value.name === CANCELED && value.message === CANCELED;
}

/** True only for Monaco's logger reporting a cancellation: `"%c  ERR", <style>, CancellationError`. */
export function isMonacoCancellationLog(args: readonly unknown[]): boolean {
  return (
    args.length === 3 &&
    typeof args[0] === "string" &&
    MONACO_ERROR_PREFIX.test(args[0]) &&
    isMonacoCancellationError(args[2])
  );
}

let installed = false;

/** Wraps `console.error` once (in the browser) to drop Monaco's cancellation logs; all else passes through. */
export function ignoreMonacoCancellationLogs(): void {
  if (installed || typeof window === "undefined") return;
  installed = true;

  const originalError = console.error;
  console.error = (...args: unknown[]) => {
    if (isMonacoCancellationLog(args)) return;
    originalError.apply(console, args);
  };
}
