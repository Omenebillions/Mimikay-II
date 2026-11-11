/**
 * Utility to optimize image loading speeds, bandwidth, and caching for popups and carousels.
 * For Google Blogger / Google User Content CDN images, dynamically transforms resolution
 * parameters (e.g. /s2048/, /s1600/, /s1280/, /s1080/) into optimized dimensions (/s800/).
 * This slashes image payload sizes from 2-4MB down to ~60-120KB for near-instant rendering.
 */

export function optimizeImageUrl(
  url: string | undefined | null,
  targetWidth: number = 800
): string {
  if (!url || typeof url !== 'string') return '';

  // Google Blogger CDN image optimization
  if (url.includes('blogger.googleusercontent.com') || url.includes('googleusercontent.com')) {
    // Replaces /s2048/ or /s1280/ or /s1080/ etc. with /s{targetWidth}/
    return url.replace(/\/s\d+(?:-[a-z0-9]+)?\//, `/s${targetWidth}/`);
  }

  return url;
}

// In-memory cache tracker to record already preloaded URLs
const preloadedUrls = new Set<string>();

/**
 * Preloads an image into the browser's memory/disk cache asynchronously.
 */
export function preloadImage(
  url: string | undefined | null,
  targetWidth: number = 800
): Promise<boolean> {
  return new Promise((resolve) => {
    if (!url || typeof window === 'undefined') {
      resolve(false);
      return;
    }

    const optimized = optimizeImageUrl(url, targetWidth);
    if (preloadedUrls.has(optimized)) {
      resolve(true);
      return;
    }

    const img = new Image();
    img.decoding = 'async';
    img.onload = () => {
      preloadedUrls.add(optimized);
      resolve(true);
    };
    img.onerror = () => {
      // Fallback to original url if transformed fails
      if (optimized !== url) {
        const fallbackImg = new Image();
        fallbackImg.onload = () => {
          preloadedUrls.add(url);
          resolve(true);
        };
        fallbackImg.onerror = () => resolve(false);
        fallbackImg.src = url;
      } else {
        resolve(false);
      }
    };
    img.src = optimized;
  });
}

/**
 * Preloads a batch of images concurrently.
 */
export function preloadImages(
  urls: (string | undefined | null)[],
  targetWidth: number = 800
): void {
  if (!urls || urls.length === 0) return;
  urls.forEach((url) => {
    if (url) {
      preloadImage(url, targetWidth);
    }
  });
}

/**
 * Checks if an image has already been preloaded in memory during this session.
 */
export function isImageCached(
  url: string | undefined | null,
  targetWidth: number = 800
): boolean {
  if (!url) return false;
  const optimized = optimizeImageUrl(url, targetWidth);
  return preloadedUrls.has(optimized) || preloadedUrls.has(url);
}
