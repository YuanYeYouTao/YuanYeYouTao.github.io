// Manual bookmarks keep only local fragment IDs. Reading progress has its own lifecycle.
export const ribbonKey = (path: string) => 'ribbons:' + path;

export function readRibbons(path: string): string[] {
  try {
    const ids = JSON.parse(localStorage.getItem(ribbonKey(path)) || '[]');
    return Array.isArray(ids) ? ids : [];
  } catch {
    return [];
  }
}
