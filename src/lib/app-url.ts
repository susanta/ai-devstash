const DEV_APP_URL = "http://localhost:3000";

/**
 * Base URL for links in emails. Comes from config, never from the request's Host
 * header, so a spoofed Host can't produce phishing links.
 */
export function getAppUrl(): string {
  const url = process.env.APP_URL;
  if (url) return url.replace(/\/+$/, "");

  if (process.env.NODE_ENV === "production") {
    throw new Error("APP_URL is not set");
  }
  return DEV_APP_URL;
}
