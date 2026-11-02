const VIEWER_ID_KEY = "tribe_sports_viewer_id";

function createViewerId(): string {
  return crypto.randomUUID();
}

export function getAnonymousViewerId(): string {
  if (typeof window === "undefined") {
    return "";
  }

  let viewerId = localStorage.getItem(VIEWER_ID_KEY);

  if (!viewerId) {
    viewerId = createViewerId();
    localStorage.setItem(VIEWER_ID_KEY, viewerId);
  }

  return viewerId;
}