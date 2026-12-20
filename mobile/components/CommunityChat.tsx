import {
  useState,
  useEffect,
  useContext,
  useRef,
} from "react";

import {
  View,
  Alert,
  AppState,
} from "react-native";
import { UserContext } from './UserContext';
import CallDevelopmentModal from "@/components/calls/CallDevelopmentModal";
import {
  normalizeNativeMediaFile,
  type NativeMediaFile,
} from "@/utils/chat/nativeMediaFile";
import { tigerHead } from "@/assets";
import { apiRequest } from '@/utils/api';
import { useChatStatus } from "@/utils/chatPage/useChatStatus";
import { useMessageSelection } from '@/hooks/useMessageSelection';
import CameraCaptureModal from "@/components/CameraCaptureModal";
import ForwardDrawer from '@/components/chat/ForwardDrawer';
import CommunityChatBackground from "@/components/Com-Pri-Chat/CommunityChatBackground";
import { useDelivered } from "@/utils/chatPage/useDelivered";
import {
  useGlobalSocketContext,
} from "@/components/GlobalSocketProvider";
import { useCommunitySocket } from '@/lib/useCommunitySocket';
import CommunityChatBody from '@/components/communityChat/CommunityChatBody';
import CommunityOptionsModal from '@/components/communityChat/CommunityOptionsModal';
import ReportCommunity from '@/components/communityChat/ReportCommunity';
import type {
  CommunityMessageBubblesHandle
} from '@/components/communityChat/CommunityMessageBubble';
import CommunityPinnedBar from '@/components/communityChat/CommunityPinnedBar';
import { usePreview } from "@/utils/chatPage/usePreview";
import CommunityChatInput from '@/components/communityChat/CommunityChatInput';
import CommunityChatHeader from '@/components/communityChat/CommunityChatHeader';
import { useCommunityDrafts } from '@/hooks/communityChat/useCommunityDrafts';
import { useCommunityMessages } from '@/hooks/communityChat/useCommunityMessages';
import DeleteModal from '@/components/chat/DeleteModal';
import { useVoiceRecorder } from '@/lib/useVoiceRecorder';
import VoiceRecorderUI from '@/components/VoiceRecorder';
import PreviewViewer from '@/components/chat/ChatPreview';
import { useTypingIndicator } from '@/hooks/useTypingIndicator';
import { useForwardMessages } from '@/hooks/useForwardMessages';
import { useMediaUpload } from '@/hooks/useMediaUpload';
import { useDeleteMessages } from '@/utils/chatPage/useDeleteMessages';
import { useSendCommunityMessage } from '@/utils/communityChatPage/useSendCommunityMessage';
import { useVoiceGestures } from '@/utils/chatPage/useVoiceGestures';
import { getMessageKey } from '@/utils/chat/messageMerger';
import ChatSelectionBar from '@/components/chat/ChatSelectionBar';
import type { MessageStatus, UserSummary } from "@/utils/chat/messageContract";
import { useNetwork } from '@/components/networkConnection/NetworkContext';
import useCall from "@/hooks/calls/useCall";
import { saveCommunityMeta } from "@/lib/communityMessageDB";
import { useNavigation } from "@/utils/useNavigation";
import { Message, ReplyMessage } from "@/utils/chat/messageContract";

type voiceState =
  | "idle"
  | "recording"
  | "locked"
  | "cancelling"
  | "preview";

type Props = {
  communityId: number;
};

