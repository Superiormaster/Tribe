import { useEffect } from "react";

import {
  startGlobalLiveMonitor,
  heartbeatGlobalLiveMonitor,
  stopGlobalLiveMonitor,
} from "@/lib/sports/api";

const GLOBAL_HEARTBEAT_INTERVAL = 30_000;

export function useGlobalLiveMonitor(enabled = true) {
  useEffect(() => {
    if (!enabled) return;

    let mounted = true;
    let registered = false;

    let heartbeatTimer:
      | ReturnType<typeof setInterval>
      | null = null;

    async function register() {
      try {
        await startGlobalLiveMonitor();

        if (!mounted) {
          await stopGlobalLiveMonitor().catch(
            () => undefined
          );
          return;
        }

        registered = true;

        heartbeatTimer = setInterval(() => {
          void heartbeatGlobalLiveMonitor().catch(
            (error) => {
              console.warn(
                "[LIVE MONITOR] Heartbeat failed:",
                error
              );
            }
          );
        }, GLOBAL_HEARTBEAT_INTERVAL);
      } catch (error) {
        console.warn(
          "[LIVE MONITOR] Registration failed:",
          error
        );
      }
    }

    void register();

    return () => {
      mounted = false;

      if (heartbeatTimer) {
        clearInterval(heartbeatTimer);
      }

      if (registered) {
        void stopGlobalLiveMonitor().catch((error) => {
          console.warn(
            "[LIVE MONITOR] Stop request failed:",
            error
          );
        });
      }
    };
  }, [enabled]);
}