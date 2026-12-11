import { getMessageKey } from "@/utils/chat/messageMerger";

export function getTimelineItemKey(item: any): string | null {
  if (item?.item_type === "call") {
    const id = item.call_id ?? item.id;

    return id != null
      ? `call-${id}`
      : null;
  }

  return getMessageKey(item);
}

export function isCallTimelineItem(item: any): boolean {
  return item?.item_type === "call";
}