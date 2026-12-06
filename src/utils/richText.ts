export type RichTextToken =
  | { type: "text"; text: string }
  | { type: "link"; label: string; href: string; external: boolean };

export type RichTextBlock = RichTextToken[][];

const COMBINED_LINK_REGEX =
  /\[([^\]\n]+)\]\(((?:https?:\/\/|\/)[^\s)]+)\)|(https?:\/\/[^\s<]+[^\s<.,;:!?"')\]])/g;

function isInternalRooterXUrl(href: string): boolean {
  if (href.startsWith("/")) return true;
  try {
    const parsed = new URL(href);
    const host = parsed.hostname.replace(/^www\./i, "").toLowerCase();
    return host === "rooter-x.com";
  } catch {
    return false;
  }
}

/**
 * Tokenizes a single line of text into plain text segments and clickable links.
 * Supports Markdown links `[label](url)` as well as bare `https://...` URLs.
 */
export function tokenizeLine(line: string): RichTextToken[] {
  const tokens: RichTextToken[] = [];
  let lastIndex = 0;

  for (const match of line.matchAll(COMBINED_LINK_REGEX)) {
    const matchIndex = match.index ?? 0;
    if (matchIndex > lastIndex) {
      tokens.push({ type: "text", text: line.slice(lastIndex, matchIndex) });
    }

    const mdLabel = match[1];
    const mdHref = match[2];
    const bareUrl = match[3];

    const href = mdHref || bareUrl;
    const label = mdLabel || bareUrl;

    if (href && (href.startsWith("https://") || href.startsWith("http://") || href.startsWith("/"))) {
      tokens.push({
        type: "link",
        label,
        href,
        external: !isInternalRooterXUrl(href),
      });
    } else {
      tokens.push({ type: "text", text: match[0] });
    }

    lastIndex = matchIndex + match[0].length;
  }

  if (lastIndex < line.length) {
    tokens.push({ type: "text", text: line.slice(lastIndex) });
  }

  if (tokens.length === 0) {
    tokens.push({ type: "text", text: line });
  }

  return tokens;
}

/**
 * Splits blog content array items on blank lines into distinct blocks (`<p>`)
 * and splits single newlines into lines with tokenized clickable links.
 */
export function parseRichBlocks(paragraphs: string[] = []): RichTextBlock[] {
  const blocks: RichTextBlock[] = [];

  for (const raw of paragraphs) {
    const normalized = (raw || "").replace(/\r\n/g, "\n").trim();
    if (!normalized) continue;

    const subParagraphs = normalized.split(/\n{2,}/);
    for (const sub of subParagraphs) {
      const trimmedSub = sub.trim();
      if (!trimmedSub) continue;
      const lines = trimmedSub.split("\n").map((line) => tokenizeLine(line));
      blocks.push(lines);
    }
  }

  return blocks;
}
