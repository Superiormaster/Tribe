import React, { forwardRef } from "react";
import {
  View,
} from "react-native";
import MessageBubbles from "@/components/MessageBubbles";
import type {
  MessageBubblesHandle,
} from "@/components/MessageBubbles";
import { Message } from "@/utils/chat/messageContract";
import CommunityChatSkeleton from "@/components/Com-Pri-Chat/ChatSkeleton";
import type {
  CallTimelineItem,
} from "@/components/Com-Pri-Chat/CallMessageBubble";
import { isRenderableMessage } from "@/utils/chat/isRenderableMessage";

type Props = {
  chatId: number;
  messages: any[];
  timelineItems: any[];
  currentUser: {
    id: number;
    username: string;
  };

  showDrawer: boolean;
  setShowDrawer: (value: boolean) => void;
  setDrawerMode: (
    mode: "plus" | "emoji" | null
  ) => void;
  onOpenDrawer: (
    mode: "plus" | "emoji",
    reactionMessageId?: string | null
  ) => void;
  loadMessageWindow: (
    messageId: number
  ) => Promise<Message[]>;

  page: number;
  hasMore: boolean;
  hasNewer: boolean;
  initializing: boolean;
  loadMore: () => void;
  loadNewer: () => void;
  closeReactionPicker: () => void;

  selectedMessages: Set<string>;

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

  resendPendingMessage: (message: any) => void;
  retryFailedMessage: (message: any) => void;
  resendMedia: (message: any) => void;

  toggleSelectMessage: (
    id: string | number
  ) => void;

  clearSelection: () => void;

  replyingTo: any;
  setReplyingTo: (message: any | null) => void;
  onForward: (messages: Message[]) => void;

  onReaction: (
    messageId: number,
    emoji: string
  ) => void;
};

const ChatBody = forwardRef<
  MessageBubblesHandle,
  Props
>(
  (
    {
      chatId,
      messages,
      currentUser,
      showDrawer,
      setShowDrawer,
      setDrawerMode,
      page,
      hasMore,
      timelineItems,
      hasNewer,
      initializing,
      loadMore,
      loadNewer,
      closeReactionPicker,
      loadMessageWindow,
      selectedMessages,
      previewState,
      setPreviewState,
      resendPendingMessage,
      retryFailedMessage,
      resendMedia,
      toggleSelectMessage,
      clearSelection,
      replyingTo,
      setReplyingTo,
      onForward,
      onReaction,
      onOpenDrawer,
    },
    ref
  ) => {
    const renderableMessages =
      messages.filter(
        isRenderableMessage
      );

    return (
      <View
        className={`flex-1 min-h-0 ${
          showDrawer
            ? "pb-[420px]"
            : "pb-[72px]"
        }`}
      >
        {initializing ? (
          <CommunityChatSkeleton />
        ) : (
          <MessageBubbles
            ref={ref}
            chatId={chatId}
            messages={renderableMessages}
            timelineItems={timelineItems}
            currentUserId={
              currentUser.id
            }
            onCloseReactionPicker={
              closeReactionPicker
            }
            loadMore={loadMore}
            loadNewer={loadNewer}
            onOpenDrawer={onOpenDrawer}
            loadMessageWindow={
              loadMessageWindow
            }
            onForward={onForward}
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
            resendMedia={resendMedia}
            toggleSelectMessage={
              toggleSelectMessage
            }
            clearSelection={
              clearSelection
            }
            replyingTo={replyingTo}
            onReply={setReplyingTo}
            hasMore={hasMore}
            hasNewer={hasNewer}
            onReaction={onReaction}
          />
        )}
      </View>
    );
  }
);

ChatBody.displayName = "ChatBody";

export default ChatBody;