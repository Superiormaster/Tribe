import React, {
  useRef,
  useState,
  useEffect,
  useMemo,
  useCallback,
  useImperativeHandle,
} from "react";

import {
  NativeScrollEvent,
  NativeSyntheticEvent,
  Pressable,
  ScrollView,
  Text,
  View,
} from "react-native";

import CommunityBubbles from "@/components/communityChat/CommunityBubbles";
import formatMessageDate from "@/components/chat/utils";

import {
  saveCommunityChatScroll,
  getCommunityChatScroll,
  saveCommunityRead,
  getCommunityRead,
} from "@/lib/communityMessageDB";

import { Message } from "@/utils/chat/messageContract";

type Props = {
  communityId: number;
  messages: Message[];
  currentUserId: number;

  loadMore?: () => void;
  loadNewer?: () => void;
  hasMore?: boolean;
  hasNewer?: boolean;

  onCloseReactionPicker: () => void;

  resendPendingMessage?: (
    msg: Message
  ) => void;

  retryFailedMessage?: (
    msg: Message
  ) => void;

  resendMedia: (
    message: any
  ) => void;

  selectedMessages: Set<string | number>;

  toggleSelectMessage: (
    id: string | number
  ) => void;

  clearSelection: () => void;

  previewState: {
    files: any[];
    index: number;
    msg: any;
    isMine: boolean;
    onReply?: (msg: Message) => void;
  } | null;

  setPreviewState: React.Dispatch<
    React.SetStateAction<{
      files: any[];
      index: number;
      msg: any;
      isMine: boolean;
      onReply?: (msg: Message) => void;
    } | null>
  >;

  onCancelReply?: () => void;

  onForward: (
    messages: Message[]
  ) => void;

  onReaction?: (
    messageId: any,
    emoji: string
  ) => void;

  loadMessageWindow?: (
    messageId: number
  ) => Promise<void>;

  replyingTo?: any;

  onReply?: (
    msg: Message
  ) => void;

  onOpenDrawer?: (
    mode: "plus" | "emoji"
  ) => void;
};

export type CommunityMessageBubblesHandle = {
  jumpToMessage: (
    messageId: number
  ) => Promise<void>;

  closeReactionPicker: () => void;
};

type MessageLayout = {
  y: number;
  height: number;
};

