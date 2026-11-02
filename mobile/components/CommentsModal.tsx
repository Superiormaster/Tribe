import CommentInput from "./CommentInput";
import CommentList from "./CommentList";
import { useState } from "react";
import {
  Modal,
  Pressable,
  ScrollView,
  Text,
  View,
} from "react-native";

type User = {
  id: number;
  username: string;
  avatar?: string;
};

export default function CommentsModal({
  postId,
  onClose,
  user,
  onCommentsCountChange,
}: {
  postId: number;
  onClose: () => void;
  user?: User | null;
  onCommentsCountChange?: (count: number) => void;
}) {
  const [comments, setComments] = useState<any[]>([]);
  const [replyTarget, setReplyTarget] = useState<{
    id: number | null;
    type: "comment" | "reply" | null;
    username?: string;
  }>({
    id: null,
    type: null,
  });

  const onReplaceComment = (clientId: string, comment: any) => {
    setComments((prev) =>
      prev.map((c) =>
        c?.client_id === clientId ? comment : c
      )
    );
  };

  const onRemoveComment = (clientId: string) => {
    setComments((prev) =>
      prev.filter((c) => c?.client_id !== clientId)
    );
  };

  return (
    <Modal
      visible
      transparent
      animationType="slide"
      onRequestClose={onClose}
    >
      <View className="flex-1 bg-black/70 justify-end">
        {/* Backdrop */}
        <Pressable
          className="flex-1"
          onPress={onClose}
        />

        {/* Panel */}
        <View className="max-h-[80%] flex-1 rounded-t-2xl bg-white dark:bg-gray-900">
          {/* Header */}
          <View className="border-b border-gray-200 p-3 dark:border-gray-800">
            <Text className="text-center text-base font-semibold text-gray-900 dark:text-white">
              Comments
            </Text>
          </View>

          {/* Comments */}
          <View className="flex-1">
            <ScrollView
              className="flex-1"
              contentContainerStyle={{
                padding: 12,
                paddingBottom: 12,
              }}
              keyboardShouldPersistTaps="handled"
              nestedScrollEnabled
            >
              <CommentList
                user={user ?? null}
                postId={postId}
                comments={comments}
                setComments={setComments}
                setReplyTarget={setReplyTarget}
                onCommentsCountChange={onCommentsCountChange}
              />
            </ScrollView>
          </View>

          {/* Input fixed at bottom */}
          <View className="border-t border-gray-200 p-2 dark:border-gray-800">
            <CommentInput
              user={user ?? null}
              onCommentsCountChange={onCommentsCountChange}
              postId={postId}
              replyTarget={replyTarget}
              onNewComment={(newComment) => {
                setComments((prev) => {
                  if (!newComment.parent) {
                    return [newComment, ...prev];
                  }

                  const addReply = (list: any[]): any[] =>
                    list.map((c) => {
                      if (c.id === newComment.root_parent_id) {
                        return {
                          ...c,
                          replies: [
                            ...(c.replies ?? []),
                            newComment,
                          ],
                        };
                      }

                      return {
                        ...c,
                        replies: c.replies
                          ? addReply(c.replies)
                          : [],
                      };
                    });

                  return addReply(prev);
                });
              }}
              onReplaceComment={onReplaceComment}
              onRemoveComment={onRemoveComment}
              onClearReply={() =>
                setReplyTarget({
                  id: null,
                  type: null,
                })
              }
            />
          </View>
        </View>
      </View>
    </Modal>
  );
}