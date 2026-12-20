import React, {
  useRef,
  useState,
  useEffect,
  useMemo,
  useCallback,
  forwardRef,
  useImperativeHandle,
} from "react";

import {
  Image,
  Pressable,
  ScrollView,
  Text,
  View,
  NativeSyntheticEvent,
  NativeScrollEvent,
  LayoutChangeEvent,
} from "react-native";
import { useNavigation } from "@/utils/useNavigation";

import { ArrowDown } from "lucide-react-native";

import PrivateBubble from "@/components/chat/PrivateBubble";
import formatMessageDate from "@/components/chat/utils";

import {
  getMessageKey,
} from "@/utils/chat/messageMerger";

import { Message } from "@/utils/chat/messageContract";
import {
  saveChatScroll,
  getChatScroll,
  saveChatRead,
  getChatRead,
} from "@/lib/messageDB";

import CallMessageBubble from "@/components/Com-Pri-Chat/CallMessageBubble";
import { useCallContext } from "@/components/calls/CallContext";

import type {
  CallTimelineItem,
} from "@/components/Com-Pri-Chat/CallMessageBubble";

type TimelineMessage = Message & {
  item_type?: "message";
};

type TimelineItem =
  | TimelineMessage
  | CallTimelineItem;

function isCallTimelineItem(
  item: TimelineItem
): item is CallTimelineItem {
  return (
    "item_type" in item &&
    item.item_type === "call"
  );
}

type Props = {
  chatId: number;
  messages: Message[];
  timelineItems: TimelineItem[];
  currentUserId: number;

  loadMore?: () => void;
  loadNewer?: () => void;

  hasMore?: boolean;
  hasNewer?: boolean;

  onCloseReactionPicker: () => void;

  resendPendingMessage?: (msg: Message) => void;
  retryFailedMessage?: (msg: Message) => void;
  resendMedia: (message: any) => void;

  selectedMessages: Set<string | number>;

  toggleSelectMessage: (
    id: string | number
  ) => void;

  clearSelection: () => void;

  previewState: any;

  setPreviewState: React.Dispatch<
    React.SetStateAction<any>
  >;

  onCancelReply?: () => void;

  onForward: (messages: Message[]) => void;

  onReaction?: (
    messageId: any,
    emoji: string
  ) => void;

  loadMessageWindow?: (
    messageId: number
  ) => Promise<Message[]>;

  replyingTo?: any;

  onReply?: (msg: Message) => void;

  onOpenDrawer?: (
    mode: "plus" | "emoji",
    reactionMessageId?: string | null
  ) => void;
};

export type MessageBubblesHandle = {
  jumpToMessage: (
    messageId: number
  ) => Promise<void>;

  closeReactionPicker: () => void;
};

type MessagePosition = {
  y: number;
  height: number;
};

const HIGHLIGHT_DURATION = 3000;
const JUMP_TOP_OFFSET = 140;

const LAYOUT_TIMEOUT = 15000;

const nextFrame = () =>
  new Promise<void>((resolve) => {
    requestAnimationFrame(() => resolve());
  });

const delay = (ms: number) =>
  new Promise<void>((resolve) => {
    setTimeout(resolve, ms);
  });

const MessageBubbles = forwardRef<
  MessageBubblesHandle,
  Props
