export type CallTimelineItem = {
  item_type: "call";
  id: number;
  chat: number | null;

  initiator: {
    id: number;
    username: string;
    avatar?: string | null;
  };

  community?: {
    id: number;
    name: string;
    cover_image_url: string | null;
  } | null;

  call_type: "audio" | "video";
  call_scope: "private" | "group";

  status:
    | "ringing"
    | "ongoing"
    | "ended"
    | "missed"
    | "cancelled"
    | "rejected"
    | "busy"
    | "failed";

  end_reason?: string | null;
  duration?: number | null;

  created_at: string;
  started_at?: string | null;
  ended_at?: string | null;

  viewer_participant_status:
    | "invited"
    | "ringing"
    | "accepted"
    | "joined"
    | "declined"
    | "missed"
    | "left"
    | "removed"
    | "disconnected"
    | null;

  viewer_joined_at?: string | null;
};

export type ConversationTimelineItem =
  | MessageTimelineItem
  | CallTimelineItem;

export type MessageTimelineItem = {
  item_type: "message";
  id?: number;
  created_at: string;
  [key: string]: any;
};

type CallTimelineResponse = {
  timeline?: any[];
  hasMore?: boolean;
  nextCursor?: string | null;
};

/**
 * Fetch call events from the unified conversation timeline.
 *
 * This deliberately does not save calls to messageDB.
 */
export async function fetchCallTimeline(
  apiRequest: (url: string) => Promise<any>,
  url: string
): Promise<CallTimelineItem[]> {
  const response: CallTimelineResponse =
    await apiRequest(url);

  if (!Array.isArray(response?.timeline)) {
    return [];
  }

  return response.timeline.filter(
    (item: any): item is CallTimelineItem =>
      item?.item_type === "call"
  );
}

/**
 * Combine regular messages and call events
 * for presentation in the conversation.
 */
export function mergeConversationTimeline(
  messages: any[],
  calls: CallTimelineItem[]
): ConversationTimelineItem[] {
  const messageItems: MessageTimelineItem[] =
    messages.map((message) => ({
      ...message,
      item_type: "message",
    }));

  return [
    ...messageItems,
    ...calls,
  ].sort((a, b) => {
    const timeDifference =
      new Date(a.created_at).getTime() -
      new Date(b.created_at).getTime();

    if (timeDifference !== 0) {
      return timeDifference;
    }

    // Deterministic ordering when timestamps match.
    if (a.item_type !== b.item_type) {
      return a.item_type === "message" ? -1 : 1;
    }

    return Number(a.id ?? 0) - Number(b.id ?? 0);
  });
}