export default function CommunityChat({ communityId }: Props) {
 
  const { user: currentUser } = useContext(UserContext)!;
  const currentUserId = Number(currentUser?.id);

  const { canCommunicate } = useNetwork();
  const { replace, push } = useNavigation();

  const [showReportModal, setShowReportModal] = useState(false);
  const [showCamera, setShowCamera] =
  useState(false);

  const [selectedFiles, setSelectedFiles] = useState<any[]>([]);

  const {
    socketRef,
  } = useGlobalSocketContext();
  
  const [callModalVisible, setCallModalVisible] =
    useState(false);
  
  const [selectedCallType, setSelectedCallType] =
    useState<"voice" | "video">("voice");

  const messageBodyRef =
    useRef<CommunityMessageBubblesHandle | null>(null);

  const [showDrawer, setShowDrawer] = useState(false);

  const [drawerMode, setDrawerMode] = useState<
    "plus" | "emoji" | "gif" | "stickers" | null
  >(null);

  const [isTyping, setIsTyping] = useState(false);

  const [showDeleteModal, setShowDeleteModal] =
    useState(false);

  const [showChatOptions, setShowChatOptions] =
    useState(false);

  const [showMuteModal, setShowMuteModal] =
    useState(false);

  const [isMuted, setIsMuted] =
    useState(false);

  const [mutedUntil, setMutedUntil] =
    useState<string | null>(null);

  const [page, setPage] = useState(1);

  const [replyingTo, setReplyingTo] =
    useState<ReplyMessage | null>(null);

  const [loading, setLoading] =
    useState(false);

  const [jumpLoading, setJumpLoading] =
    useState(false);

  const jumpingToMessageRef =
    useRef(false);

  const [communityData, setCommunityData] =
    useState<any>(null);

  const [onlineCount, setOnlineCount] =
    useState(0);

  const [chatLocked, setChatLocked] =
    useState(false);

  const [typingUsers, setTypingUsers] =
    useState<any[]>([]);

  const [pinnedMessages, setPinnedMessages] =
    useState<Message[]>([]);
  
  const [emojiReactionMessageId, setEmojiReactionMessageId] =
    useState<string | null>(null);
  
  const {
    startCall,
    isLoading: isCallLoading,
  } = useCall();
  
  const [startingCall, setStartingCall] =
    useState(false);
  
  const [communityChatId, setCommunityChatId] =
    useState<number | null>(null);
  
  const [loadingCommunityChat, setLoadingCommunityChat] =
    useState(true);
  
  const [normalizedFiles, setNormalizedFiles] =
    useState<NativeMediaFile[]>([]);
  
  const handleOpenDrawer = (
    mode: "plus" | "emoji" | "gif" | "stickers",
    reactionMessageId?: string | null
  ) => {
    setEmojiReactionMessageId(
      reactionMessageId ?? null
    );
  
    setDrawerMode(mode);
    setShowDrawer(true);
  };

  const chatEndRef = useRef<any>(null);

  const isBackendMessage = (
    message: Message | null | undefined
  ): message is Message & { id: number } => {
    if (!message) return false;

    if (
      typeof message.id !== "number" ||
      message.id <= 0
    ) {
      return false;
    }

    if (
      message.status === "pending" ||
      message.status === "sending" ||
      message.status === "failed"
    ) {
      return false;
    }

    return true;
  };

  /*
   * Load community metadata.
   */
  useEffect(() => {
    let cancelled = false;
  
    const loadCommunity = async () => {
      console.log("🏘️ [COMMUNITY DETAIL] EFFECT STARTED", {
        communityId,
      });
  
      try {
        console.log(
          "🚀 [COMMUNITY DETAIL] REQUESTING",
          `api/communities/${communityId}/`
        );
  
        const community = await apiRequest(
          `api/communities/${communityId}/`
        );
  
        console.log(
          "✅ [COMMUNITY DETAIL] RAW RESPONSE",
          community
        );
  
        if (cancelled) return;
  
        const normalizedCommunity =
          community?.community ??
          community?.data ??
          community;
  
        console.log(
          "📦 [COMMUNITY DETAIL] NORMALIZED DATA",
          normalizedCommunity
        );
  
        setCommunityData(normalizedCommunity);
  
        if (normalizedCommunity?.id) {
          await saveCommunityMeta(
            normalizedCommunity.id,
            normalizedCommunity.name,
            normalizedCommunity.cover_image_url
          );
        }
      } catch (err) {
        console.error(
          "❌ [COMMUNITY DETAIL] REQUEST FAILED",
          err
        );
      }
    };
  
    loadCommunity();
  
    return () => {
      cancelled = true;
    };
  }, [communityId]);
  
  useEffect(() => {
    let cancelled = false;
  
    const initializeCommunityChat = async () => {
      setLoadingCommunityChat(true);
      setCommunityChatId(null);
  
      if (!communityId || !currentUserId) {
        setLoadingCommunityChat(false);
        return;
      }
  
      if (!canCommunicate) {
        setLoadingCommunityChat(false);
  
        console.log(
          "[COMMUNITY CHAT] Offline — waiting for connection"
        );
  
        return;
      }
  
      try {
        console.log(
          "🏗️ [COMMUNITY CHAT] INITIALIZING",
          { communityId, currentUserId }
        );
  
        // STEP 1: Create or retrieve the persistent chat.
        const createResponse = await apiRequest(
          "api/chats/community/get-or-create/",
          {
            method: "POST",
            data: {
              community_id: communityId,
            },
          }
        );
  
        if (cancelled) return;
  
        const createdChat =
          createResponse?.chat;
  
        const resolvedChatId =
          Number(createdChat?.id);
  
        if (
          !Number.isInteger(resolvedChatId) ||
          resolvedChatId <= 0 ||
          createdChat?.type !== "community"
        ) {
          throw new Error(
            "The server returned an invalid community chat."
          );
        }
  
        console.log(
          "✅ [COMMUNITY CHAT] CHAT CREATED/RESOLVED",
          {
            communityId,
            chatId: resolvedChatId,
            chatKey: createdChat?.chat_key,
            chatType: createdChat?.type,
            created: createResponse?.created,
          }
        );
  
        // STEP 2: Retrieve the actual persistent chat.
        const retrieveResponse = await apiRequest(
          `api/chats/${resolvedChatId}/retrieve-community-chat/`
        );
  
        if (cancelled) return;
  
        const retrievedChat =
          retrieveResponse?.chat;
  
        const retrievedChatId =
          Number(retrievedChat?.id);
  
        if (
          !Number.isInteger(retrievedChatId) ||
          retrievedChatId !== resolvedChatId ||
          retrievedChat?.chat_type !== "community"
        ) {
          throw new Error(
            "Unable to retrieve the initialized community chat."
          );
        }
  
        // STEP 3: Save the actual Chat.id.
        setCommunityChatId(retrievedChatId);
  
        console.log(
          "📞 [COMMUNITY CHAT] READY FOR CALLS",
          {
            communityId,
            chatId: retrievedChatId,
            chatType: retrievedChat?.chat_type,
            participants:
              retrievedChat?.participants?.length,
          }
        );
  
      } catch (error: any) {
        if (cancelled) return;
  
        setCommunityChatId(null);
  
        console.error(
          "❌ [COMMUNITY CHAT] INITIALIZATION FAILED",
          error
        );
  
      } finally {
        if (!cancelled) {
          setLoadingCommunityChat(false);
        }
      }
    };
  
    initializeCommunityChat();
  
    return () => {
      cancelled = true;
    };
  }, [
    communityId,
    currentUserId,
    canCommunicate,
  ]);
  
  // ==========================================
  // CALLS TEMPORARILY DISABLED
  // CALL DEVELOPMENT MODAL
  // REMOVE ONLY WHEN VOICE/VIDEO CALLS ARE READY
  // ==========================================
  
  const handleStartCall = (
    type: "audio" | "video"
  ) => {
    setSelectedCallType(
      type === "audio" ? "voice" : "video"
    );
  
    setCallModalVisible(true);
  };
  
  {/*
  const handleStartCall = async (
    callType: "audio" | "video"
  ) => {
    if (
      !communityId ||
      startingCall ||
      isCallLoading
    ) {
      return;
    }
  
    if (!canCommunicate) {
      Alert.alert(
        "You're offline",
        "Connect to the internet before starting a community call."
      );
      return;
    }
  
    if (loadingCommunityChat) {
      Alert.alert(
        "Please wait",
        "The community chat is still being initialized."
      );
      return;
    }
  
    if (!communityChatId) {
      Alert.alert(
        "Call unavailable",
        "The community chat could not be initialized. Please try again."
      );
      return;
    }
  
    setStartingCall(true);
  
    try {
      console.log(
        "📞 [COMMUNITY CALL] STARTING",
        {
          communityId,
          chatId: communityChatId,
          callType,
          callScope: "group",
        }
      );
  
      await startCall(
        communityChatId,
        callType,
        "group",
        {
          name: communityData?.name || "Community",
          image: communityData?.cover_image_url || null,
        }
      );
  
    } catch (error: any) {
      console.error(
        "❌ [COMMUNITY CALL] START FAILED",
        error
      );
  
      // Handle DRF validation arrays, API error objects,
      // and ordinary JavaScript Error instances.
      const responseData =
        error?.response?.data ??
        error?.data ??
        error;
  
      let errorMessage =
        responseData?.message ||
        responseData?.detail ||
        error?.message;
  
      if (!errorMessage && Array.isArray(responseData)) {
        errorMessage = responseData
          .map((item: any) =>
            typeof item === "string"
              ? item
              : JSON.stringify(item)
          )
          .join("\n");
      }
  
      if (!errorMessage && responseData?.[0]) {
        errorMessage = responseData[0];
      }
  
      if (!errorMessage && responseData?.["0"]) {
        errorMessage = responseData["0"];
      }
  
      if (typeof errorMessage !== "string") {
        errorMessage =
          "Unable to start this community call. Please try again.";
      }
  
      Alert.alert(
        "Unable to start call",
        errorMessage
      );
  
    } finally {
      setStartingCall(false);
    }
  };*/}

  /*
   * Load pinned messages.
   */
  useEffect(() => {
    let cancelled = false;
  
    const loadPinnedMessages = async () => {
      if (!communityId) {
        return;
      }
  
      try {
        console.log("📌 [PINNED] Loading messages", {
          communityId,
        });
  
        const data = await apiRequest(
          `api/chats/communities/${communityId}/pinned-messages/`
        );
  
        if (cancelled) return;
  
        console.log("📌 [PINNED] RAW API RESPONSE", data);
  
        // Support the possible response structures.
        const results = Array.isArray(data)
          ? data
          : Array.isArray(data?.results)
          ? data.results
          : Array.isArray(data?.pinned_messages)
          ? data.pinned_messages
          : Array.isArray(data?.data?.results)
          ? data.data.results
          : Array.isArray(data?.data)
          ? data.data
          : [];
  
        console.log("📌 [PINNED] NORMALIZED RESULTS", {
          communityId,
          count: results.length,
          ids: results.map((item: any) => item.id),
        });
  
        setPinnedMessages(results);
  
      } catch (err) {
        if (!cancelled) {
          console.error(
            "❌ [PINNED] Failed to load pinned messages:",
            err
          );
        }
      }
    };
  
    setPinnedMessages([]);
    loadPinnedMessages();
  
    return () => {
      cancelled = true;
    };
  }, [communityId]);

  const isOwner =
    Number(currentUser?.id) ===
      Number(communityData?.owner?.id) ||
    communityData?.my_role === "owner";

  const isAdmin =
    communityData?.my_role === "admin";

  const isModerator =
    communityData?.my_role === "moderator";

  const canPinCommunityMessage =
    isOwner ||
    isAdmin ||
    isModerator;

  const canManage =
    isOwner ||
    isAdmin ||
    isModerator;

  const {
    previewIndex,
    setPreviewIndex,
    previewState,
    setPreviewState,
    isPreviewOpen,
  } = usePreview();

  const {
    lastMessageStatus,
    updateConversationStatus,
    setLastMessageStatus,
  } = useChatStatus({
    chatId: communityId,
    currentUser: currentUser.id,
  });

  const {
    input,
    setInput,
    drafts,
    clearDraft,
    saveCommunityDraftLocal,
  } = useCommunityDrafts(communityId);

  const {
    socketReady,
    pinMessage,
    setHandlers,
  } = useCommunitySocket(
    communityId,
    currentUser,
    socketRef
  );

  const {
    messages,
    setMessages,
    callEvents,
    timelineItems,
    removeCallFromTimeline,
    refreshCommunityCalls,
    sendMessage,
    reactToMessage,
    deleteMessage,
    loadMore,
    loadNewer,
    resendPendingMessage,
    retryFailedMessage,
    hasMore,
    hasNewer,
    initializing,
    loadMessageWindow,
  } = useCommunityMessages({
    communityId,
    currentUser,
    socketRef,
    socketReady,
    input,
    setInput,
    replyingTo,
    setReplyingTo,
    clearDraft,
    updateConversationStatus,
  });

  const {
    handleSeen,
    handleDelivered,
  } = useDelivered({
    chatId: communityId,
    currentUser: currentUser.id,
    setMessages,
    chatType: "community",
  });

  /*
   * Seen / delivered socket events.
   */
  useEffect(() => {
    if (!socketReady || !socketRef.current) {
      return;
    }

    const socket = socketRef.current;

    socket.on(
      "community_seen",
      handleSeen
    );

    socket.on(
      "community_delivered",
      handleDelivered
    );

    return () => {
      socket.off(
        "community_seen",
        handleSeen
      );

      socket.off(
        "community_delivered",
        handleDelivered
      );
    };
  }, [
    socketReady,
    handleSeen,
    handleDelivered,
  ]);

  useEffect(() => {
    const socket = socketRef.current;

    if (
      !socket ||
      !socket.connected ||
      !communityId
    ) {
      return;
    }

    const updateChatView = (
      nextState?: string
    ) => {
      const visible =
        nextState !== undefined
          ? nextState === "active"
          : true;

      socket.emit(
        "community_view",
        {
          chatId: communityId,
          visible,
        }
      );

      console.log(
        "👁 COMMMUNITY VIEW STATE:",
        {
          communityId,
          visible,
        }
      );
    };

    updateChatView(
      AppState.currentState
    );

    const appStateSubscription =
      AppState.addEventListener(
        "change",
        updateChatView
      );

    socket.on(
      "connect",
      () => {
        updateChatView(
          AppState.currentState
        );
      }
    );

    return () => {
      appStateSubscription?.remove();

      socket.off(
        "connect",
        updateChatView
      );

      if (socket.connected) {
        socket.emit(
          "community_view",
          {
            chatId: null,
            visible: false,
          }
        );
      }
    };
  }, [
    socketRef,
    communityId,
  ]);

  /*
   * Give the community socket its state handlers.
   */
  useEffect(() => {
    setHandlers({
      setMessages,
      setTypingUsers,
      setOnlineCount,
    });
  }, [
    setHandlers,
    setMessages,
    setTypingUsers,
    setOnlineCount,
  ]);

  const {
    handleTyping,
    stopTyping,
  } = useTypingIndicator({
    chatId: communityId,
    socketRef,
    setInput,
    saveDraft:
      saveCommunityDraftLocal,
    startEvent:
      "community_typing_start",
    stopEvent:
      "community_typing_stop",
    payloadKey:
      "communityId",
  });

  const {
    isRecording,
    duration,
    startRecording,
    stopRecording,
    resendMessage: resendVoiceMessage,
    cancelRecording,
    waveform,
    previewBlob,
    sendRecording,
    isPaused,
    togglePause,
  } = useVoiceRecorder(
    socketRef,
    communityId,
    currentUser,
    setMessages,
    replyingTo,
    setReplyingTo,
    "community"
  );

  const jumpToMessage = async (
    messageId: number
  ) => {
    setJumpLoading(true);

    try {
      await messageBodyRef.current?.jumpToMessage(
        messageId
      );
    } finally {
      setJumpLoading(false);
    }
  };

  const handleReportCommunity = async (
    reason: string,
    details: string
  ) => {
    if (!communityId) return;

    if (!canCommunicate) {
      return;
    }

    try {
      await apiRequest(
        `api/chats/communities/${communityId}/report/`,
        {
          method: "POST",
          data: {
            reason,
            details,
          },
        }
      );

      Alert.alert(
        "Community reported to Tribe"
      );
    } catch (error) {
      console.error(
        "[COMMUNITY REPORT]",
        error
      );

      Alert.alert(
        "Failed to report community"
      );
    }
  };

  const {
    selectedMessages,
    toggleSelectMessage,
    clearSelection,
  } = useMessageSelection();

  const hasMultiple =
    selectedMessages.size > 1;

  const {
    forwardMode,
    forwardMessages,
    forwardCaption,
    setForwardCaption,
    handleScroll,
    destinations,
    selectedDestinations,
    setSelectedDestinations,
    openForward,
    closeForward,
    sendForward,
  } = useForwardMessages({
    socketRef,
    currentUser,
    setMessages,
    clearSelection,
  });

  const {
    files,
    caption,
    setCaption,
    resendMedia,
    handleFileSelect,
    handleSendMedia,
    handleSendExternalMedia,
  } = useMediaUpload({
    chatId: communityId,
    currentUser,
    socketRef,
    setMessages,
    replyingTo,
    setReplyingTo,
    chatType: "community",
  });

  const {
    selected,
    selectedCalls,
    selectedMessagesOnly,
    getSelectedMessages,
    canDeleteForEveryone,
    handleDeleteForMe,
    handleDeleteForEveryone,
  } = useDeleteMessages({
    communityId,
    chatType: "community",
    socketRef,
    messages,
    setMessages,
    selectedMessages,
    timelineItems,
    removeCallFromTimeline,
    currentUser,
    clearSelection,
    closeDeleteModal: () =>
      setShowDeleteModal(false),
    replace,
  });
  
  useEffect(() => {
    let cancelled = false;
  
    async function normalizeFiles() {
      try {
        const result = await Promise.all(
          files.map((file) =>
            normalizeNativeMediaFile(file)
          )
        );
  
        if (!cancelled) {
          setNormalizedFiles(result);
        }
      } catch (error) {
        console.error(
          "[CommunityChat] File normalization failed:",
          error
        );
      }
    }
  
    if (files.length > 0) {
      normalizeFiles();
    } else {
      setNormalizedFiles([]);
    }
  
    return () => {
      cancelled = true;
    };
  }, [files]);

  const {
    handleSendMessage,
  } = useSendCommunityMessage({
    communityId,
    input,
    files: normalizedFiles,
    caption,
    replyingTo,
  
    sendMessage,
    handleSendMedia,
    handleSendExternalMedia,
  
    setSelectedFiles,
    setReplyingTo,
  });
  
  const addSelectedFiles = (
    incoming: any | any[]
  ) => {
    const items = Array.isArray(incoming)
      ? incoming
      : [incoming];
  
    setSelectedFiles((prev) => {
      const existingUris = new Set(
        prev.map((file) => file.uri)
      );
  
      const uniqueItems = items.filter(
        (file) =>
          file?.uri &&
          !existingUris.has(file.uri)
      );
  
      return [...prev, ...uniqueItems];
    });
  };
  
  const handleCameraCapture = (file: any) => {
    if (!file?.uri) return;
  
    addSelectedFiles(file);
  
    setShowCamera(false);
  };

  useEffect(() => {
    if (!replyingTo) {
      return;
    }

    /*
     * The message list is controlled by CommunityChatBody.
     * Keep the effect so replying remains a state transition
     * without using browser-only scrolling APIs.
     */
  }, [replyingTo]);

  const getCurrentSelectedCommunityMessage =
    () => {
      const selected =
        getSelectedMessages();

      if (selected.length !== 1) {
        return null;
      }

      const selectedId =
        selected[0]?.id;

      return (
        messages.find(
          (message) =>
            Number(message.id) ===
            Number(selectedId)
        ) ?? null
      );
    };

  const handlePinCommunityMessage =
    async () => {
      const message =
        getCurrentSelectedCommunityMessage();

      if (!message) return;

      if (!canPinCommunityMessage) {
        return;
      }

      if (!isBackendMessage(message)) {
        return;
      }

      if (!canCommunicate) {
        return;
      }

      const result =
        await pinMessage(
          message.id,
          true
        );

      if (!result?.ok) {
        return;
      }

      const data =
        result.data;

      const updatedMessage =
        data?.message;

      setMessages(prev =>
        prev.map(item =>
          Number(item.id) ===
          Number(message.id)
            ? {
                ...item,
                is_pinned: true,
              }
            : item
        )
      );

      if (updatedMessage) {
        setPinnedMessages(prev => {
          const exists =
            prev.some(
              item =>
                Number(item.id) ===
                Number(message.id)
            );

          if (exists) {
            return prev.map(item =>
              Number(item.id) ===
              Number(message.id)
                ? {
                    ...item,
                    ...updatedMessage,
                    is_pinned: true,
                  }
                : item
            );
          }

          return [
            {
              ...updatedMessage,
              is_pinned: true,
            },
            ...prev,
          ];
        });
      }

      clearSelection();
    };

  const handleUnpinCommunityMessage =
    async () => {
      const message =
        getCurrentSelectedCommunityMessage();

      if (!message) return;

      if (!canPinCommunityMessage) {
        return;
      }

      if (!isBackendMessage(message)) {
        return;
      }

      if (!canCommunicate) {
        return;
      }

      const result =
        await pinMessage(
          message.id,
          false
        );

      if (!result?.ok) {
        return;
      }

      setMessages(prev =>
        prev.map(item =>
          Number(item.id) ===
          Number(message.id)
            ? {
                ...item,
                is_pinned: false,
              }
            : item
        )
      );

      setPinnedMessages(prev =>
        prev.filter(
          item =>
            Number(item.id) !==
            Number(message.id)
        )
      );

      clearSelection();
    };

  const handleManageCommunity =
    () => {
      if (!communityId) return;

      setShowChatOptions(false);

      push(
        `/main/community/${communityId}/settings`
      );
    };

  const closeReactionPicker =
    () => {
      clearSelection();
    };

  /*
   * Live community pin updates.
   */
  useEffect(() => {
    if (!socketReady || !socketRef.current) {
      return;
    }

    const socket =
      socketRef.current;

    const handleCommunityPin = ({
      communityId: eventCommunityId,
      messageId,
      pinned,
      message,
    }: {
      communityId: number;
      messageId: number;
      pinned: boolean;
      message?: Message | null;
    }) => {
      if (
        Number(eventCommunityId) !==
        Number(communityId)
      ) {
        return;
      }

      setMessages(
        (prev: Message[]) =>
          prev.map(item =>
            Number(item.id) ===
            Number(messageId)
              ? {
                  ...item,
                  is_pinned: pinned,
                }
              : item
          )
      );

      setPinnedMessages(prev => {
        if (!pinned) {
          return prev.filter(
            item =>
              Number(item.id) !==
              Number(messageId)
          );
        }

        if (!message) {
          return prev;
        }

        const alreadyExists =
          prev.some(
            item =>
              Number(item.id) ===
              Number(messageId)
          );

        if (alreadyExists) {
          return prev.map(item =>
            Number(item.id) ===
            Number(messageId)
              ? {
                  ...item,
                  ...message,
                  is_pinned: true,
                }
              : item
          );
        }

        return [
          {
            ...message,
            is_pinned: true,
          },
          ...prev,
        ];
      });
    };

    socket.on(
      "community_pin",
      handleCommunityPin
    );

    return () => {
      socket.off(
        "community_pin",
        handleCommunityPin
      );
    };
  }, [
    socketReady,
    communityId,
    setMessages,
  ]);

  /*
   * Pin errors.
   */
  useEffect(() => {
    if (!socketReady || !socketRef.current) {
      return;
    }

    const socket =
      socketRef.current;

    const handlePinError = ({
      error,
      code,
    }: {
      error: string;
      code?: string | null;
    }) => {
      console.error(
        "[PINNED] Community pin error:",
        error
      );

      if (
        code ===
        "PIN_LIMIT_REACHED"
      ) {
        Alert.alert(error);
        return;
      }

      Alert.alert(error);
    };

    socket.on(
      "community_pin_error",
      handlePinError
    );

    return () => {
      socket.off(
        "community_pin_error",
        handlePinError
      );
    };
  }, [socketReady]);

  /*
   * Native replacement for window.confirm().
   */
  const handleLeave = async () => {
    if (!communityData) {
      return;
    }

    if (!canCommunicate) {
      return;
    }

    Alert.alert(
      "Leave community",
      `Are you sure you want to leave "${communityData.name}"?`,
      [
        {
          text: "Cancel",
          style: "cancel",
        },
        {
          text: "Leave",
          style: "destructive",
          onPress: async () => {
            try {
              await apiRequest(
                `api/communities/${communityId}/leave/`,
                {
                  method: "POST",
                }
              );

              push(
                "/main/messages/"
              );
            } catch (err) {
              console.error(
                "[COMMUNITY INFO] Failed to leave community:",
                err
              );

              Alert.alert(
                "Error",
                "Failed to leave community. Please try again."
              );
            }
          },
        },
      ]
    );
  };

  const selectedCommunityMessages =
    getSelectedMessages();

  const selectedMessage =
    selectedCommunityMessages.length ===
    1
      ? selectedCommunityMessages[0]
      : null;

  const selectedAreBackendMessages =
    selectedCommunityMessages.length >
      0 &&
    selectedCommunityMessages.every(
      isBackendMessage
    );

  const canReplyToSelection =
    selectedCommunityMessages.length ===
      1 &&
    isBackendMessage(
      selectedMessage
    );

  const canForwardSelection =
    selectedCommunityMessages.length >
      0 &&
    selectedAreBackendMessages;

  const selectedMessageIsPinned =
    selectedCommunityMessages.length ===
      1 &&
    Boolean(
      messages.find(
        m =>
          Number(m.id) ===
          Number(
            selectedMessage?.id
          )
      )?.is_pinned
    );

  const voice =
    useVoiceGestures({
      startRecording,
      stopRecording,
      cancelRecording,
      sendRecording,
      isRecording,
    });

  if (showCamera) {
    return (
      <CameraCaptureModal
        onClose={() => setShowCamera(false)}
        onCapture={handleCameraCapture}
      />
    );
  }
  
  return (
    <CommunityChatBackground
      tigerImage={tigerHead}
    >
      {/* Existing community chat UI */}
    
      <View className="flex-1">

      {voice.voiceState ===
        "locked" && (
        <VoiceRecorderUI
          voiceState={
            voice.voiceState
          }
          waveform={waveform}
          duration={duration}
          drag={voice.drag}
          isLocked={
            voice.isLocked
          }
          onCancel={
            voice.handleCancelVoice
          }
          onSend={
            voice.handleSend
          }
          isPaused={isPaused}
          onPauseToggle={
            togglePause
          }
        />
      )}

      {/* HEADER */}
      <CommunityChatHeader
        communityData={communityData}
        onlineCount={onlineCount}
        chatLocked={chatLocked}
        isTyping={
          typingUsers.length > 0
        }
        typingUsers={
          typingUsers
        }
        typingCount={
          typingUsers.length
        }
        onAudioCall={() => handleStartCall("audio")}
        onVideoCall={() => handleStartCall("video")}
        onMore={() =>
          setShowChatOptions(true)
        }
      />

      {/* PINNED BAR */}
      <CommunityPinnedBar
        pinnedMessages={
          pinnedMessages
        }
        onJumpToMessage={
          jumpToMessage
        }
      />

      {/* MESSAGES */}
      <View className="flex-1 min-h-0">
        <CommunityChatBody
          ref={messageBodyRef}
          communityId={
            communityId
          }
          pinnedMessages={
            pinnedMessages
          }
          timelineItems={timelineItems}
          messages={messages}
          closeReactionPicker={
            closeReactionPicker
          }
          currentUser={
            currentUser
          }
          currentUserId={
            currentUserId
          }

          showDrawer={
            showDrawer
          }
          setShowDrawer={
            setShowDrawer
          }
          setDrawerMode={
            setDrawerMode
          }
          onOpenDrawer={handleOpenDrawer}

          page={page}
          hasMore={hasMore}
          hasNewer={hasNewer}

          loadMore={() => {
            if (!hasMore) {
              return;
            }

            setPage(p => p + 1);
            loadMore();
          }}

          loadNewer={() => {
            if (!hasNewer) {
              return;
            }

            setPage(p => p + 1);
            loadNewer();
          }}

          selectedMessages={
            selectedMessages
          }

          previewState={
            previewState
          }
          setPreviewState={
            setPreviewState
          }

          resendPendingMessage={
            resendPendingMessage
          }
          retryFailedMessage={
            retryFailedMessage
          }
          resendMedia={
            resendMedia
          }
          onForward={
            openForward
          }

          toggleSelectMessage={
            toggleSelectMessage
          }
          clearSelection={
            clearSelection
          }
          loadMessageWindow={
            loadMessageWindow
          }
          initializing={
            initializing
          }

          replyingTo={
            replyingTo
          }
          setReplyingTo={
            setReplyingTo
          }

          onReaction={
            reactToMessage
          }
        />

        {/*
         * Kept as a native View instead of a DOM div.
         * CommunityChatBody remains responsible for scrolling.
         */}
        <View ref={chatEndRef} />
      </View>

      {/* INPUT */}
      <CommunityChatInput
        value={input}
        onChange={
          handleTyping
        }
        communityId={
          communityId
        }
        currentUserId={currentUser.id ?? ""}
        currentUsername={currentUser.username}
        setShowCamera={setShowCamera}
        saveDraftLocal={
          saveCommunityDraftLocal
        }
        emojiReactionMessageId={
          emojiReactionMessageId
        }
        onReactionEmojiSelect={
          reactToMessage
        }
        setEmojiReactionMessageId={
          setEmojiReactionMessageId
        }
        onSend={
          handleSendMessage
        }
        onFileSelect={(file: any) => {
          setSelectedFiles((prev) => [
            ...prev,
            file,
          ]);
        
          handleFileSelect(file);
        }}
        files={files}
        selectedFiles={
          selectedFiles
        }
        setSelectedFiles={
          setSelectedFiles
        }
        previewIndex={
          previewIndex
        }
        setPreviewIndex={
          setPreviewIndex
        }
        showDrawer={
          showDrawer
        }
        setShowDrawer={
          setShowDrawer
        }
        drawerMode={
          drawerMode
        }
        setDrawerMode={
          setDrawerMode
        }
        disabled={false}
        replyingTo={
          replyingTo
        }
        onCancelReply={() =>
          setReplyingTo(null)
        }

        isRecording={
          isRecording
        }
        panHandlers={voice.panHandlers}
        micPressed={
          voice.micPressed
        }
        duration={
          duration
        }
        isLocked={
          voice.isLocked
        }
        voiceState={
          voice.voiceState
        }
        onMicStart={
          voice.handleStart
        }
        onMicMove={
          voice.handleMove
        }
        onMicEnd={
          voice.handleEnd
        }
        drag={
          voice.drag
        }
      />

      {previewState && (
        <PreviewViewer
          files={
            previewState.files
          }
          index={
            previewState.index
          }
          setIndex={(
            value: any
          ) => {
            setPreviewState(
              prev => {
                if (!prev) {
                  return null;
                }

                const nextIndex =
                  typeof value ===
                  "function"
                    ? value(
                        prev.index
                      )
                    : value;

                return {
                  ...prev,
                  index:
                    nextIndex,
                };
              }
            );
          }}
          msg={
            previewState.msg
          }
          isMine={
            previewState.isMine
          }
          onClose={() =>
            setPreviewState(
              null
            )
          }
          onReply={(message) => {
            if (!message) return;
          
            setReplyingTo(message as ReplyMessage);
          }}
        />
      )}

      <ForwardDrawer
        open={
          forwardMode
        }
        destinations={
          destinations
        }
        selectedDestinations={
          selectedDestinations
        }
        setSelectedDestinations={
          setSelectedDestinations
        }

        selectedMessages={
          forwardMessages
        }
        handleScroll={
          handleScroll
        }

        forwardCaption={
          forwardCaption
        }
        setForwardCaption={
          setForwardCaption
        }

        currentDestination={
          communityData
            ? {
                id:
                  communityData.id,
                name:
                  communityData.name,
                avatar:
                  communityData.cover_image_url ??
                  communityData.avatar,
                type:
                  "community",
                communityId,
              }
            : undefined
        }

        getMessageKey={(
          msg
        ) =>
          getMessageKey(
            msg
          ) ??
          `message-${msg?.id ?? msg?.client_id ?? "unknown"}`
        }

        onClose={
          closeForward
        }

        onSend={
          sendForward
        }
      />

      <ReportCommunity
        open={
          showReportModal
        }
        communityName={
          communityData?.name
        }
        onClose={() =>
          setShowReportModal(
            false
          )
        }
        onSubmit={
          handleReportCommunity
        }
      />

      <CommunityOptionsModal
        open={
          showChatOptions
        }
        onClose={() =>
          setShowChatOptions(
            false
          )
        }
        muted={
          isMuted
        }
        isOwner={
          isOwner
        }
        canManage={
          canManage
        }

        onInfo={() => {
          setShowChatOptions(
            false
          );

          push(
            `/main/community/${communityId}/info`
          );
        }}

        onSearch={() => {
          setShowChatOptions(
            false
          );

          // Message search remains
          // owned by the converted
          // CommunityOptionsModal flow.
        }}

        onMute={() => {
          setShowChatOptions(
            false
          );

          setShowMuteModal(
            true
          );
        }}

        onReport={() => {
          setShowChatOptions(
            false
          );

          setShowReportModal(
            true
          );
        }}

        onLeave={() => {
          setShowChatOptions(
            false
          );

          handleLeave();
        }}

        onManage={() => {
          setShowChatOptions(
            false
          );

          handleManageCommunity();
        }}
      />

      <ChatSelectionBar
        selectedCount={
          selectedMessages.size
        }
        hasMultiple={
          selectedMessages.size >
          1
        }

        canReply={
          canReplyToSelection
        }

        canForward={
          canForwardSelection &&
          selectedCalls.length === 0
        }

        canPin={
          canPinCommunityMessage &&
          selectedCommunityMessages.length ===
            1 &&
          selectedAreBackendMessages
        }

        isPinned={
          selectedMessageIsPinned
        }

        onPin={
          handlePinCommunityMessage
        }

        onUnpin={
          handleUnpinCommunityMessage
        }

        onClose={() => {
          closeReactionPicker();
          clearSelection();
        }}

        onReply={() => {
          const message =
            selectedMessage;

          if (
            !message ||
            !isBackendMessage(
              message
            )
          ) {
            return;
          }

          closeReactionPicker();

          setReplyingTo(
            message
          );
        }}

        onForward={() => {
          if (
            !selectedAreBackendMessages
          ) {
            return;
          }

          closeReactionPicker();

          openForward(
            selectedCommunityMessages
          );
        }}

        onDelete={() => {
          setShowDeleteModal(true);
        }}
      />

      <DeleteModal
        open={showDeleteModal}
        canDeleteForEveryone={
          canDeleteForEveryone
        }
        itemType={
          selectedCalls.length > 0 &&
          selectedMessagesOnly.length > 0
            ? "mixed"
            : selectedCalls.length > 0
            ? "call"
            : "message"
        }
        onClose={() => {
          setShowDeleteModal(false);
        }}
        onDeleteForMe={handleDeleteForMe}
        onDeleteForEveryone={
          handleDeleteForEveryone
        }
      />
      
      <CallDevelopmentModal
        visible={callModalVisible}
        onClose={() => setCallModalVisible(false)}
        callType={selectedCallType}
      />
      </View>
    </CommunityChatBackground>
  );
}