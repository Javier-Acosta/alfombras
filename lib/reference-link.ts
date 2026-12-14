import { youtubeVideoUrl } from "./youtube.ts";

export function referenceLink(value?: string) {
  if (!value || value.trim().length > 2048) return undefined;
  try {
    const url = new URL(value.trim());
    if (url.protocol !== "https:" || url.username || url.password)
      return undefined;
    const youtube = youtubeVideoUrl(url.href);
    return {
      href: youtube || url.href,
      kind: youtube
        ? "youtube"
        : ["instagram.com", "www.instagram.com", "m.instagram.com"].includes(
              url.hostname,
            )
          ? "instagram"
          : "external",
    };
  } catch {
    return undefined;
  }
}
