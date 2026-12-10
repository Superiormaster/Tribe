import { getValidAccessToken } from "@/utils/api";

const WS_BASE = process.env.EXPO_PUBLIC_WS_URL || "";

export async function connectNotificationSocket() {
  const token = await getValidAccessToken();

  if (!token) {
    console.error("No access token for websocket");
    return null;
  }

  const url =
    `${WS_BASE}/ws/notifications/?token=${encodeURIComponent(token)}`;

  console.log(
    "[NOTIFICATION WS] Connecting:",
    url.replace(/token=[^&]+/, "token=[REDACTED]")
  );

  return new WebSocket(url);
}