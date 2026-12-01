import manifest from "./media-manifest.json";

/**
 * Maps an original image path (as written in portfolio.ts) to the lightweight
 * copies made by `npm run optimize` (scripts/optimize-media.sh).
 *
 *   display — small version shown on the page
 *   full    — larger version shown when the image is clicked
 *   video   — true for animated GIFs, which are served as looping MP4s
 *
 * If an optimized copy doesn't exist yet (e.g. a new image was added and the
 * script hasn't been run), the original file is used so nothing breaks.
 *
 * Which copies exist comes from data/media-manifest.json (written by the
 * script) rather than checking the disk: disk lookups make Next.js bundle the
 * whole public/ folder into Vercel's server functions, which breaks deploys.
 */
export interface Media {
  display: string;
  full: string;
  video: boolean;
  poster?: string;
}

const available = new Set<string>(manifest);
const exists = (urlPath: string) => available.has(urlPath);

export function getMedia(src: string): Media {
  const original: Media = { display: src, full: src, video: false };
  if (!src.startsWith("/") || src.startsWith("/optimized/")) return original;

  const dot = src.lastIndexOf(".");
  const base = `/optimized${src.slice(0, dot)}`;
  const ext = src.slice(dot + 1).toLowerCase();

  if (ext === "gif") {
    const display = `${base}.mp4`;
    if (!exists(display)) return original;
    return {
      display,
      full: exists(`${base}.full.mp4`) ? `${base}.full.mp4` : display,
      video: true,
      poster: exists(`${base}.poster.jpg`) ? `${base}.poster.jpg` : undefined,
    };
  }

  const outExt = ext === "png" ? "png" : "jpg";
  const display = `${base}.${outExt}`;
  if (!exists(display)) return original;
  const full = `${base}.full.${outExt}`;
  return { display, full: exists(full) ? full : src, video: false };
}
