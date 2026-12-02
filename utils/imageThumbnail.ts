/** Only request generated local thumbnails in optimized builds. */
export const getImageThumbnailUrl = (src: string, kind: 'portrait' | 'compact-portrait' | 'news'): string => {
  if (import.meta.env.VITE_USE_OPTIMIZED_IMAGES !== 'true' ||
      !src.startsWith(import.meta.env.BASE_URL) || !/\.webp$/i.test(src)) return src;
  const eligible = kind === 'news' ? /\/(news|media)\//i.test(src) : /\/players\//i.test(src);
  if (!eligible) return src;
  const compact = kind === 'compact-portrait' && /\/seasons\/2026-27\/players\//i.test(src);
  const width = kind === 'news' ? 768 : compact ? 192 : 320;
  return src.replace(/\.webp$/i, `.thumb-${width}.webp`);
};
