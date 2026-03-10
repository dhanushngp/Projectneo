export function extractPlaylistId(input: string) {
  try {
    const url = new URL(input);
    const list = url.searchParams.get("list");
    if (list) return list;
    return null;
  } catch {
    // Might be a raw playlist id
    if (/^[A-Za-z0-9_-]{10,}$/.test(input)) return input;
    return null;
  }
}

export function parseIso8601DurationToSeconds(duration: string) {
  // Example: PT1H2M10S, PT4M, PT45S
  const match = /^PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?$/.exec(duration);
  if (!match) return 0;
  const hours = Number(match[1] ?? 0);
  const minutes = Number(match[2] ?? 0);
  const seconds = Number(match[3] ?? 0);
  return hours * 3600 + minutes * 60 + seconds;
}

