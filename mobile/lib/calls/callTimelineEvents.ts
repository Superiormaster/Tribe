import {
  DeviceEventEmitter,
} from "react-native";

export const CALL_TIMELINE_REFRESH_EVENT =
  "tribe:call-timeline-refresh";

export interface CallTimelineRefreshPayload {
  callId?: number;
  reason?:
    | "cancelled"
    | "rejected"
    | "ended"
    | "missed"
    | "left"
    | "updated";
}

export function emitCallTimelineRefresh(
  payload: CallTimelineRefreshPayload = {}
) {
  DeviceEventEmitter.emit(
    CALL_TIMELINE_REFRESH_EVENT,
    payload
  );
}

export function subscribeCallTimelineRefresh(
  callback: (
    payload: CallTimelineRefreshPayload
  ) => void
) {
  const subscription =
    DeviceEventEmitter.addListener(
      CALL_TIMELINE_REFRESH_EVENT,
      callback
    );

  return () => subscription.remove();
}