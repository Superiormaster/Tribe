import {
  useEffect,
  useRef,
  useState,
  useCallback,
} from "react";

import { apiRequest } from "@/utils/api";

import {
  useNetwork,
} from "@/components/networkConnection/NetworkContext";

import {
  sendChatMessage,
} from "@/utils/chat/sendChatMessage";

import {
  restoreFiles,
} from "@/utils/chat/restoreFiles";

import {
  subscribeCallTimelineRefresh,
} from "@/lib/calls/callTimelineEvents";

import {
  getPendingOutbox,
} from "@/utils/chat/outbox";

import {
  prepareMessages,
} from "@/utils/chat/prepareMessages";

import {
  isRenderableMessage,
} from "@/utils/chat/isRenderableMessage";

import {
  fetchCallTimeline,
  mergeConversationTimeline,
  type CallTimelineItem,
} from "@/utils/chat/callTimeline";

import {
  saveMessages,
  getChatScroll,
  getLatestMessages,
  getMessagesWindow,
  deleteMessagesOutsideWindow,
  updateMessage,
  getPendingMessages,
  debugGetExactMessage,
} from "@/lib/messageDB";

import type {
  Message,
  MediaSource,
} from "@/utils/chat/messageContract";

import {
  createReplySnapshot,
} from "@/utils/chat/replySnapshot";

import {
  mergeMessages,
  sortMessages,
  getMessageKey,
} from "@/utils/chat/messageMerger";

type Props = {
  chatId: number | null;
  currentUser: any;
  chatUser: any;
  input: string;
  socketRef: React.MutableRefObject<any>;
  socketReady: boolean;
  setInput: (v: string) => void;
  replyingTo: any;
  setReplyingTo: (v: any) => void;
  clearDraft: () => Promise<void>;
  updateConversationStatus: (
    status: "sent" | "delivered" | "seen"
  ) => void;
};

type Reaction = {
  emoji: string;
  userIds: number[];
};

type SendMessageInput = {
  encrypted_text: string;
  mention_user_ids?: number[];
  mention_all?: boolean;
};

const createClientId = () =>
  `${Date.now()}-${Math.random()
    .toString(36)
    .slice(2, 11)}-${Math.random()
    .toString(36)
    .slice(2, 11)}`;

