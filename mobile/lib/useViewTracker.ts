const viewedMap = new Map<number, number>();
const pendingViews = new Set<number>();

const VIEW_COOLDOWN = 10 * 60 * 1000;

export const registerView = (postId: number): boolean => {
  const now = Date.now();
  const last = viewedMap.get(postId);

  if (pendingViews.has(postId)) {
    return false;
  }

  if (last && now - last < VIEW_COOLDOWN) {
    return false;
  }

  pendingViews.add(postId);
  return true;
};

export const completeView = (postId: number) => {
  viewedMap.set(postId, Date.now());
  pendingViews.delete(postId);
};

export const cancelView = (postId: number) => {
  pendingViews.delete(postId);
};