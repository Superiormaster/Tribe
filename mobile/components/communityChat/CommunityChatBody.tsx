import React, { forwardRef } from "react";
import { View } from "react-native";

import CommunityMessageBubbles, {
  CommunityMessageBubblesHandle,
} from "@/components/communityChat/CommunityMessageBubble";
import { Message } from "@/utils/chat/messageContract";
import CommunityChatSkeleton from "@/components/Com-Pri-Chat/ChatSkeleton";
import type {
  CallTimelineItem,
} from "@/components/Com-Pri-Chat/CallMessageBubble";
import { isRenderableMessage } from "@/utils/chat/isRenderableMessage";

type Props = {
  communityId: number;
  messages: any[];
  timelineItems: any[];
  currentUser: {
    id: number;
    username: string;
  };
  pinnedMessages: Message[];
  currentUserId: number;
  closeReactionPicker: () => void;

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

const CommunityChatBody = forwardRef<
  CommunityMessageBubblesHandle,
  Props
>(
  (
    {
      communityId,
      messages,
      timelineItems,
      currentUser,
      currentUserId,
      showDrawer,
      setShowDrawer,
      setDrawerMode,
      page,
      pinnedMessages,
      closeReactionPicker,
      initializing,
      loadMessageWindow,
      hasMore,
      hasNewer,
      loadMore,
      loadNewer,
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
    const renderableMessages = messages.filter(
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
          <CommunityMessageBubbles
            ref={ref}
            communityId={communityId}
            messages={renderableMessages}
            timelineItems={timelineItems}
            pinnedMessages={
              pinnedMessages
            }
            currentUserId={currentUser.id}
            onCloseReactionPicker={
              closeReactionPicker
            }
            loadMore={loadMore}
            loadNewer={loadNewer}
            onOpenDrawer={onOpenDrawer}
            onForward={onForward}
            selectedMessages={selectedMessages}
            previewState={previewState}
            setPreviewState={setPreviewState}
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
            loadMessageWindow={
              loadMessageWindow
            }
            clearSelection={clearSelection}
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

CommunityChatBody.displayName =
  "CommunityChatBody";

export default CommunityChatBody;