const CommunityMessageBubbles =
  React.forwardRef<
    CommunityMessageBubblesHandle,
    Props
  >(function CommunityMessageBubbles(
    {
      communityId,
      messages,
      currentUserId,
      loadMore,
      loadNewer,
      hasMore,
      hasNewer,
      loadMessageWindow,
      onCloseReactionPicker,
      resendPendingMessage,
      retryFailedMessage,
      resendMedia,
      onReaction,
      onOpenDrawer,
      onReply,
      onForward,
      replyingTo,
      selectedMessages,
      previewState,
      setPreviewState,
      toggleSelectMessage,
      clearSelection,
    },
    ref
  ) {
    const scrollRef =
      useRef<ScrollView | null>(null);

    const messageLayoutsRef =
      useRef<
        Map<string | number, MessageLayout>
      >(new Map());

    const messageRefs =
      useRef<
        Map<
          string | number,
          View | null
        >
      >(new Map());

    const activeReactionRef =
      useRef<string | null>(null);

    const hasScrolledInitially =
      useRef(false);

    const jumpInProgressRef =
      useRef(false);

    const loadingMoreRef =
      useRef(false);

    const loadingNewerRef =
      useRef(false);

    const lastMessageRef =
      useRef<string | number | null>(
        null
      );

    const lastUnreadMessageIdRef =
      useRef<
        Message["id"] | string | null
      >(null);

    const lastReadMessageKeyRef =
      useRef<string | number | null>(
        null
      );

    const restoringScrollRef =
      useRef(true);

    const scrollReadyRef =
      useRef(false);

    const scrollRestoredRef =
      useRef(false);

    const prevCountRef =
      useRef(0);

    const scrollYRef =
      useRef(0);

    const contentHeightRef =
      useRef(0);

    const viewportHeightRef =
      useRef(0);

    const [activeReaction, setActiveReaction] =
      useState<string | null>(null);

    const [showScrollButton, setShowScrollButton] =
      useState(false);

    const [scrollReady, setScrollReady] =
      useState(false);

    const [unreadCount, setUnreadCount] =
      useState(0);

    const [contentHeight, setContentHeight] =
      useState(0);

    const getMessageKey =
      useCallback((msg: Message) => {
        return msg.client_id ?? msg.id;
      }, []);

    /*
     * ------------------------------------------------
     * REACTION PICKER
     * ------------------------------------------------
     */

    const closeReactionPicker =
      useCallback(() => {
        setActiveReaction(null);
        activeReactionRef.current =
          null;

        onCloseReactionPicker?.();
      }, [onCloseReactionPicker]);

    useEffect(() => {
      if (selectedMessages.size !== 1) {
        setActiveReaction(null);
        activeReactionRef.current =
          null;
      }
    }, [selectedMessages]);

    /*
     * ------------------------------------------------
     * MESSAGE LAYOUT
     * ------------------------------------------------
     */

    const registerMessageLayout =
      useCallback(
        (
          messageId: string | number,
          layout: MessageLayout
        ) => {
          messageLayoutsRef.current.set(
            messageId,
            layout
          );
        },
        []
      );

    const registerMessageRef =
      useCallback(
        (
          messageId: string | number,
          node: View | null
        ) => {
          messageRefs.current.set(
            messageId,
            node
          );
        },
        []
      );

    /*
     * ------------------------------------------------
     * HIGHLIGHT MESSAGE
     * ------------------------------------------------
     */

    const highlightTimerRef =
      useRef<ReturnType<
        typeof setTimeout
      > | null>(null);

    const highlightMessage =
      useCallback(
        (messageId: number) => {
          /*
           * CommunityBubbles can receive the
           * jump target through its normal state.
           *
           * Since React Native has no DOM class
           * manipulation, we use the native
           * message ref/layout as the target.
           */

          const target =
            messageRefs.current.get(
              messageId
            );

          if (!target) {
            return;
          }

          /*
           * Give the target a temporary
           * visual indication through a native
           * event/state.
           *
           * The bubble itself remains responsible
           * for its own styling.
           */
          if (highlightTimerRef.current) {
            clearTimeout(
              highlightTimerRef.current
            );
          }

          highlightTimerRef.current =
            setTimeout(() => {
              highlightTimerRef.current =
                null;
            }, 2000);
        },
        []
      );

    useEffect(() => {
      return () => {
        if (highlightTimerRef.current) {
          clearTimeout(
            highlightTimerRef.current
          );
        }
      };
    }, []);

    /*
     * ------------------------------------------------
     * JUMP TO MESSAGE
     * ------------------------------------------------
     */

    const jumpToMessage =
      useCallback(
        async (messageId: number) => {
          if (
            jumpInProgressRef.current
          ) {
            console.log(
              "[JUMP] Already in progress"
            );
            return;
          }

          if (!messageId) {
            console.warn(
              "[JUMP] Invalid message ID:",
              messageId
            );
            return;
          }

          if (!scrollRef.current) {
            console.warn(
              "[JUMP] Scroll container unavailable"
            );
            return;
          }

          jumpInProgressRef.current =
            true;

          try {
            console.log(
              "[JUMP] Starting:",
              messageId
            );

            let targetLayout =
              messageLayoutsRef.current.get(
                messageId
              );

            /*
             * If the message isn't currently
             * rendered, ask the parent to load
             * its window.
             */
            if (!targetLayout) {
              console.log(
                "[JUMP] Message not rendered."
              );

              if (!loadMessageWindow) {
                console.warn(
                  "[JUMP] loadMessageWindow unavailable."
                );

                return;
              }

              await loadMessageWindow(
                messageId
              );

              /*
               * Wait for React Native to render
               * the newly loaded messages.
               */
              for (
                let i = 0;
                i < 50;
                i++
              ) {
                await new Promise<void>(
                  (resolve) => {
                    requestAnimationFrame(
                      () => resolve()
                    );
                  }
                );

                targetLayout =
                  messageLayoutsRef.current.get(
                    messageId
                  );

                if (targetLayout) {
                  break;
                }
              }
            }

            if (!targetLayout) {
              console.warn(
                "[JUMP] Message could not be rendered:",
                messageId
              );

              return;
            }

            const viewportHeight =
              viewportHeightRef.current;

            const targetCenter =
              targetLayout.y +
              targetLayout.height / 2;

            const targetOffset =
              targetCenter -
              viewportHeight / 2;

            const maxOffset = Math.max(
              0,
              contentHeightRef.current -
                viewportHeight
            );

            const finalOffset =
              Math.max(
                0,
                Math.min(
                  targetOffset,
                  maxOffset
                )
              );

            scrollRef.current.scrollTo({
              y: finalOffset,
              animated: true,
            });

            setTimeout(() => {
              highlightMessage(
                messageId
              );
            }, 400);

            console.log(
              "[JUMP] Completed:",
              messageId
            );
          } catch (error) {
            console.error(
              "[JUMP] Failed:",
              error
            );
          } finally {
            setTimeout(() => {
              jumpInProgressRef.current =
                false;
            }, 450);
          }
        },
        [
          loadMessageWindow,
          highlightMessage,
        ]
      );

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

    /*
     * ------------------------------------------------
     * RESET WHEN COMMUNITY / USER CHANGES
     * ------------------------------------------------
     */

    useEffect(() => {
      restoringScrollRef.current = true;
      scrollReadyRef.current = false;
      scrollRestoredRef.current = false;

      hasScrolledInitially.current =
        false;

      lastMessageRef.current = null;

      lastReadMessageKeyRef.current =
        null;

      messageLayoutsRef.current.clear();
      messageRefs.current.clear();

      setScrollReady(false);
      setUnreadCount(0);
      setShowScrollButton(false);
    }, [
      communityId,
      currentUserId,
    ]);

    /*
     * ------------------------------------------------
     * MEDIA PRELOADING
     * ------------------------------------------------
     */

    useEffect(() => {
      let cancelled = false;

      const preloadImage = async (
        url?: string | null
      ) => {
        if (!url || cancelled) {
          return;
        }

        try {
          await Image.prefetch(url);
        } catch {
          // Ignore preload failures.
        }
      };

      messages
        .slice(-20)
        .forEach((msg) => {
          if (cancelled) return;

          const type =
            msg.media_type;

          if (!type) return;

          const urls = Array.isArray(
            msg.media_url
          )
            ? msg.media_url
            : msg.media_url
              ? [msg.media_url]
              : [];

          const thumbnails =
            Array.isArray(msg.thumbnail)
              ? msg.thumbnail
              : msg.thumbnail
                ? [msg.thumbnail]
                : [];

          switch (type) {
            case "image":
            case "gif":
            case "sticker":
            case "gallery":
              urls.forEach(
                (url: string) =>
                  preloadImage(url)
              );

              thumbnails.forEach(
                (url: string) =>
                  preloadImage(url)
              );
              break;

            case "video":
              /*
               * Native video metadata is handled
               * by expo-video when the bubble renders.
               *
               * We still preload thumbnails.
               */
              thumbnails.forEach(
                (url: string) =>
                  preloadImage(url)
              );
              break;

            case "audio":
              /*
               * No browser Audio object exists
               * in React Native.
               *
               * Audio loading/playback is handled
               * by AudioBubble.
               */
              break;

            default:
              break;
          }
        });

      return () => {
        cancelled = true;
      };
    }, [messages]);

    /*
     * ------------------------------------------------
     * LOAD MORE / LOAD NEWER
     * ------------------------------------------------
     */

    const handleScroll =
      useCallback(
        async (
          event: NativeSyntheticEvent<NativeScrollEvent>
        ) => {
          const {
            contentOffset,
            contentSize,
            layoutMeasurement,
          } =
            event.nativeEvent;

          const scrollY =
            contentOffset.y;

          const viewportHeight =
            layoutMeasurement.height;

          const totalHeight =
            contentSize.height;

          scrollYRef.current =
            scrollY;

          viewportHeightRef.current =
            viewportHeight;

          contentHeightRef.current =
            totalHeight;

          setContentHeight(
            totalHeight
          );

          const distanceFromBottom =
            totalHeight -
            scrollY -
            viewportHeight;

          /*
           * LOAD OLDER MESSAGES
           *
           * At the top of the chat.
           */
          if (
            loadMore &&
            hasMore &&
            !loadingMoreRef.current &&
            scrollY < 300
          ) {
            loadingMoreRef.current =
              true;

            const oldHeight =
              totalHeight;

            try {
              await loadMore();

              requestAnimationFrame(
                () => {
                  /*
                   * Scroll preservation is
                   * handled after content changes
                   * below.
                   */
                  const newHeight =
                    contentHeightRef.current;

                  const heightDifference =
                    newHeight -
                    oldHeight;

                  if (
                    heightDifference >
                    0
                  ) {
                    scrollRef.current?.scrollTo(
                      {
                        y:
                          scrollY +
                          heightDifference,
                        animated: false,
                      }
                    );
                  }

                  loadingMoreRef.current =
                    false;
                }
              );
            } catch (error) {
              loadingMoreRef.current =
                false;

              console.error(
                "[CHAT LOAD MORE] Failed:",
                error
              );
            }

            return;
          }

          /*
           * LOAD NEWER MESSAGES
           *
           * Near bottom.
           */
          if (
            loadNewer &&
            hasNewer &&
            !loadingNewerRef.current &&
            distanceFromBottom < 300
          ) {
            loadingNewerRef.current =
              true;

            const oldTop =
              scrollY;

            try {
              await loadNewer();

              requestAnimationFrame(
                () => {
                  scrollRef.current?.scrollTo(
                    {
                      y: oldTop,
                      animated: false,
                    }
                  );

                  loadingNewerRef.current =
                    false;
                }
              );
            } catch (error) {
              loadingNewerRef.current =
                false;

              console.error(
                "[CHAT LOAD NEWER] Failed:",
                error
              );
            }
          }

          /*
           * SCROLL BUTTON
           */
          const atBottom =
            distanceFromBottom < 100;

          setShowScrollButton(
            !atBottom
          );

          if (atBottom) {
            setUnreadCount(0);
          }

          /*
           * READ RECEIPT
           */
          markVisibleMessagesAsRead();
        },
        [
          loadMore,
          loadNewer,
          hasMore,
          hasNewer,
        ]
      );

    /*
     * ------------------------------------------------
     * MARK VISIBLE MESSAGES READ
     * ------------------------------------------------
     */

    const markVisibleMessagesAsRead =
      useCallback(() => {
        if (
          restoringScrollRef.current
        ) {
          return;
        }

        const viewportTop =
          scrollYRef.current;

        const viewportBottom =
          viewportTop +
          viewportHeightRef.current;

        let lastVisible:
          | {
              key: string | number;
              layout: MessageLayout;
              message: Message;
            }
          | null = null;

        for (const msg of messages) {
          const key =
            getMessageKey(msg);

          if (
            key === undefined ||
            key === null
          ) {
            continue;
          }

          const layout =
            messageLayoutsRef.current.get(
              key
            );

          if (!layout) {
            continue;
          }

          const visible =
            layout.y +
              layout.height >
              viewportTop &&
            layout.y <
              viewportBottom;

          if (visible) {
            lastVisible = {
              key,
              layout,
              message: msg,
            };
          }
        }

        if (!lastVisible) {
          return;
        }

        const messageId =
          lastVisible.message.id;

        const clientId =
          lastVisible.message.client_id;

        if (
          messageId == null &&
          clientId == null
        ) {
          return;
        }

        lastReadMessageKeyRef.current =
          clientId ??
          messageId ??
          null;

        saveCommunityRead({
          communityId,
          userId: currentUserId,
          messageId,
          clientId,
        }).catch((error) => {
          console.error(
            "[CHAT READ] Failed to save:",
            error
          );
        });
      }, [
        communityId,
        currentUserId,
        messages,
        getMessageKey,
      ]);

    /*
     * ------------------------------------------------
     * RESTORE SCROLL POSITION
     * ------------------------------------------------
     */

    useEffect(() => {
      if (!messages.length) {
        return;
      }

      let cancelled = false;

      const restoreScroll =
        async () => {
          restoringScrollRef.current =
            true;

          scrollReadyRef.current =
            false;

          scrollRestoredRef.current =
            false;

          setScrollReady(false);
          setUnreadCount(0);
          setShowScrollButton(false);

          try {
            const saved =
              await getCommunityChatScroll(
                communityId,
                currentUserId
              );

            const savedRead =
              await getCommunityRead(
                communityId,
                currentUserId
              );

            if (cancelled) {
              return;
            }

            if (savedRead) {
              lastReadMessageKeyRef.current =
                savedRead.clientId ??
                savedRead.messageId ??
                null;
            }

            /*
             * Wait for React Native layout.
             */
            await new Promise<void>(
              (resolve) => {
                requestAnimationFrame(
                  () => {
                    requestAnimationFrame(
                      () => resolve()
                    );
                  }
                );
              }
            );

            if (cancelled) {
              return;
            }

            let targetY:
              | number
              | null = null;

            if (saved) {
              const targetKey =
                saved.clientId ??
                saved.messageId;

              const target =
                messageLayoutsRef.current.get(
                  targetKey
                );

              if (target) {
                targetY =
                  target.y +
                  (saved.offset ?? 0);
              }
            }

            const finalY =
              targetY ??
              Math.max(
                0,
                contentHeightRef.current -
                  viewportHeightRef.current
              );

            scrollRef.current?.scrollTo(
              {
                y: finalY,
                animated: false,
              }
            );

            requestAnimationFrame(
              () => {
                if (cancelled) {
                  return;
                }

                const last =
                  messages[
                    messages.length - 1
                  ];

                if (last) {
                  lastMessageRef.current =
                    getMessageKey(last);
                }

                hasScrolledInitially.current =
                  true;

                scrollRestoredRef.current =
                  true;

                restoringScrollRef.current =
                  false;

                scrollReadyRef.current =
                  true;

                setUnreadCount(0);
                setShowScrollButton(
                  false
                );
                setScrollReady(true);
              }
            );
          } catch (error) {
            console.error(
              "[COMMUNITY SCROLL RESTORE] Failed:",
              error
            );

            if (cancelled) {
              return;
            }

            requestAnimationFrame(
              () => {
                if (cancelled) {
                  return;
                }

                const finalY =
                  Math.max(
                    0,
                    contentHeightRef.current -
                      viewportHeightRef.current
                  );

                scrollRef.current?.scrollTo(
                  {
                    y: finalY,
                    animated: false,
                  }
                );

                const last =
                  messages[
                    messages.length - 1
                  ];

                if (last) {
                  lastMessageRef.current =
                    getMessageKey(last);
                }

                hasScrolledInitially.current =
                  true;

                scrollRestoredRef.current =
                  true;

                restoringScrollRef.current =
                  false;

                scrollReadyRef.current =
                  true;

                setUnreadCount(0);
                setShowScrollButton(
                  false
                );
                setScrollReady(true);
              }
            );
          }
        };

      restoreScroll();

      return () => {
        cancelled = true;
      };
    }, [
      communityId,
      currentUserId,
      messages.length,
      getMessageKey,
    ]);

    /*
     * ------------------------------------------------
     * NEW MESSAGE AUTO-SCROLL
     * ------------------------------------------------
     */

    useEffect(() => {
      if (
        restoringScrollRef.current
      ) {
        prevCountRef.current =
          messages.length;

        return;
      }

      const previousCount =
        prevCountRef.current;

      if (
        messages.length >
        previousCount
      ) {
        const distanceFromBottom =
          contentHeightRef.current -
          scrollYRef.current -
          viewportHeightRef.current;

        const isNearBottom =
          distanceFromBottom < 150;

        if (isNearBottom) {
          requestAnimationFrame(() => {
            scrollRef.current?.scrollToEnd(
              {
                animated: true,
              }
            );
          });
        }
      }

      prevCountRef.current =
        messages.length;
    }, [messages.length]);

    /*
     * ------------------------------------------------
     * UNREAD MESSAGE COUNT
     * ------------------------------------------------
     */

    useEffect(() => {
      if (!messages.length) {
        return;
      }

      if (
        !scrollRestoredRef.current ||
        restoringScrollRef.current
      ) {
        return;
      }

      const readKey =
        lastReadMessageKeyRef.current;

      if (!readKey) {
        return;
      }

      const readIndex =
        messages.findIndex(
          (msg) =>
            String(
              getMessageKey(msg)
            ) === String(readKey)
        );

      if (readIndex === -1) {
        return;
      }

      const unreadMessages =
        messages
          .slice(readIndex + 1)
          .filter(
            (msg) =>
              String(msg.sender) !==
              String(currentUserId)
          );

      const distanceFromBottom =
        contentHeightRef.current -
        scrollYRef.current -
        viewportHeightRef.current;

      const atBottom =
        distanceFromBottom < 100;

      if (atBottom) {
        setUnreadCount(0);
        setShowScrollButton(false);
        return;
      }

      setUnreadCount(
        unreadMessages.length
      );

      setShowScrollButton(
        unreadMessages.length > 0 ||
          distanceFromBottom >= 100
      );
    }, [
      messages,
      currentUserId,
      getMessageKey,
    ]);

    /*
     * ------------------------------------------------
     * SCROLL TO BOTTOM
     * ------------------------------------------------
     */

    const scrollToBottom =
      useCallback(() => {
        scrollRef.current?.scrollToEnd({
          animated: true,
        });

        setUnreadCount(0);

        requestAnimationFrame(() => {
          requestAnimationFrame(() => {
            markVisibleMessagesAsRead();
          });
        });
      }, [
        markVisibleMessagesAsRead,
      ]);

    /*
     * ------------------------------------------------
     * SAVE SCROLL POSITION
     * ------------------------------------------------
     */

    useEffect(() => {
      if (
        restoringScrollRef.current
      ) {
        return;
      }

      const save = () => {
        if (
          restoringScrollRef.current
        ) {
          return;
        }

        const viewportTop =
          scrollYRef.current;

        let firstVisible:
          | {
              message: Message;
              layout: MessageLayout;
            }
          | null = null;

        for (const msg of messages) {
          const key =
            getMessageKey(msg);

          if (
            key === undefined ||
            key === null
          ) {
            continue;
          }

          const layout =
            messageLayoutsRef.current.get(
              key
            );

          if (!layout) {
            continue;
          }

          if (
            layout.y +
              layout.height >
            viewportTop
          ) {
            firstVisible = {
              message: msg,
              layout,
            };

            break;
          }
        }

        if (!firstVisible) {
          return;
        }

        const message =
          firstVisible.message;

        saveCommunityChatScroll({
          communityId,
          userId: currentUserId,
          messageId:
            message.id != null
              ? String(message.id)
              : undefined,
          clientId:
            message.client_id,
          offset:
            viewportTop -
            firstVisible.layout.y,
        });
      };

      /*
       * Save the latest position when the
       * component unmounts or dependencies change.
       */
      return () => {
        save();
      };
    }, [
      communityId,
      currentUserId,
      messages,
      getMessageKey,
    ]);

    /*
     * ------------------------------------------------
     * MEDIA PRIORITY
     * ------------------------------------------------
     */

    const mediaPriorityIds =
      useMemo(() => {
        const ids =
          new Set<string | number>();

        let count = 0;

        for (const msg of messages) {
          const isMedia = [
            "image",
            "video",
            "gif",
            "sticker",
            "gallery",
          ].includes(
            msg.media_type ?? ""
          );

          if (!isMedia) {
            continue;
          }

          if (count < 10) {
            const messageId =
              msg.client_id ??
              msg.id;

            if (
              messageId !== undefined &&
              messageId !== null
            ) {
              ids.add(messageId);
              count++;
            }
          }
        }

        return ids;
      }, [messages]);

    /*
     * ------------------------------------------------
     * GROUP BY DATE
     * ------------------------------------------------
     */

    const grouped = useMemo(() => {
      return messages.reduce(
        (
          acc: Record<
            string,
            Message[]
          >,
          msg
        ) => {
          const date =
            formatMessageDate(
              msg.created_at
            );

          if (!acc[date]) {
            acc[date] = [];
          }

          acc[date].push(msg);

          return acc;
        },
        {}
      );
    }, [messages]);

    const groupedEntries =
      Object.entries(grouped);

    /*
     * ------------------------------------------------
     * MESSAGE CLICK / PRESS
     * ------------------------------------------------
     */

    const handleBackgroundPress =
      useCallback(() => {
        clearSelection();
      }, [clearSelection]);

    /*
     * ------------------------------------------------
     * RENDER
     * ------------------------------------------------
     */

    return (
      <View className="flex-1">
        <ScrollView
          ref={scrollRef}
          className="flex-1"
          contentContainerStyle={{
            paddingHorizontal: 8,
            paddingVertical: 12,
          }}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          scrollEventThrottle={16}
          onScroll={handleScroll}
          onLayout={(event) => {
            viewportHeightRef.current =
              event.nativeEvent.layout.height;
          }}
          onContentSizeChange={(
            width,
            height
          ) => {
            contentHeightRef.current =
              height;

            setContentHeight(height);
          }}
        >
          {groupedEntries.map(
            ([date, msgs]) => (
              <View
                key={date}
                className="mb-4 mt-12"
              >
                {/* DATE */}
                <View className="mb-4 items-center justify-center">
                  <View className="rounded-full bg-gray-700 px-3 py-1">
                    <Text className="text-[11px] text-white">
                      {date}
                    </Text>
                  </View>
                </View>

                {/* MESSAGES */}
                {msgs.map(
                  (
                    msg: Message,
                    index: number
                  ) => {
                    const isCurrentUser =
                      String(
                        msg.sender
                      ) ===
                      String(
                        currentUserId
                      );

                    const prev =
                      msgs[index - 1];

                    const sameUser =
                      !!prev &&
                      String(
                        prev.sender
                      ) ===
                        String(
                          msg.sender
                        );

                    const messageKey =
                      msg.client_id ??
                      msg.id;

                    if (
                      messageKey ===
                        undefined ||
                      messageKey === null
                    ) {
                      return null;
                    }

                    const isMedia = [
                      "image",
                      "video",
                      "gif",
                      "sticker",
                      "gallery",
                    ].includes(
                      msg.media_type ?? ""
                    );

                    const priority =
                      isMedia &&
                      mediaPriorityIds.has(
                        messageKey
                      );

                    return (
                      <View
                        key={String(
                          messageKey
                        )}
                        ref={(node) => {
                          registerMessageRef(
                            messageKey,
                            node
                          );
                        }}
                        onLayout={(
                          event
                        ) => {
                          registerMessageLayout(
                            messageKey,
                            {
                              y: event
                                .nativeEvent
                                .layout
                                .y,
                              height:
                                event
                                  .nativeEvent
                                  .layout
                                  .height,
                            }
                          );
                        }}
                      >
                        <Pressable
                          onPress={
                            selectedMessages.size >
                            0
                              ? undefined
                              : undefined
                          }
                        >
                          <CommunityBubbles
                            msg={msg}
                            closeReactionPicker={
                              closeReactionPicker
                            }
                            isCurrentUser={
                              isCurrentUser
                            }
                            currentUserId={
                              currentUserId
                            }
                            sameUser={
                              sameUser
                            }
                            priority={
                              priority
                            }
                            resendPendingMessage={
                              resendPendingMessage
                            }
                            jumpToMessage={
                              jumpToMessage
                            }
                            retryFailedMessage={
                              retryFailedMessage
                            }
                            resendMedia={
                              resendMedia
                            }
                            onForward={
                              onForward
                            }
                            selectedMessages={
                              selectedMessages
                            }
                            toggleSelectMessage={
                              toggleSelectMessage
                            }
                            selectedMode={
                              selectedMessages.size >
                              0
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
                            clearSelection={
                              clearSelection
                            }
                            replyingTo={
                              replyingTo
                            }
                            setReplyingTo={
                              onReply
                            }
                            onReaction={
                              onReaction
                            }
                            activeReaction={
                              activeReaction
                            }
                            setActiveReaction={(
                              value
                            ) => {
                              setActiveReaction(
                                value
                              );

                              activeReactionRef.current =
                                value;
                            }}
                          />
                        </Pressable>
                      </View>
                    );
                  }
                )}
              </View>
            )
          )}
        </ScrollView>

        {/* Scroll-to-bottom button */}
        {showScrollButton && (
          <Pressable
            onPress={
              scrollToBottom
            }
            className="absolute bottom-4 right-4 z-50 h-12 w-12 items-center justify-center rounded-full border border-gray-300 bg-gray-300 shadow-lg dark:border-gray-700 dark:bg-gray-900"
          >
            <Text className="text-xl text-gray-800 dark:text-white">
              ↓
            </Text>

            {unreadCount > 0 && (
              <View className="absolute -right-1 -top-1 h-5 min-w-5 items-center justify-center rounded-full bg-red-500 px-1">
                <Text className="text-[11px] text-white">
                  {unreadCount >
                  99
                    ? "99+"
                    : unreadCount}
                </Text>
              </View>
            )}
          </Pressable>
        )}
      </View>
    );
  });

CommunityMessageBubbles.displayName =
  "CommunityMessageBubbles";

export default CommunityMessageBubbles;