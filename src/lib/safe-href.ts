export function safeExternalHref(
  url: string | undefined | null,
  fallback = "#",
): string {
  if (!url) return fallback;
  const trimmed = url.trim();
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === "https:" || parsed.protocol === "http:") {
      return trimmed;
    }
  } catch {
    // Invalid URL
  }
  return fallback;
}
