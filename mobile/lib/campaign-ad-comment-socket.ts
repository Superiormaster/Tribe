import { getValidAccessToken } from "@/utils/api";

const WS_BASE = process.env.EXPO_PUBLIC_WS_URL;

export async function connectCampaignAdCommentsSocket(
campaignId: number
): Promise<WebSocket | null> {
if (
!Number.isSafeInteger(campaignId) ||
campaignId <= 0
) {
return null;
}

if (!WS_BASE) {
console.error(
"[CAMPAIGN COMMENTS WS] EXPO_PUBLIC_WS_URL is not configured"
);
return null;
}

const token = await getValidAccessToken();

if (!token) {
console.error(
"[CAMPAIGN COMMENTS WS] No access token available"
);
return null;
}

let socket: WebSocket | null = null;
let timeoutId: ReturnType<typeof setTimeout> | undefined;

try {
const base = WS_BASE.replace(/\/+$/, "");

const url =
  `${base}/ws/campaign-ad-comments/${campaignId}/` +
  `?token=${encodeURIComponent(token)}`;

socket = new WebSocket(url);

await new Promise<void>((resolve, reject) => {
  let settled = false;

  const cleanup = () => {
    if (timeoutId !== undefined) {
      clearTimeout(timeoutId);
      timeoutId = undefined;
    }

    socket?.removeEventListener("open", handleOpen);
    socket?.removeEventListener("error", handleError);
    socket?.removeEventListener("close", handleClose);
  };

  const handleOpen = () => {
    if (settled) return;

    settled = true;
    cleanup();
    resolve();
  };

  const handleError = () => {
    if (settled) return;

    settled = true;
    cleanup();

    reject(
      new Error(
        "Campaign comments WebSocket connection failed"
      )
    );
  };

  const handleClose = () => {
    if (settled) return;

    settled = true;
    cleanup();

    reject(
      new Error(
        "Campaign comments WebSocket closed before opening"
      )
    );
  };

  timeoutId = setTimeout(() => {
    if (settled) return;

    settled = true;
    cleanup();

    reject(
      new Error(
        "Campaign comments WebSocket connection timed out"
      )
    );
  }, 8000);

  socket!.addEventListener("open", handleOpen);
  socket!.addEventListener("error", handleError);
  socket!.addEventListener("close", handleClose);
});

return socket;

} catch (error) {
if (timeoutId !== undefined) {
clearTimeout(timeoutId);
}

socket?.close();

console.error(
  "[CAMPAIGN COMMENTS WS] Connection failed",
  error
);

return null;

}
}