>(function MessageBubbles(
  {
    chatId,
    messages,
    timelineItems,
    currentUserId,

    loadMore,
    loadNewer,

    hasMore,
    hasNewer,

    onCloseReactionPicker,

    resendPendingMessage,
    retryFailedMessage,
    resendMedia,

    onReaction,
    onOpenDrawer,
    onReply,
    loadMessageWindow,
    onForward,
    replyingTo,

    selectedMessages,
    previewState,
    setPreviewState,

    toggleSelectMessage,
    clearSelection,
  }: Props,
  ref
) {

  // ====================================
  // SCROLL REFERENCES
  // ====================================

  const scrollRef =
    useRef<ScrollView | null>(null);

  const contentRef =
    useRef<View | null>(null);

  const messageRefs = useRef(
    new Map<string, View>()
  );
  
  const {
    showIncomingCallFallback,
  } = useCallContext();
  
  const { push } = useNavigation();

  const messagePositions = useRef(
    new Map<string, MessagePosition>()
  );

  const loadingMoreRef = useRef(false);
  const loadingNewerRef = useRef(false);

  const jumpInProgressRef = useRef(false);

  const pendingJumpIdRef =
    useRef<number | null>(null);

  const restoringScrollRef = useRef(true);

  const scrollRestoredRef = useRef(false);

  const previousContentHeightRef = useRef(0);

  const previousScrollOffsetRef = useRef(0);

  const lastReadMessageKeyRef =
    useRef<string | number | null>(null);

  const lastMessageRef =
    useRef<string | number | null>(null);

  const prevCountRef = useRef(0);

  const jumpGenerationRef = useRef(0);

  const [activeReaction, setActiveReaction] =
    useState<string | null>(null);

  const [showScrollButton, setShowScrollButton] =
    useState(false);

  const [scrollReady, setScrollReady] =
    useState(false);

  const [unreadCount, setUnreadCount] =
    useState(0);

  const [containerHeight, setContainerHeight] =
    useState(0);

  const [highlightedMessageId, setHighlightedMessageId] =
    useState<number | null>(null);

  const highlightTimeoutRef =
    useRef<ReturnType<typeof setTimeout> | null>(
      null
    );

  const getMessageIds = useCallback(
    (message: Message): string[] => {
      const ids = [
        message.id,
        message.server_id,
        message.client_id,
        getMessageKey(message),
      ];

      return [
        ...new Set(
          ids
            .filter(
              (value) =>
                value !== null &&
                value !== undefined &&
                String(value).length > 0
            )
            .map(String)
        ),
      ];
    },
    []
  );
  
  const handleCallMessagePress = async (
    call: CallTimelineItem
  ) => {
    const isIncoming =
      Number(call.initiator?.id) !== currentUserId;
  
    if (
      isIncoming &&
      call.status === "ringing" &&
      call.viewer_participant_status !== "declined" &&
      call.viewer_participant_status !== "missed"
    ) {
      await showIncomingCallFallback(call.id);
      return;
    }
  
    // Existing call-history navigation behaviour.
    push(`/call/${call.id}`);
  };

  const findMessage = useCallback(
    (messageId: number) => {
      const target = String(messageId);

      return messages.find((message) =>
        getMessageIds(message).includes(target)
      );
    },
    [messages, getMessageIds]
  );

  const getPrimaryMessageId = useCallback(
    (message: Message): number | null => {
      const candidates = [
        message.server_id,
        message.id,
      ];

      for (const candidate of candidates) {
        const value = Number(candidate);

        if (
          Number.isSafeInteger(value) &&
          value > 0
        ) {
          return value;
        }
      }

      return null;
    },
    []
  );

  const registerMessageRef = useCallback(
    (
      message: Message,
      node: View | null
    ) => {
      const ids = getMessageIds(message);

      if (!node) {
        ids.forEach((id) => {
          messageRefs.current.delete(id);
        });

        return;
      }

      ids.forEach((id) => {
        messageRefs.current.set(id, node);
      });
    },
    [getMessageIds]
  );

  const closeReactionPicker = useCallback(() => {
    setActiveReaction(null);
    onCloseReactionPicker?.();
  }, [onCloseReactionPicker]);

  useEffect(() => {
    if (selectedMessages.size !== 1) {
      setActiveReaction(null);
    }
  }, [selectedMessages]);

  const highlightMessage = useCallback(
    (messageId: number) => {
      if (highlightTimeoutRef.current) {
        clearTimeout(highlightTimeoutRef.current);
      }

      setHighlightedMessageId(messageId);

      highlightTimeoutRef.current = setTimeout(
        () => {
          setHighlightedMessageId(null);
          highlightTimeoutRef.current = null;
        },
        HIGHLIGHT_DURATION
      );
    },
    []
  );

  useEffect(() => {
    return () => {
      if (highlightTimeoutRef.current) {
        clearTimeout(highlightTimeoutRef.current);
      }
    };
  }, []);

  const groupedTimeline = useMemo(() => {
    return timelineItems.reduce(
      (
        acc: Record<string, TimelineItem[]>,
        item
      ) => {
        const date = formatMessageDate(
          item.created_at
        );

        if (!acc[date]) {
          acc[date] = [];
        }

        acc[date].push(item);

        return acc;
      },
      {}
    );
  }, [timelineItems]);

  const groupedEntries =
    Object.entries(groupedTimeline);

  const mediaPriorityIds = useMemo(() => {
    const ids = new Set<string>();

    let count = 0;

    for (const msg of messages) {
      const isMedia = [
        "image",
        "video",
        "gif",
        "sticker",
        "gallery",
      ].includes(msg.media_type ?? "");

      if (!isMedia) continue;

      if (count < 10) {
        const id =
          msg.client_id ?? msg.id;

        if (id != null) {
          ids.add(String(id));
          count++;
        }
      }
    }

    return ids;
  }, [messages]);

  useEffect(() => {
    messages.slice(-20).forEach((msg) => {
      if (
        ![
          "image",
          "gif",
          "sticker",
          "gallery",
        ].includes(msg.media_type ?? "")
      ) {
        return;
      }

      const urls = [
        ...(msg.media_url ?? []),
        ...(msg.thumbnail ?? []),
      ];

      urls.forEach((url) => {
        if (
          typeof url === "string" &&
          url.length > 0
        ) {
          Image.prefetch(url).catch(() => {});
        }
      });
    });
  }, [messages]);

  useEffect(() => {
    restoringScrollRef.current = true;
    scrollRestoredRef.current = false;
    jumpGenerationRef.current++;
    jumpInProgressRef.current = false;
    pendingJumpIdRef.current = null;
    messageRefs.current.clear();
    messagePositions.current.clear();
    lastMessageRef.current = null;
    lastReadMessageKeyRef.current = null;
    setHighlightedMessageId(null);

    if (highlightTimeoutRef.current) {
      clearTimeout(highlightTimeoutRef.current);
      highlightTimeoutRef.current = null;
    }

    setScrollReady(false);
    setUnreadCount(0);
    setShowScrollButton(false);
  }, [chatId, currentUserId]);

  // ====================================
  // DIRECT MESSAGE MEASUREMENT
  // ====================================

  const measureMessage = useCallback(
    (
      messageId: number
    ): Promise<MessagePosition | null> => {
      return new Promise((resolve) => {
        const targetRef =
          messageRefs.current.get(String(messageId));

        const content =
          contentRef.current;

        if (!targetRef || !content) {
          resolve(null);
          return;
        }

        targetRef.measureLayout(
          content,
          (x, y, width, height) => {
            if (
              !Number.isFinite(y) ||
              !Number.isFinite(height)
            ) {
              resolve(null);
              return;
            }

            const position = {
              y,
              height,
            };

            messagePositions.current.set(
              String(messageId),
              position
            );

            resolve(position);
          },
          () => {
            resolve(null);
          }
        );
      });
    },
    []
  );

  const waitForMessageLayout = useCallback(
    async (
      messageId: number,
      generation: number
    ): Promise<MessagePosition | null> => {
      const startedAt = Date.now();

      let attempts = 0;

      while (
        Date.now() - startedAt < LAYOUT_TIMEOUT
      ) {
        if (
          generation !== jumpGenerationRef.current
        ) {
          return null;
        }

        attempts++;

        const position =
          await measureMessage(messageId);

        if (position) {
          console.log(
            "[JUMP] Native message position found:",
            {
              messageId,
              y: position.y,
              height: position.height,
              attempts,
            }
          );

          return position;
        }

        await nextFrame();

        // Allow native layout and animation
        // updates to settle between attempts.
        if (attempts % 8 === 0) {
          await delay(50);
        }
      }

      console.warn(
        "[JUMP] Message measurement timed out:",
        {
          messageId,
          hasReference: messageRefs.current.has(
            String(messageId)
          ),
          hasContentRef: !!contentRef.current,
          attempts,
        }
      );

      return null;
    },
    [measureMessage]
  );

  // ====================================
  // EXECUTE JUMP
  // ====================================

  const executeJump = useCallback(
    async (
      messageId: number,
      generation: number
    ) => {
      const message = findMessage(messageId);

      if (!message) {
        console.warn(
          "[JUMP] Target message is not loaded:",
          messageId
        );

        return false;
      }

      const primaryId =
        getPrimaryMessageId(message);

      if (!primaryId) {
        console.error(
          "[JUMP] Target has no valid server ID:",
          message
        );

        return false;
      }

      if (
        !scrollRef.current ||
        !contentRef.current
      ) {
        console.warn(
          "[JUMP] ScrollView is not ready."
        );

        return false;
      }

      /**
       * Wait for actual native measurements.
       */
      const position =
        await waitForMessageLayout(
          primaryId,
          generation
        );

      if (
        generation !== jumpGenerationRef.current
      ) {
        return false;
      }

      if (!position) {
        return false;
      }

      const targetOffset = Math.max(
        0,
        position.y - JUMP_TOP_OFFSET
      );

      console.log(
        "[JUMP] Scrolling to original message:",
        {
          messageId,
          primaryId,
          messageY: position.y,
          targetOffset,
        }
      );

      highlightMessage(primaryId);

      scrollRef.current.scrollTo({
        y: targetOffset,
        animated: true,
      });

      await delay(450);

      if (
        generation !== jumpGenerationRef.current
      ) {
        return false;
      }

      const finalPosition =
        await measureMessage(primaryId);

      if (finalPosition) {
        const finalOffset = Math.max(
          0,
          finalPosition.y - JUMP_TOP_OFFSET
        );

        const currentOffset =
          previousScrollOffsetRef.current;

        if (
          Math.abs(finalOffset - currentOffset) > 60
        ) {
          scrollRef.current?.scrollTo({
            y: finalOffset,
            animated: true,
          });
        }
      }

      console.log(
        "[JUMP] Successfully completed:",
        primaryId
      );

      return true;
    },
    [
      findMessage,
      getPrimaryMessageId,
      waitForMessageLayout,
      measureMessage,
      highlightMessage,
    ]
  );

  // ====================================
  // PUBLIC JUMP FUNCTION
  // ====================================

  const jumpToMessage = useCallback(
    async (messageId: number) => {
      const targetId = Number(messageId);

      if (
        !Number.isSafeInteger(targetId) ||
        targetId <= 0
      ) {
        console.warn(
          "[JUMP] Invalid message ID:",
          messageId
        );

        return;
      }

      /**
       * A new request supersedes an old
       * request rather than silently ignoring
       * another reply tap.
       */
      const generation =
        ++jumpGenerationRef.current;

      jumpInProgressRef.current = true;

      try {
        console.log(
          "[JUMP] Starting:",
          targetId
        );

        let message = findMessage(targetId);

        /**
         * If the message isn't currently
         * loaded, request its message window.
         */
        if (!message) {
          if (!loadMessageWindow) {
            console.error(
              "[JUMP] No message loader available:",
              targetId
            );

            return;
          }

          pendingJumpIdRef.current = targetId;

          console.log(
            "[JUMP] Loading target message window:",
            targetId
          );

          await loadMessageWindow(targetId);

          if (
            generation !== jumpGenerationRef.current
          ) {
            return;
          }

          for (let attempt = 0; attempt < 30; attempt++) {
            await delay(100);

            if (
              generation !== jumpGenerationRef.current
            ) {
              return;
            }

            message = findMessage(targetId);

            if (message) break;
          }
        }

        if (!message) {
          console.error(
            "[JUMP] Message window loaded but target is still unavailable:",
            targetId
          );

          return;
        }

        const primaryId =
          getPrimaryMessageId(message);

        if (!primaryId) {
          console.error(
            "[JUMP] Could not resolve server message ID:",
            message
          );

          return;
        }

        console.log(
          "[JUMP] Target resolved:",
          {
            requestedId: targetId,
            messageId: message.id,
            serverId: message.server_id,
            clientId: message.client_id,
            primaryId,
            hasReference: messageRefs.current.has(
              String(primaryId)
            ),
          }
        );

        /**
         * Execute the actual native scroll.
         */
        const success = await executeJump(
          primaryId,
          generation
        );

        if (!success) {
          console.error(
            "[JUMP] Unable to complete jump:",
            primaryId
          );
        }

      } catch (error) {
        console.error(
          "[JUMP] Failed:",
          error
        );

      } finally {
        if (
          generation === jumpGenerationRef.current
        ) {
          pendingJumpIdRef.current = null;

          jumpInProgressRef.current = false;
        }
      }
    },
    [
      findMessage,
      loadMessageWindow,
      getPrimaryMessageId,
      executeJump,
    ]
  );

  // ====================================
  // IMPERATIVE HANDLE
  // ====================================

  useImperativeHandle(
    ref,
    () => ({
      jumpToMessage,
      closeReactionPicker,
    }),
    [
      jumpToMessage,
      closeReactionPicker,
    ]
  );

  // ====================================
  // READ RECEIPTS
  // ====================================

  const markVisibleMessagesAsRead = useCallback(
    (scrollOffset: number) => {
      if (restoringScrollRef.current) {
        return;
      }

      const visibleBottom =
        scrollOffset + containerHeight;

      let lastVisible: {
        message: Message;
        top: number;
      } | null = null;

      for (const message of messages) {
        const id = getPrimaryMessageId(message);

        if (!id) continue;

        const position =
          messagePositions.current.get(String(id));

        if (!position) continue;

        if (
          position.y >= scrollOffset &&
          position.y <= visibleBottom
        ) {
          if (
            !lastVisible ||
            position.y > lastVisible.top
          ) {
            lastVisible = {
              message,
              top: position.y,
            };
          }
        }
      }

      if (!lastVisible) return;

      const message = lastVisible.message;

      const messageId =
        message.id != null
          ? String(message.id)
          : undefined;

      const clientId =
        message.client_id != null
          ? String(message.client_id)
          : undefined;

      if (!messageId && !clientId) return;

      const readKey = clientId ?? messageId;

      if (!readKey) return;
  
      if (
        readKey === lastReadMessageKeyRef.current
      ) {
        return;
      }
  
      lastReadMessageKeyRef.current = readKey;

      saveChatRead({
        chatId,
        userId: currentUserId,
        messageId,
        clientId,
      }).catch((error) => {
        console.error(
          "[CHAT READ] Failed:",
          error
        );
      });
    },
    [
      chatId,
      currentUserId,
      messages,
      containerHeight,
      getPrimaryMessageId,
    ]
  );

  // ====================================
  // SCROLL HANDLER
  // ====================================

  const handleScroll = useCallback(
    (
      event: NativeSyntheticEvent<NativeScrollEvent>
    ) => {
      const {
        contentOffset,
        contentSize,
        layoutMeasurement,
      } = event.nativeEvent;

      const scrollOffset =
        contentOffset.y;

      const distanceFromBottom =
        contentSize.height -
        scrollOffset -
        layoutMeasurement.height;

      previousScrollOffsetRef.current =
        scrollOffset;

      const atBottom =
        distanceFromBottom < 100;

      setShowScrollButton(!atBottom);

      if (atBottom) {
        setUnreadCount(0);
      }

      markVisibleMessagesAsRead(scrollOffset);

      // Save scroll position.

      if (!restoringScrollRef.current) {
        let firstVisible: {
          message: Message;
          top: number;
        } | null = null;

        for (const message of messages) {
          const id = getPrimaryMessageId(message);

          if (!id) continue;

          const position =
            messagePositions.current.get(String(id));

          if (
            !position ||
            position.y < scrollOffset - 100
          ) {
            continue;
          }

          if (
            !firstVisible ||
            position.y < firstVisible.top
          ) {
            firstVisible = {
              message,
              top: position.y,
            };
          }
        }

        if (firstVisible) {
          const message = firstVisible.message;

          saveChatScroll({
            chatId,
            userId: currentUserId,
            messageId: message.id,
            clientId: message.client_id,
            offset:
              scrollOffset - firstVisible.top,
          });
        }
      }

      // Load older messages.

      if (
        loadMore &&
        hasMore &&
        !loadingMoreRef.current &&
        scrollOffset < 300
      ) {
        loadingMoreRef.current = true;

        previousContentHeightRef.current =
          contentSize.height;

        Promise.resolve()
          .then(() => loadMore())
          .catch((error) => {
            console.error(
              "[LOAD OLDER] Failed:",
              error
            );
          })
          .finally(() => {
            loadingMoreRef.current = false;
          });
      }

      // Load newer messages.

      if (
        loadNewer &&
        hasNewer &&
        !loadingNewerRef.current &&
        distanceFromBottom < 300
      ) {
        loadingNewerRef.current = true;

        previousScrollOffsetRef.current =
          scrollOffset;

        Promise.resolve()
          .then(() => loadNewer())
          .catch((error) => {
            console.error(
              "[LOAD NEWER] Failed:",
              error
            );
          })
          .finally(() => {
            loadingNewerRef.current = false;
          });
      }
    },
    [
      messages,
      chatId,
      currentUserId,
      loadMore,
      loadNewer,
      hasMore,
      hasNewer,
      markVisibleMessagesAsRead,
      getPrimaryMessageId,
    ]
  );

  // ====================================
  // CONTENT SIZE CHANGED
  // ====================================

  const handleContentSizeChange = useCallback(
    (
      _width: number,
      height: number
    ) => {
      if (loadingMoreRef.current) {
        const difference =
          height -
          previousContentHeightRef.current;

        if (difference > 0) {
          scrollRef.current?.scrollTo({
            y:
              previousScrollOffsetRef.current +
              difference,
            animated: false,
          });
        }

        loadingMoreRef.current = false;
      }

      if (loadingNewerRef.current) {
        scrollRef.current?.scrollTo({
          y: previousScrollOffsetRef.current,
          animated: false,
        });

        loadingNewerRef.current = false;
      }
    },
    []
  );

  // ====================================
  // RESTORE SCROLL
  // ====================================

  useEffect(() => {
    if (!timelineItems.length) return;

    let cancelled = false;

    const restoreScroll = async () => {
      try {
        restoringScrollRef.current = true;

        scrollRestoredRef.current = false;

        setScrollReady(false);

        const saved = await getChatScroll(
          chatId,
          currentUserId
        );

        if (cancelled) return;

        const savedRead = await getChatRead(
          chatId,
          currentUserId
        );

        if (cancelled) return;

        if (savedRead) {
          lastReadMessageKeyRef.current =
            savedRead.clientId ??
            savedRead.messageId ??
            null;
        }

        await delay(250);

        if (cancelled) return;

        let restored = false;

        if (saved) {
          const targetMessage = messages.find(
            (msg) =>
              String(msg.id) ===
                String(saved.messageId) ||
              String(msg.client_id) ===
                String(saved.clientId)
          );

          if (targetMessage) {
            const id =
              getPrimaryMessageId(targetMessage);

            if (id) {
              const position =
                await measureMessage(id);

              if (
                !cancelled &&
                position
              ) {
                scrollRef.current?.scrollTo({
                  y: Math.max(
                    0,
                    position.y +
                    (saved.offset ?? 0)
                  ),
                  animated: false,
                });

                restored = true;
              }
            }
          }
        }

        if (cancelled) return;

        if (!restored) {
          scrollRef.current?.scrollToEnd({
            animated: false,
          });
        }

        await delay(150);

        if (cancelled) return;

        const last =
          messages[messages.length - 1];

        lastMessageRef.current =
          last
            ? last.client_id ?? last.id
            : null;

        scrollRestoredRef.current = true;

        restoringScrollRef.current = false;

        setScrollReady(true);

      } catch (error) {
        console.error(
          "[CHAT SCROLL RESTORE] Failed:",
          error
        );

        if (cancelled) return;

        scrollRef.current?.scrollToEnd({
          animated: false,
        });

        restoringScrollRef.current = false;

        scrollRestoredRef.current = true;

        setScrollReady(true);
      }
    };

    restoreScroll();

    return () => {
      cancelled = true;
    };
  }, [
    chatId,
    currentUserId,
    messages,
    measureMessage,
    getPrimaryMessageId,
  ]);

  // ====================================
  // NEW MESSAGES / UNREAD
  // ====================================

  useEffect(() => {
    if (!scrollRestoredRef.current) {
      prevCountRef.current = messages.length;
      return;
    }

    const previousCount =
      prevCountRef.current;

    if (messages.length > previousCount) {
      const newMessages =
        messages.slice(previousCount);

      const incoming = newMessages.filter(
        (msg) =>
          String(msg.sender) !==
          String(currentUserId)
      );

      if (incoming.length > 0) {
        setUnreadCount(
          (previous) =>
            previous + incoming.length
        );
      }
    }

    prevCountRef.current = messages.length;
  }, [messages, currentUserId]);

  // ====================================
  // SCROLL TO BOTTOM
  // ====================================

  const scrollToBottom = useCallback(() => {
    scrollRef.current?.scrollToEnd({
      animated: true,
    });

    setUnreadCount(0);

    setTimeout(() => {
      markVisibleMessagesAsRead(
        previousScrollOffsetRef.current
      );
    }, 300);
  }, [markVisibleMessagesAsRead]);

  // ====================================
  // DUPLICATE DETECTION
  // ====================================

  useEffect(() => {
    const seen = new Map<string, Message[]>();

    for (const message of messages) {
      const identity =
        message.client_id
          ? `client:${message.client_id}`
          : message.id != null
            ? `server:${message.id}`
            : null;

      if (!identity) continue;

      const existing =
        seen.get(identity) ?? [];

      existing.push(message);

      seen.set(identity, existing);
    }

    const duplicates = [...seen.entries()]
      .filter(([, items]) => items.length > 1);

    if (duplicates.length) {
      console.error(
        "[MESSAGE DUPLICATES]",
        duplicates.map(([identity, items]) => ({
          identity,
          count: items.length,
          messages: items.map((m) => ({
            id: m.id,
            server_id: m.server_id,
            client_id: m.client_id,
          })),
        }))
      );
    }
  }, [messages]);

  // ====================================
  // CONTAINER LAYOUT
  // ====================================

  const handleContainerLayout = useCallback(
    (event: LayoutChangeEvent) => {
      setContainerHeight(
        event.nativeEvent.layout.height
      );
    },
    []
  );

  // ====================================
  // RENDER
  // ====================================

  return (
    <View
      className="flex-1"
      onLayout={handleContainerLayout}
      style={{
        opacity: scrollReady ? 1 : 0,
      }}
    >
      <ScrollView
        ref={scrollRef}
        className="flex-1"

        contentContainerStyle={{
          paddingHorizontal: 8,
          paddingTop: 20,
          paddingBottom: 20,
          flexGrow: 1,
        }}

        keyboardShouldPersistTaps="handled"

        showsVerticalScrollIndicator={false}

        onScroll={handleScroll}

        onContentSizeChange={
          handleContentSizeChange
        }

        scrollEventThrottle={16}
      >
        {/* IMPORTANT:
            All message positions are measured
            relative to this single content View.
        */}

        <View
          ref={contentRef}
          collapsable={false}
          className="flex-grow"
        >
          {groupedEntries.map(
            ([date, items]) => (
              <View
                key={date}
                className="mb-4"
              >
                {/* DATE */}

                <View className="mb-4 items-center">
                  <View className="rounded-full bg-gray-700 px-3 py-1">
                    <Text className="text-[11px] text-white">
                      {date}
                    </Text>
                  </View>
                </View>

                {/* TIMELINE */}

                {items.map((item, index) => {

                  // CALL EVENTS

                  if (isCallTimelineItem(item)) {
                    return (
                      <View
                        key={`call-${item.id}`}
                        className="w-full"
                      >
                        <CallMessageBubble
                          call={item}
                          currentUserId={currentUserId}
                          onPress={handleCallMessagePress}
                          selectedMessages={selectedMessages}
                          toggleSelectMessage={
                            toggleSelectMessage
                          }
                        />
                      </View>
                    );
                  }

                  // NORMAL MESSAGES

                  const msg = item as Message;

                  const isCurrentUser =
                    String(msg.sender) ===
                    String(currentUserId);

                  const prev = items[index - 1];

                  const sameUser =
                    !!prev &&
                    !isCallTimelineItem(prev) &&
                    String(prev.sender) ===
                      String(msg.sender);

                  const messageKey =
                    getMessageKey(msg);

                  if (
                    messageKey === null ||
                    messageKey === undefined
                  ) {
                    return null;
                  }

                  const isMedia = [
                    "image",
                    "video",
                    "gif",
                    "sticker",
                    "gallery",
                  ].includes(msg.media_type ?? "");

                  const priority =
                    isMedia &&
                    mediaPriorityIds.has(
                      String(msg.client_id ?? msg.id)
                    );

                  const positionKey =
                    String(messageKey);

                  return (
                    <View
                      key={`message-${positionKey}`}

                      ref={(node) => {
                        registerMessageRef(
                          msg,
                          node
                        );
                      }}

                      collapsable={false}

                      onLayout={(event) => {
                        const id =
                          getPrimaryMessageId(msg);

                        if (!id) return;

                        const layout =
                          event.nativeEvent.layout;

                        /**
                         * Store a provisional position.
                         * The actual jump uses measureLayout.
                         */
                        messagePositions.current.set(
                          String(id),
                          {
                            y: layout.y,
                            height: layout.height,
                          }
                        );
                      }}
                    >
                      <PrivateBubble
                        msg={msg}

                        isCurrentUser={
                          isCurrentUser
                        }

                        sameUser={sameUser}

                        priority={priority}

                        resendPendingMessage={
                          resendPendingMessage
                        }

                        retryFailedMessage={
                          retryFailedMessage
                        }

                        resendMedia={resendMedia}

                        selectedMessages={
                          selectedMessages
                        }

                        highlightedMessageId={
                          highlightedMessageId
                        }

                        toggleSelectMessage={
                          toggleSelectMessage
                        }

                        selectedMode={
                          selectedMessages.size > 0
                        }

                        previewState={
                          previewState
                        }

                        setPreviewState={
                          setPreviewState
                        }

                        onOpenDrawer={
                          onOpenDrawer
                        }

                        closeReactionPicker={
                          closeReactionPicker
                        }

                        jumpToMessage={
                          jumpToMessage
                        }

                        clearSelection={
                          clearSelection
                        }

                        replyingTo={replyingTo}

                        setReplyingTo={onReply}

                        onReaction={onReaction}

                        activeReaction={
                          activeReaction
                        }

                        setActiveReaction={
                          setActiveReaction
                        }

                        onForward={onForward}
                      />
                    </View>
                  );
                })}
              </View>
            )
          )}
        </View>
      </ScrollView>

      {/* SCROLL TO BOTTOM */}

      {showScrollButton && (
        <View className="absolute bottom-5 right-4 z-50">
          <Pressable
            onPress={scrollToBottom}
            className="
              h-12
              w-12
              items-center
              justify-center
              rounded-full
              border
              border-gray-300
              bg-gray-200
              shadow-lg
              dark:border-gray-700
              dark:bg-gray-900
            "
          >
            <ArrowDown
              size={19}
              color="#6b7280"
            />

            {unreadCount > 0 && (
              <View
                className="
                  absolute
                  -right-1
                  -top-1
                  h-5
                  min-w-5
                  items-center
                  justify-center
                  rounded-full
                  bg-red-500
                  px-1
                "
              >
                <Text className="text-[11px] text-white">
                  {unreadCount > 99
                    ? "99+"
                    : unreadCount}
                </Text>
              </View>
            )}
          </Pressable>
        </View>
      )}
    </View>
  );
});

export default MessageBubbles;