export interface YouTubeVideoInfo {
  id: string;
  originalUrl: string;
  embedUrl: string;
  thumbnailUrl: string;
  watchUrl: string;
}

const YOUTUBE_ID_REGEX = /^[a-zA-Z0-9_-]{11}$/;

/**
 * Extracts the 11-character YouTube video ID from any standard YouTube URL
 * (watch, youtu.be, shorts, embed, live, mobile, or bare video ID).
 */
export function extractYouTubeId(input: string): string | null {
  const raw = (input || "").trim();
  if (!raw) return null;

  if (YOUTUBE_ID_REGEX.test(raw)) {
    return raw;
  }

  let normalized = raw;
  if (!/^https?:\/\//i.test(normalized)) {
    normalized = `https://${normalized}`;
  }

  try {
    const parsed = new URL(normalized);
    const host = parsed.hostname.replace(/^www\./i, "").toLowerCase();
    const parts = parsed.pathname.split("/").filter(Boolean);

    let candidate: string | null = null;

    if (host === "youtu.be") {
      candidate = parts[0] || null;
    } else if (
      host === "youtube.com" ||
      host === "m.youtube.com" ||
      host === "music.youtube.com" ||
      host === "youtube-nocookie.com"
    ) {
      if (parsed.pathname === "/watch" || parsed.searchParams.has("v")) {
        candidate = parsed.searchParams.get("v");
      } else if (
        parts.length >= 2 &&
        ["shorts", "embed", "live", "v"].includes(parts[0])
      ) {
        candidate = parts[1];
      }
    }

    if (candidate && YOUTUBE_ID_REGEX.test(candidate)) {
      return candidate;
    }
  } catch {
    // Fallback regex for unusual strings containing a YouTube video ID
    const match = raw.match(
      /(?:youtube\.com\/(?:watch\?(?:.*&)?v=|shorts\/|embed\/|live\/|v\/)|youtu\.be\/)([a-zA-Z0-9_-]{11})/
    );
    if (match?.[1]) {
      return match[1];
    }
  }

  return null;
}

/**
 * Parses a list of YouTube URLs into deduplicated embed/thumbnail metadata.
 */
export function parseYouTubeVideos(urls?: string[]): YouTubeVideoInfo[] {
  if (!Array.isArray(urls) || urls.length === 0) return [];

  const seen = new Set<string>();
  const results: YouTubeVideoInfo[] = [];

  for (const url of urls) {
    const id = extractYouTubeId(url);
    if (!id || seen.has(id)) continue;
    seen.add(id);

    results.push({
      id,
      originalUrl: url.trim(),
      embedUrl: `https://www.youtube.com/embed/${id}`,
      thumbnailUrl: `https://i.ytimg.com/vi/${id}/hqdefault.jpg`,
      watchUrl: `https://www.youtube.com/watch?v=${id}`,
    });
  }

  return results;
}