export function useChatMessages({
  chatId,
  currentUser,
  chatUser,
  input,
  setInput,
  replyingTo,
  setReplyingTo,
  clearDraft,
  socketRef,
  socketReady,
  updateConversationStatus,
}: Props) {
  const [
    messages,
    setMessages,
  ] = useState<Message[]>([]);

  const [page, setPage] =
    useState(1);

  const [hasMore, setHasMore] =
    useState(true);

  const [
    initializing,
    setInitializing,
  ] = useState(true);
  
  const [
    callEvents,
    setCallEvents,
  ] = useState<CallTimelineItem[]>([]);

  const [
    loadingMore,
    setLoadingMore,
  ] = useState(false);

  const [
    hasNewer,
    setHasNewer,
  ] = useState(false);

  const latestMessageIdRef =
    useRef<number | null>(null);

  const [
    loadingNewer,
    setLoadingNewer,
  ] = useState(false);

  const {
    canCommunicate,
    networkStatus,
    connectionType,
  } = useNetwork();

  // =========================
  // PRIVATE CALL TIMELINE
  // =========================
  
  const refreshPrivateCalls = useCallback(
    async () => {
      if (
        !chatId ||
        !currentUser?.id
      ) {
        return false;
      }
  
      try {
        const calls = await fetchCallTimeline(
          apiRequest,
          `api/chats/${chatId}/timeline/?limit=100`
        );
  
        setCallEvents((previous) => {
          const callMap = new Map<
            number,
            CallTimelineItem
          >();
  
          previous.forEach((call) => {
            callMap.set(Number(call.id), call);
          });
  
          calls.forEach((call) => {
            callMap.set(Number(call.id), call);
          });
  
          return Array.from(
            callMap.values()
          ).sort(
            (a, b) =>
              new Date(a.created_at).getTime() -
              new Date(b.created_at).getTime()
          );
        });
  
        return true;
  
      } catch (error) {
        console.error(
          "[useChatMessages] Failed to refresh calls:",
          error
        );
  
        return false;
      }
    },
    [
      chatId,
      currentUser?.id,
    ]
  );
  
  // =========================
  // INIT LOAD
  // =========================
  
  useEffect(() => {
    if (
      !chatId ||
      !currentUser?.id
    ) {
      return;
    }
  
    let cancelled = false;
  
    const init = async () => {
      // Always begin with the skeleton.
      setInitializing(true);
  
      // Prevent data from the previous chat
      // from appearing during initialization.
      setMessages([]);
      setCallEvents([]);
  
      try {
        // ==================================
        // 1. GET SAVED SCROLL POSITION
        // ==================================
  
        const scroll = await getChatScroll(
          chatId,
          currentUser.id
        );
  
        if (cancelled) return;
  
        // ==================================
        // 2. LOAD CACHED MESSAGE WINDOW
        // ==================================
  
        let cachedMessages: Message[] = [];
  
        if (scroll?.messageId != null) {
          cachedMessages = await getMessagesWindow(
            chatId,
            currentUser.id,
            Number(scroll.messageId),
            25,
            25
          );
        } else {
          cachedMessages = await getLatestMessages(
            chatId,
            currentUser.id,
            50
          );
        }
  
        if (cancelled) return;
  
        console.log(
          "🟢 [INIT] Cached message window:",
          {
            chatId,
            anchor: scroll?.messageId ?? null,
            count: cachedMessages.length,
          }
        );
  
        // ==================================
        // 3. BUILD SERVER MESSAGE URL
        // ==================================
  
        const url =
          scroll?.messageId != null
            ? `api/chats/${chatId}/messages/window/?anchor=${scroll.messageId}&before=25&after=25`
            : `api/chats/${chatId}/messages/window/?before=25&after=25`;
  
        // ==================================
        // 4. FETCH MESSAGES AND CALL HISTORY
        //    TOGETHER
        // ==================================
  
        let res: any = null;
  
        let initialCallEvents: CallTimelineItem[] = [];
  
        const results = await Promise.allSettled([
          apiRequest(url),
  
          fetchCallTimeline(
            apiRequest,
            `api/chats/${chatId}/timeline/?limit=100`
          ),
        ]);
  
        if (cancelled) return;
  
        // ==================================
        // 5. PROCESS SERVER MESSAGES
        // ==================================
  
        if (results[0].status === "fulfilled") {
          res = results[0].value;
  
          const serverMessages: Message[] =
            Array.isArray(res?.messages)
              ? res.messages
              : [];
  
          if (serverMessages.length > 0) {
            await saveMessages(
              serverMessages,
              currentUser.id
            );
          }
  
          // Existing debugging preserved.
          const replyMessage = serverMessages.find(
            (m: any) => m.id === 49
          );
  
          if (replyMessage) {
            console.log(
              "🧪 [DIRECT TEST] Server message 49:",
              {
                id: replyMessage.id,
                client_id: replyMessage.client_id,
                reply_to: replyMessage.reply_to,
              }
            );
          }
        } else {
          console.warn(
            "[CHAT INIT] Server messages unavailable:",
            results[0].reason
          );
        }
  
        // ==================================
        // 6. PROCESS CALL HISTORY
        // ==================================
  
        if (results[1].status === "fulfilled") {
          initialCallEvents = results[1].value ?? [];
  
          console.log(
            "🟢 [INIT] Call history loaded:",
            initialCallEvents.length
          );
        } else {
          console.warn(
            "[CHAT INIT] Call history unavailable:",
            results[1].reason
          );
        }
  
        if (cancelled) return;
  
        // ==================================
        // 7. READ RECONCILED DATABASE WINDOW
        // ==================================
  
        let freshCachedMessages: Message[] = [];
  
        if (scroll?.messageId != null) {
          freshCachedMessages = await getMessagesWindow(
            chatId,
            currentUser.id,
            Number(scroll.messageId),
            40,
            40
          );
        } else {
          freshCachedMessages = await getLatestMessages(
            chatId,
            currentUser.id,
            50
          );
        }
  
        if (cancelled) return;
  
        // If the database has no saved messages,
        // use the server response as fallback.
        if (freshCachedMessages.length === 0) {
          if (results[0].status === "fulfilled") {
            const serverMessages: Message[] =
              Array.isArray(res?.messages)
                ? res.messages
                : [];
  
            freshCachedMessages = serverMessages;
          } else {
            freshCachedMessages = cachedMessages;
          }
        }
  
        console.log(
          "🟢 [INIT] Reconciled database window:",
          {
            count: freshCachedMessages.length,
            first: freshCachedMessages[0]?.id,
            last:
              freshCachedMessages[
                freshCachedMessages.length - 1
              ]?.id,
          }
        );
  
        // ==================================
        // 8. LOAD PENDING MESSAGES
        // ==================================
  
        const pendingMessages = await getPendingMessages(
          currentUser.id
        );
  
        const outboxMessages = await getPendingOutbox(
          currentUser.id
        );
  
        if (cancelled) return;
  
        const pendingForChat = [
          ...(Array.isArray(pendingMessages)
            ? pendingMessages
            : []),
  
          ...(Array.isArray(outboxMessages)
            ? outboxMessages
            : []),
        ].filter(
          (message: any) =>
            Number(message.chat) === Number(chatId)
        );
  
        // ==================================
        // 9. MERGE MESSAGE SOURCES
        // ==================================
  
        const combined = mergeMessages(
          freshCachedMessages,
          pendingForChat,
          currentUser.id
        );
  
        console.log(
          "🚨 [DUPLICATE DEBUG] BEFORE MERGE",
          {
            cached: freshCachedMessages.map(
              (m: any) => ({
                id: m.id,
                server_id: m.server_id,
                client_id: m.client_id,
                status: m.status,
              })
            ),
  
            pending: pendingForChat.map(
              (m: any) => ({
                id: m.id,
                server_id: m.server_id,
                client_id: m.client_id,
                status: m.status,
              })
            ),
          }
        );
  
        // ==================================
        // 10. CHECK DUPLICATE CLIENT IDS
        // ==================================
  
        const debugAll = [
          ...freshCachedMessages,
          ...pendingForChat,
        ];
  
        const debugClientIds = new Map<string, any[]>();
  
        for (const message of debugAll) {
          if (!message.client_id) continue;
  
          const list =
            debugClientIds.get(message.client_id) ?? [];
  
          list.push(message);
  
          debugClientIds.set(
            message.client_id,
            list
          );
        }
  
        const duplicateClientIds = [
          ...debugClientIds.entries(),
        ].filter(
          ([, list]) => list.length > 1
        );
  
        if (duplicateClientIds.length) {
          console.error(
            "🚨🚨 DUPLICATES BEFORE MERGE",
            duplicateClientIds.map(
              ([clientId, list]) => ({
                clientId,
                messages: list,
              })
            )
          );
        }
  
        // ==================================
        // 11. PREPARE FINAL MESSAGE WINDOW
        // ==================================
  
        let finalMessages = prepareMessages(
          combined,
          currentUser.id
        );
  
        const finalKeys = new Map<string, any[]>();
  
        for (const message of finalMessages) {
          const key = getMessageKey(message);
  
          if (!key) continue;
  
          const list = finalKeys.get(key) ?? [];
  
          list.push(message);
  
          finalKeys.set(key, list);
        }
  
        const duplicateFinalKeys = [
          ...finalKeys.entries(),
        ].filter(
          ([, list]) => list.length > 1
        );
  
        if (duplicateFinalKeys.length) {
          console.error(
            "🚨🚨 DUPLICATES AFTER PREPARE",
            duplicateFinalKeys.map(
              ([key, list]) => ({
                key,
                messages: list.map((m: any) => ({
                  id: m.id,
                  server_id: m.server_id,
                  client_id: m.client_id,
                  status: m.status,
                })),
              })
            )
          );
        }
  
        // ==================================
        // 12. KEEP THE CORRECT MESSAGE WINDOW
        // ==================================
  
        const serverMessages: Message[] =
          Array.isArray(res?.messages)
            ? res.messages
            : [];
  
        const anchorId =
          scroll?.messageId != null
            ? Number(scroll.messageId)
            : serverMessages[
                serverMessages.length - 1
              ]?.id;
  
        if (anchorId != null) {
          finalMessages = deleteMessagesOutsideWindow(
            finalMessages,
            anchorId,
            40,
            40
          );
        }
  
        if (cancelled) return;
  
        // ==================================
        // 13. COMMIT COMPLETE INITIAL STATE
        // ==================================
  
        setMessages(finalMessages);
  
        setCallEvents(initialCallEvents);
  
        setHasMore(
          res
            ? !!res.hasOlder
            : false
        );
  
        setHasNewer(
          res
            ? !!res.hasNewer
            : false
        );
  
        console.log(
          "✅ [CHAT INIT] Initial timeline prepared:",
          {
            messages: finalMessages.length,
            calls: initialCallEvents.length,
            hasMore: res ? !!res.hasOlder : false,
            hasNewer: res ? !!res.hasNewer : false,
          }
        );
  
      } catch (error) {
        console.error(
          "[useChatMessages] Failed to initialize chat:",
          error
        );
  
      } finally {
        if (!cancelled) {
          setInitializing(false);
        }
      }
    };
  
    init();
  
    return () => {
      cancelled = true;
    };
  
  }, [
    chatId,
    currentUser?.id,
  ]);

  // =========================
  // POLL PRIVATE CALL EVENTS
  // =========================
  
  useEffect(() => {
    if (
      !chatId ||
      !currentUser?.id ||
      initializing
    ) {
      return;
    }
  
    refreshPrivateCalls();
  
    const interval = setInterval(() => {
      if (!canCommunicate) {
        return;
      }
  
      refreshPrivateCalls();
    }, 15000);
  
    return () => {
      clearInterval(interval);
    };
  }, [
    chatId,
    currentUser?.id,
    canCommunicate,
    initializing,
  ]);
  
  // ============================================
  // INSTANT CALL TIMELINE REFRESH
  // ============================================
  
  useEffect(() => {
    if (
      !chatId ||
      !currentUser?.id ||
      initializing
    ) {
      return;
    }
  
    console.log(
      "[useChatMessages] Listening for call timeline events:",
      chatId
    );
  
    const unsubscribe =
      subscribeCallTimelineRefresh((payload) => {
        console.log(
          "🔄 [CHAT] Call timeline refresh event:",
          {
            chatId,
            callId: payload.callId,
            reason: payload.reason,
          }
        );
  
        if (!canCommunicate) {
          return;
        }
  
        void refreshPrivateCalls();
      });
  
    return unsubscribe;
  
  }, [
    chatId,
    currentUser?.id,
    initializing,
    canCommunicate,
    refreshPrivateCalls,
  ]);
  
  const timelineItems =
    mergeConversationTimeline(
      messages,
      callEvents
    );
  
  const removeCallFromTimeline = (
    callId: number
  ) => {
    setCallEvents((previous) =>
      previous.filter(
        (call) => Number(call.id) !== Number(callId)
      )
    );
  };
  
  // =========================
  // REFRESH NEWER
  // =========================
  const refreshNewerMessages =
    async (
      lastMessageId: number
    ) => {
      if (
        !chatId ||
        !currentUser?.id ||
        !lastMessageId
      ) {
        return false;
      }

      try {
        const res =
          await apiRequest(
            `api/chats/${chatId}/messages/after/?anchor=${lastMessageId}&limit=25`
          );

        const newer:
          Message[] =
          Array.isArray(
            res?.messages
          )
            ? res.messages
            : [];

        setHasNewer(
          !!res?.hasNewer
        );

        if (
          newer.length === 0
        ) {
          return false;
        }

        await saveMessages(
          newer,
          currentUser.id
        );

        setMessages(prev =>
          prepareMessages(
            mergeMessages(
              prev,
              newer,
              currentUser.id
            ),
            currentUser.id
          )
        );

        return true;
      } catch (error) {
        console.error(
          "[useChatMessages] Failed to refresh newer messages:",
          error
        );

        return false;
      }
    };

  // =========================
  // TRACK LATEST SERVER MESSAGE
  // =========================
  useEffect(() => {
    if (
      !messages.length
    ) {
      latestMessageIdRef.current =
        null;

      return;
    }

    const serverMessages =
      messages.filter(
        m => m.id != null
      );

    if (
      !serverMessages.length
    ) {
      return;
    }

    const latest =
      serverMessages.reduce(
        (
          latest,
          message
        ) =>
          Number(
            message.id
          ) >
          Number(
            latest.id
          )
            ? message
            : latest
      );

    latestMessageIdRef.current =
      Number(latest.id);
  }, [messages]);

  // =========================
  // POLL FOR NEWER MESSAGES
  // =========================
  useEffect(() => {
    if (
      !chatId ||
      !currentUser?.id
    ) {
      return;
    }

    const interval =
      setInterval(() => {
        if (
          !canCommunicate
        ) {
          return;
        }

        const lastMessageId =
          latestMessageIdRef.current;

        if (
          lastMessageId ==
          null
        ) {
          return;
        }

        refreshNewerMessages(
          lastMessageId
        );
      }, 15000);

    return () => {
      clearInterval(
        interval
      );
    };
  }, [
    chatId,
    currentUser?.id,
    canCommunicate,
  ]);

  // =========================
  // LOAD NEWER
  // =========================
  const loadNewer =
    async () => {
      if (
        !chatId ||
        !messages.length ||
        loadingNewer ||
        !hasNewer
      ) {
        return;
      }

      setLoadingNewer(
        true
      );

      try {
        const last =
          messages[
            messages.length - 1
          ];

        const lastId =
          last?.id;

        if (
          lastId == null
        ) {
          setLoadingNewer(
            false
          );

          return;
        }

        const res =
          await apiRequest(
            `api/chats/${chatId}/messages/after/?anchor=${lastId}&limit=25`
          );

        const newer:
          Message[] =
          (
            Array.isArray(
              res?.messages
            )
              ? res.messages
              : []
          ).filter(
            isRenderableMessage
          );

        await saveMessages(
          newer,
          currentUser.id
        );

        setMessages(prev =>
          deleteMessagesOutsideWindow(
            prepareMessages(
              mergeMessages(
                prev,
                newer,
                currentUser.id
              ),
              currentUser.id
            ),
            lastId,
            40,
            40
          )
        );

        setHasNewer(
          !!res.hasNewer
        );
      } finally {
        setLoadingNewer(
          false
        );
      }
    };

  // =========================
  // LOAD MESSAGE WINDOW
  // =========================
  const loadMessageWindow =
    async (
      messageId: number
    ) => {
      const response =
        await apiRequest(
          `api/chats/${chatId}/messages/window/?anchor=${messageId}&before=25&after=25`
        );

      const loadedMessages:
        Message[] =
        Array.isArray(
          response?.messages
        )
          ? response.messages
          : [];

      setMessages(prev =>
        prepareMessages(
          mergeMessages(
            prev,
            loadedMessages,
            currentUser.id
          ),
          currentUser.id
        )
      );

      return loadedMessages;
    };

  // =========================
  // SEND MESSAGE
  // =========================
  const sendMessage =
    async (
      data?: SendMessageInput
    ) => {
      console.log("");
      console.log(
        "========================================"
      );
      console.log(
        "🚀 [SEND 2] useChatMessages.sendMessage"
      );

      const rawMessageText =
        data?.encrypted_text ??
        input;

      const mentionUserIds =
        data?.mention_user_ids ??
        [];

      const mentionAll =
        data?.mention_all ??
        false;

      console.log(
        "🧪 [SEND 2] raw message text:",
        rawMessageText,
        "type:",
        typeof rawMessageText
      );

      if (
        rawMessageText != null &&
        typeof rawMessageText !==
          "string"
      ) {
        console.error(
          "🚨 [SEND 2] INVALID TEXT ARGUMENT",
          {
            value:
              rawMessageText,

            type:
              typeof rawMessageText,

            keys:
              typeof rawMessageText ===
              "object"
                ? Object.keys(
                    rawMessageText
                  )
                : undefined,
          }
        );
      }

      const messageText =
        typeof rawMessageText ===
        "string"
          ? rawMessageText
          : "";

      const clientCreatedAt =
        new Date().toISOString();

      const replySnapshot =
        createReplySnapshot(
          replyingTo
        );

      if (
        !messageText.trim() ||
        !chatUser?.id
      ) {
        console.error(
          "❌ [SEND 2] Message blocked before sendChatMessage",
          {
            messageText,
            rawMessageText,
            rawType:
              typeof rawMessageText,
            chatUserId:
              chatUser?.id,
          }
        );

        return;
      }

      console.log(
        "✅ [SEND 2] Validation passed"
      );

      const message:
        Message = {
        client_id:
          createClientId(),

        client_sequence:
          Date.now(),

        chat: chatId!,

        sender:
          currentUser.id,

        encrypted_text:
          messageText,

        caption: "",

        mention_user_ids:
          mentionUserIds,

        mention_all:
          mentionAll,

        media_type:
          "text",

        media_url: [],

        thumbnail: [],

        duration: [],

        waveform: [],

        status:
          canCommunicate
            ? "sending"
            : "pending",

        media_status:
          "none",

        reply_to:
          replySnapshot,

        reply_to_id:
          replySnapshot?.id ??
          null,

        reply_to_client_id:
          replySnapshot?.client_id ??
          undefined,

        upload_progress: 0,

        client_created_at:
          clientCreatedAt,

        created_at:
          clientCreatedAt,

        reactions: [],

        hidden_for: [],

        is_deleted: false,

        files: [],
      };

      console.log(
        "📦 [SEND 2] Message object created:",
        message
      );

      try {
        console.log(
          "➡️ [SEND 2] Calling sendChatMessage..."
        );

        const result =
          await sendChatMessage({
            message,

            currentUser,

            socketRef,

            setMessages,

            canCommunicate,

            networkStatus,

            connectionType,
          });

        console.log(
          "⬅️ [SEND 2] sendChatMessage returned:",
          result
        );
      } catch (err) {
        console.error(
          "❌ [SEND 2] sendChatMessage THREW ERROR:",
          err
        );

        throw err;
      }

      console.log(
        "📊 [SEND 2] Updating conversation status"
      );

      updateConversationStatus?.(
        "sent"
      );

      setInput("");

      setReplyingTo(
        null
      );

      await clearDraft();

      console.log(
        "✅ [SEND 2] sendMessage COMPLETE"
      );
    };

  // =========================
  // DELETED MESSAGES
  // =========================
  useEffect(() => {
    const socket =
      socketRef.current;

    if (!socket) {
      return;
    }

    const handleMessagesDeleted =
      async ({
        chatId:
          eventChatId,

        messageIds,

        deletedByAdmin,
      }: any) => {
        if (
          Number(
            eventChatId
          ) !==
          Number(chatId)
        ) {
          return;
        }

        if (
          !Array.isArray(
            messageIds
          ) ||
          !messageIds.length
        ) {
          return;
        }

        const deletedSet =
          new Set(
            messageIds.map(
              Number
            )
          );

        setMessages(prev =>
          prev.map(
            message => {
              const messageId =
                Number(
                  message.server_id ??
                    message.id
                );

              if (
                !deletedSet.has(
                  messageId
                )
              ) {
                return message;
              }

              return {
                ...message,

                is_deleted:
                  true,

                deleted_by_admin:
                  Boolean(
                    deletedByAdmin
                  ),

                text:
                  deletedByAdmin
                    ? "Deleted by administrator"
                    : "Deleted message",

                encrypted_text:
                  "",

                caption: "",

                media_assets: [],

                media_url: [],

                thumbnail: [],

                duration: [],

                waveform: [],

                media_type:
                  "text",

                media_source:
                  undefined,

                preview:
                  null,

                files: [],
              };
            }
          )
        );

        for (
          const id of messageIds
        ) {
          const message =
            messages.find(
              m =>
                Number(
                  m.server_id ??
                    m.id
                ) ===
                Number(id)
            );

          if (!message) {
            continue;
          }

          const clientId =
            message.client_id ??
            `server-${id}`;

          await updateMessage(
            String(
              clientId
            ),
            currentUser.id,
            {
              is_deleted:
                true,

              deleted_by_admin:
                Boolean(
                  deletedByAdmin
                ),

              text:
                deletedByAdmin
                  ? "Deleted by administrator"
                  : "Deleted message",

              encrypted_text:
                "",

              caption: "",

              media_assets: [],

              media_url: [],

              thumbnail: [],

              duration: [],

              waveform: [],

              media_type:
                "text",

              media_source:
                null,

              preview:
                null,

              files: [],
            }
          );
        }
      };

    socket.on(
      "messages_deleted",
      handleMessagesDeleted
    );

    return () => {
      socket.off(
        "messages_deleted",
        handleMessagesDeleted
      );
    };
  }, [
    socketReady,
    chatId,
    socketRef,
  ]);

  // =========================
  // LOAD MORE
  // =========================
  const loadMore =
    async () => {
      if (
        !chatId ||
        !messages.length ||
        loadingMore ||
        !hasMore
      ) {
        return;
      }

      setLoadingMore(
        true
      );

      try {
        const first =
          messages[0];

        const firstId =
          first?.id;

        if (
          firstId == null
        ) {
          setLoadingMore(
            false
          );

          return;
        }

        const res =
          await apiRequest(
            `api/chats/${chatId}/messages/before/?anchor=${firstId}&limit=25`
          );

        const older:
          Message[] =
          (
            Array.isArray(
              res?.messages
            )
              ? res.messages
              : []
          ).filter(
            isRenderableMessage
          );

        await saveMessages(
          older,
          currentUser.id
        );

        setMessages(prev =>
          deleteMessagesOutsideWindow(
            prepareMessages(
              mergeMessages(
                older,
                prev,
                currentUser.id
              ),
              currentUser.id
            ),
            firstId,
            40,
            40
          )
        );

        setHasMore(
          !!res.hasOlder
        );
      } finally {
        setLoadingMore(
          false
        );
      }
    };

  // =========================
  // RESEND
  // =========================
  const resendPendingMessage =
    async (
      msg: any
    ) => {
      await sendChatMessage({
        message: {
          ...msg,

          client_id:
            msg.client_id,
        },

        currentUser,

        socketRef,

        setMessages,

        canCommunicate,

        networkStatus,

        connectionType,
      });
    };

  const retryFailedMessage =
    async (
      msg: any
    ) => {
      await sendChatMessage({
        message: {
          ...msg,

          client_id:
            msg.client_id,
        },

        currentUser,

        socketRef,

        setMessages,

        canCommunicate,

        networkStatus,

        connectionType,
      });
    };

  // =========================
  // MARK SEEN
  // =========================
  useEffect(() => {
    if (
      !chatId ||
      !socketReady ||
      !socketRef.current
    ) {
      return;
    }

    socketRef.current.emit(
      "mark_seen",
      {
        chatId,
      }
    );
  }, [
    chatId,
    socketReady,
  ]);

  // =========================
  // REACTION SOCKET
  // =========================
  useEffect(() => {
    if (
      !socketReady ||
      !socketRef.current
    ) {
      return;
    }

    const socket =
      socketRef.current;

    const handleReaction =
      (data: any) => {
        const {
          messageId,
          emoji,
          userId,
          removed,
        } = data;

        const reactionUserId =
          Number(userId);

        setMessages(prev =>
          prev.map(msg => {
            const isTarget =
              String(msg.id) ===
                String(
                  messageId
                ) ||
              String(
                msg.server_id
              ) ===
                String(
                  messageId
                ) ||
              String(
                msg.client_id
              ) ===
                String(
                  messageId
                );

            if (!isTarget) {
              return msg;
            }

            let reactions:
              Reaction[] =
              Array.isArray(
                msg.reactions
              )
                ? msg.reactions.map(
                    r => ({
                      emoji:
                        r.emoji,

                      userIds:
                        Array.isArray(
                          r.userIds
                        )
                          ? [
                              ...r.userIds,
                            ]
                          : [],
                    })
                  )
                : [];

            if (removed) {
              reactions =
                reactions
                  .map(r => ({
                    ...r,

                    userIds:
                      r.userIds.filter(
                        id =>
                          Number(
                            id
                          ) !==
                          reactionUserId
                      ),
                  }))
                  .filter(
                    r =>
                      r.userIds
                        .length >
                      0
                  );

              return {
                ...msg,
                reactions,
              };
            }

            reactions =
              reactions
                .map(r => ({
                  ...r,

                  userIds:
                    r.userIds.filter(
                      id =>
                        Number(
                          id
                        ) !==
                        reactionUserId
                    ),
                }))
                .filter(
                  r =>
                    r.userIds
                      .length > 0
                );

            const emojiIndex =
              reactions.findIndex(
                r =>
                  r.emoji ===
                  emoji
              );

            if (
              emojiIndex >= 0
            ) {
              const alreadyExists =
                reactions[
                  emojiIndex
                ].userIds.some(
                  id =>
                    Number(
                      id
                    ) ===
                    reactionUserId
                );

              if (
                !alreadyExists
              ) {
                reactions[
                  emojiIndex
                ] = {
                  ...reactions[
                    emojiIndex
                  ],

                  userIds: [
                    ...reactions[
                      emojiIndex
                    ]
                      .userIds,

                    reactionUserId,
                  ],
                };
              }
            } else {
              reactions.push({
                emoji,

                userIds: [
                  reactionUserId,
                ],
              });
            }

            return {
              ...msg,
              reactions,
            };
          })
        );
      };

    socket.on(
      "reaction",
      handleReaction
    );

    return () => {
      socket.off(
        "reaction",
        handleReaction
      );
    };
  }, [
    socketReady,
  ]);

  // =========================
  // REACT TO MESSAGE
  // =========================
  const reactToMessage =
    async (
      messageId:
        | number
        | string,
      emoji: string
    ) => {
      const userId =
        Number(
          currentUser.id
        );

      const message =
        messages.find(
          msg =>
            String(msg.id) ===
              String(
                messageId
              ) ||
            String(
              msg.server_id
            ) ===
              String(
                messageId
              ) ||
            String(
              msg.client_id
            ) ===
              String(
                messageId
              )
        );

      if (!message) {
        console.warn(
          "[Reaction] Cannot react: message not found",
          messageId
        );

        return;
      }

      const numericMessageId =
        Number(
          message.server_id ??
            message.id
        );

      if (
        !Number.isInteger(
          numericMessageId
        ) ||
        numericMessageId <= 0
      ) {
        console.warn(
          "[Reaction] Cannot react: message has no server ID",
          {
            messageId,

            id: message.id,

            server_id:
              message.server_id,

            client_id:
              message.client_id,
          }
        );

        return;
      }

      let updatedReactions:
        | Reaction[]
        | null = null;

      setMessages(prev =>
        prev.map(msg => {
          const isTarget =
            String(msg.id) ===
              String(
                messageId
              ) ||
            String(
              msg.server_id
            ) ===
              String(
                messageId
              ) ||
            String(
              msg.client_id
            ) ===
              String(
                messageId
              );

          if (!isTarget) {
            return msg;
          }

          let reactions:
            Reaction[] =
            Array.isArray(
              msg.reactions
            )
              ? msg.reactions.map(
                  r => ({
                    emoji:
                      r.emoji,

                    userIds:
                      Array.isArray(
                        r.userIds
                      )
                        ? [
                            ...r.userIds,
                          ]
                        : [],
                  })
                )
              : [];

          const existingUserReactionIndex =
            reactions.findIndex(
              r =>
                r.userIds.some(
                  id =>
                    Number(
                      id
                    ) ===
                    userId
                )
            );

          const existingUserEmoji =
            existingUserReactionIndex >=
            0
              ? reactions[
                  existingUserReactionIndex
                ].emoji
              : null;

          if (
            existingUserEmoji ===
            emoji
          ) {
            reactions =
              reactions
                .map(r => ({
                  ...r,

                  userIds:
                    r.userIds.filter(
                      id =>
                        Number(
                          id
                        ) !==
                        userId
                    ),
                }))
                .filter(
                  r =>
                    r.userIds
                      .length > 0
                );
          } else {
            reactions =
              reactions
                .map(r => ({
                  ...r,

                  userIds:
                    r.userIds.filter(
                      id =>
                        Number(
                          id
                        ) !==
                        userId
                    ),
                }))
                .filter(
                  r =>
                    r.userIds
                      .length > 0
                );

            const emojiIndex =
              reactions.findIndex(
                r =>
                  r.emoji ===
                  emoji
              );

            if (
              emojiIndex >= 0
            ) {
              reactions[
                emojiIndex
              ] = {
                ...reactions[
                  emojiIndex
                ],

                userIds: [
                  ...reactions[
                    emojiIndex
                  ]
                    .userIds,

                  userId,
                ],
              };
            } else {
              reactions.push({
                emoji,

                userIds: [
                  userId,
                ],
              });
            }
          }

          updatedReactions =
            reactions;

          return {
            ...msg,
            reactions,
          };
        })
      );

      if (
        !updatedReactions
      ) {
        return;
      }

      try {
        await updateMessage(
          String(
            message.client_id ??
              message.id
          ),
          userId,
          {
            reactions:
              updatedReactions,
          }
        );

        socketRef.current?.emit(
          "reaction",
          {
            messageId:
              numericMessageId,

            emoji,

            chatId,
          }
        );
      } catch (error) {
        console.error(
          "[Reaction] Failed to persist reaction:",
          error
        );
      }
    };

  return {
    messages,
    setMessages,
    callEvents,
    timelineItems,
    refreshPrivateCalls,
    removeCallFromTimeline,
    sendMessage,
    resendPendingMessage,
    retryFailedMessage,
    loadMore,
    loadNewer,
    hasMore,
    hasNewer,
    initializing,
    loadMessageWindow,
    reactToMessage,
  };
}