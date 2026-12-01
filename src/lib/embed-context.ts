// Browser state is read only when called, never during module evaluation.
export function isEmbedded(): boolean {
  if (typeof window === "undefined") return false;
  try {
    return window.self !== window.top;
  } catch {
    return true;
  }
}

export function persistentCacheAllowed(): boolean {
  if (typeof window === "undefined") return false;
  return !isEmbedded() && new URLSearchParams(window.location.search).get("sw") !== "off";
}