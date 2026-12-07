/**
 * Resolving media paths. Media `src` values in the JSON are relative to the
 * site root; the app may be served from a sub-path, so they go through here.
 */
export const BASE_URL: string = import.meta.env.BASE_URL;

export function mediaUrl(src: string): string {
  const base = BASE_URL.endsWith('/') ? BASE_URL : `${BASE_URL}/`;
  return `${base}${src.replace(/^\/+/, '')}`;
}
