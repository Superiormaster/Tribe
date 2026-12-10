import {
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";

import {
  ActivityIndicator,
  Alert,
  DeviceEventEmitter,
  Image,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
} from "react-native";

import {
  Heart,
  LoaderCircle,
  MessageCircle,
  MoreHorizontal,
  Send,
  X,
} from "lucide-react-native";

import { apiRequest } from "@/utils/api";
import { formatCount } from "@/utils/formatCount";
import { connectCampaignAdCommentsSocket } from "@/lib/campaign-ad-comment-socket";

type CampaignAdUser = {
  id: number;
  username?: string;
  avatar?: string | null;
};

export type CampaignAdComment = {
  id: number;
  campaign_id: number;
  text: string;
  user: CampaignAdUser;
  parent: number | null;
  parent_id?: number | null;
  root_parent_id?: number | null;
  reply_to_user?: CampaignAdUser | null;
  likes_count: number;
  is_liked: boolean;
  is_deleted?: boolean;
  created_at?: string;
  replies?: CampaignAdComment[];
};

type CampaignAdCommentsModalProps = {
  campaignId: number;
  user?: CampaignAdUser | null;
  onClose: () => void;
  onCommentsCountChange?: (count: number) => void;
};

function getParentId(comment: CampaignAdComment) {
  return comment.parent ?? comment.parent_id ?? null;
}

function getErrorMessage(error: unknown, fallback: string) {
  if (
    error &&
    typeof error === "object" &&
    "message" in error &&
    typeof error.message === "string"
  ) {
    return error.message;
  }

  return fallback;
}

function formatDate(value?: string) {
  if (!value) return "";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "";

  const seconds = Math.max(
    0,
    Math.floor((Date.now() - date.getTime()) / 1000)
  );

  if (seconds < 60) return "Just now";

  const minutes = Math.floor(seconds / 60);

  if (minutes < 60) return `${minutes}m`;

  const hours = Math.floor(minutes / 60);

  if (hours < 24) return `${hours}h`;

  const days = Math.floor(hours / 24);

  if (days < 7) return `${days}d`;

  const weeks = Math.floor(days / 7);

  if (weeks < 5) return `${weeks}w`;

  const months = Math.floor(days / 30);

  if (months < 12) return `${months}mo`;

  return `${Math.floor(days / 365)}y`;
}

export default function CampaignAdCommentsModal({
  campaignId,
  user,
  onClose,
  onCommentsCountChange,
}: CampaignAdCommentsModalProps) {
  const [comments, setComments] = useState<CampaignAdComment[]>([]);
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [text, setText] = useState("");

  const [replyTarget, setReplyTarget] =
    useState<CampaignAdComment | null>(null);

  const [editingComment, setEditingComment] =
    useState<CampaignAdComment | null>(null);

  const [menuCommentId, setMenuCommentId] =
    useState<number | null>(null);

  const [busyCommentIds, setBusyCommentIds] =
    useState<number[]>([]);

  const socketRef = useRef<WebSocket | null>(null);
  const mountedRef = useRef(false);
  const commentsRef = useRef<CampaignAdComment[]>([]);
  const textareaRef = useRef<TextInput | null>(null);

  const basePath =
    `api/advertising/campaign-ad-interactions/${campaignId}`;

  // Notify other native components that the comments modal is open.
  useEffect(() => {
    DeviceEventEmitter.emit(
      "campaign-ad-comments-change",
      { open: true }
    );

    return () => {
      DeviceEventEmitter.emit(
        "campaign-ad-comments-change",
        { open: false }
      );
    };
  }, []);

  const setCommentState = useCallback(
    (
      updater:
        | CampaignAdComment[]
        | ((
            previous: CampaignAdComment[]
          ) => CampaignAdComment[])
    ) => {
      setComments((previous) => {
        const next =
          typeof updater === "function"
            ? updater(previous)
            : updater;

        commentsRef.current = next;

        return next;
      });
    },
    []
  );

  const countComments = useCallback(
    (items: CampaignAdComment[]) => {
      return items.reduce((total, comment) => {
        return total + 1 + (comment.replies?.length ?? 0);
      }, 0);
    },
    []
  );

  const notifyCount = useCallback(
    (items: CampaignAdComment[]) => {
      onCommentsCountChange?.(countComments(items));
    },
    [countComments, onCommentsCountChange]
  );

  // Add or update a comment without duplicating it.
  const upsertComment = useCallback(
    (incoming: CampaignAdComment) => {
      setCommentState((previous) => {
        const parentId = getParentId(incoming);

        if (parentId) {
          let foundParent = false;

          const next = previous.map((parent) => {
            if (parent.id !== parentId) return parent;

            foundParent = true;

            const replies = parent.replies ?? [];

            const exists = replies.some(
              (reply) => reply.id === incoming.id
            );

            return {
              ...parent,
              replies: exists
                ? replies.map((reply) =>
                    reply.id === incoming.id
                      ? { ...reply, ...incoming }
                      : reply
                  )
                : [...replies, incoming],
            };
          });

          return foundParent ? next : previous;
        }

        const exists = previous.some(
          (comment) => comment.id === incoming.id
        );

        return exists
          ? previous.map((comment) =>
              comment.id === incoming.id
                ? { ...comment, ...incoming }
                : comment
            )
          : [incoming, ...previous];
      });
    },
    [setCommentState]
  );

  // Remove a comment and any matching reply.
  const applyDeletedComment = useCallback(
    (commentId: number) => {
      setCommentState((previous) => {
        return previous
          .map((comment) => ({
            ...comment,
            replies: (comment.replies ?? []).filter(
              (reply) => reply.id !== commentId
            ),
          }))
          .filter((comment) => comment.id !== commentId);
      });
    },
    [setCommentState]
  );

  // Fetch comments.
  const loadComments = useCallback(async () => {
    setLoading(true);

    try {
      const result = await apiRequest(
        `${basePath}/comments/`,
        { method: "GET" }
      );

      if (!mountedRef.current) return;

      const items = Array.isArray(result.comments)
        ? result.comments
        : Array.isArray(result)
          ? result
          : [];

      setCommentState(items);
      notifyCount(items);
    } catch (error: unknown) {
      console.error(
        "Unable to load campaign comments",
        error
      );

      Alert.alert(
        "Comments",
        "Unable to load advertisement comments."
      );
    } finally {
      if (mountedRef.current) {
        setLoading(false);
      }
    }
  }, [basePath, notifyCount, setCommentState]);

  // Load comments and connect the live socket.
  useEffect(() => {
    mountedRef.current = true;

    void loadComments();

    let disposed = false;

    void connectCampaignAdCommentsSocket(campaignId).then(
      (socket) => {
        if (disposed) {
          socket?.close();
          return;
        }

        if (!socket) return;

        socketRef.current = socket;

        socket.onmessage = (event) => {
          try {
            const message = JSON.parse(event.data);

            if (
              message.campaign_id !== undefined &&
              Number(message.campaign_id) !== campaignId
            ) {
              return;
            }

            if (
              message.type === "new_comment" &&
              message.comment
            ) {
              upsertComment(message.comment);
            }

            if (
              message.type === "comment_updated" &&
              message.comment
            ) {
              upsertComment(message.comment);
            }

            if (
              message.type === "comment_deleted" &&
              message.comment_id
            ) {
              applyDeletedComment(
                Number(message.comment_id)
              );
            }

            if (
              typeof message.comments_count === "number"
            ) {
              onCommentsCountChange?.(
                message.comments_count
              );
            } else {
              notifyCount(commentsRef.current);
            }
          } catch (error: unknown) {
            console.error(
              "Invalid campaign comment socket message",
              error
            );
          }
        };

        socket.onclose = () => {
          if (socketRef.current === socket) {
            socketRef.current = null;
          }
        };
      }
    ).catch((error: unknown) => {
      console.error(
        "Campaign comments socket connection failed",
        error
      );
    });

    return () => {
      disposed = true;
      mountedRef.current = false;

      socketRef.current?.close();
      socketRef.current = null;
    };
  }, [
    campaignId,
    loadComments,
    upsertComment,
    applyDeletedComment,
    notifyCount,
    onCommentsCountChange,
  ]);

  const resetComposer = () => {
    setText("");
    setReplyTarget(null);
    setEditingComment(null);
  };

  // Submit a new comment, reply, or edit.
  const handleSubmit = async () => {
    const trimmed = text.trim();

    if (!trimmed || sending) return;

    if (trimmed.length > 5000) {
      Alert.alert(
        "Comments",
        "Comment cannot exceed 5,000 characters."
      );
      return;
    }

    setSending(true);

    try {
      if (editingComment) {
        const result = await apiRequest(
          `${basePath}/comments/${editingComment.id}/`,
          {
            method: "PATCH",
            data: { text: trimmed },
          }
        );

        if (result.comment) {
          upsertComment(result.comment);
        } else {
          await loadComments();
        }

        Alert.alert("Comments", "Comment updated.");
      } else {
        const result = await apiRequest(
          `${basePath}/comment/`,
          {
            method: "POST",
            data: {
              text: trimmed,
              parent: replyTarget?.id ?? null,
            },
          }
        );

        if (result.comment) {
          upsertComment(result.comment);
        } else {
          await loadComments();
        }

        if (typeof result.comments_count === "number") {
          onCommentsCountChange?.(result.comments_count);
        } else {
          notifyCount(commentsRef.current);
        }
      }

      resetComposer();
    } catch (error: unknown) {
      console.error(
        "Campaign comment submission failed",
        error
      );

      Alert.alert(
        "Comments",
        getErrorMessage(error, "Unable to save comment.")
      );
    } finally {
      setSending(false);
    }
  };

  // Like or unlike a comment.
  const handleLike = async (
    comment: CampaignAdComment
  ) => {
    if (busyCommentIds.includes(comment.id)) return;

    setBusyCommentIds((previous) => [
      ...previous,
      comment.id,
    ]);

    try {
      const result = await apiRequest(
        `${basePath}/comments/${comment.id}/like/`,
        { method: "POST" }
      );

      setCommentState((previous) =>
        previous.map((parent) => {
          if (parent.id === comment.id) {
            return {
              ...parent,
              is_liked: !!result.is_liked,
              likes_count:
                typeof result.likes_count === "number"
                  ? result.likes_count
                  : parent.likes_count,
            };
          }

          return {
            ...parent,
            replies: (parent.replies ?? []).map((reply) =>
              reply.id === comment.id
                ? {
                    ...reply,
                    is_liked: !!result.is_liked,
                    likes_count:
                      typeof result.likes_count === "number"
                        ? result.likes_count
                        : reply.likes_count,
                  }
                : reply
            ),
          };
        })
      );
    } catch (error: unknown) {
      console.error(
        "Campaign comment like failed",
        error
      );

      Alert.alert(
        "Comments",
        "Unable to like comment."
      );
    } finally {
      setBusyCommentIds((previous) =>
        previous.filter((id) => id !== comment.id)
      );
    }
  };

  // Delete comment after native confirmation.
  const handleDelete = (
    comment: CampaignAdComment
  ) => {
    Alert.alert(
      "Delete comment",
      "Are you sure you want to delete this comment?",
      [
        {
          text: "Cancel",
          style: "cancel",
        },
        {
          text: "Delete",
          style: "destructive",
          onPress: () => {
            void (async () => {
              try {
                const result = await apiRequest(
                  `${basePath}/comments/${comment.id}/`,
                  { method: "DELETE" }
                );

                applyDeletedComment(comment.id);

                if (
                  typeof result.comments_count === "number"
                ) {
                  onCommentsCountChange?.(
                    result.comments_count
                  );
                } else {
                  notifyCount(commentsRef.current);
                }

                if (editingComment?.id === comment.id) {
                  resetComposer();
                }

                Alert.alert(
                  "Comments",
                  "Comment deleted."
                );
              } catch (error: unknown) {
                console.error(
                  "Campaign comment deletion failed",
                  error
                );

                Alert.alert(
                  "Comments",
                  "Unable to delete comment."
                );
              }
            })();
          },
        },
      ]
    );
  };

  const startReply = (
    comment: CampaignAdComment
  ) => {
    setReplyTarget(comment);
    setEditingComment(null);
    setText("");
    setMenuCommentId(null);

    setTimeout(() => {
      textareaRef.current?.focus();
    }, 100);
  };

  const startEdit = (
    comment: CampaignAdComment
  ) => {
    setEditingComment(comment);
    setReplyTarget(null);
    setText(comment.text);
    setMenuCommentId(null);

    setTimeout(() => {
      textareaRef.current?.focus();
    }, 100);
  };

  // Render individual comments and nested replies.
  const renderComment = (
    comment: CampaignAdComment,
    isReply = false
  ): React.ReactNode => {
    const isOwner =
      user?.id !== undefined &&
      Number(user.id) === Number(comment.user?.id);

    const avatar = comment.user?.avatar;
    const username = comment.user?.username || "User";

    const isBusy = busyCommentIds.includes(comment.id);

    return (
      <View
        key={comment.id}
        className={`flex-row gap-2 ${
          isReply ? "ml-6 mt-3" : "mt-4"
        }`}
      >
        {/* Avatar */}

        <View className="shrink-0">
          {avatar ? (
            <Image
              source={{ uri: avatar }}
              className={`rounded-full ${
                isReply ? "h-18 w-18" : "h-20 w-20"
              }`}
              resizeMode="cover"
            />
          ) : (
            <View
              className={`items-center justify-center rounded-full bg-indigo-100 dark:bg-indigo-900 ${
                isReply ? "h-18 w-18" : "h-20 w-20"
              }`}
            >
              <Text
                className={`font-bold text-indigo-700 dark:text-indigo-200 ${
                  isReply ? "text-xs" : "text-sm"
                }`}
              >
                {username.slice(0, 1).toUpperCase()}
              </Text>
            </View>
          )}
        </View>

        {/* Comment body */}

        <View className="min-w-0 flex-1">
          <View className="flex-row items-center justify-between">
            <Text className="flex-1 text-sm font-semibold text-gray-700 dark:text-gray-300">
              {username}
            </Text>

            {isOwner && (
              <View className="relative">
                <Pressable
                  onPress={() =>
                    setMenuCommentId((current) =>
                      current === comment.id
                        ? null
                        : comment.id
                    )
                  }
                  accessibilityRole="button"
                  accessibilityLabel="Comment options"
                  className="rounded-md p-1"
                >
                  <MoreHorizontal
                    size={16}
                    color="#9CA3AF"
                  />
                </Pressable>

                {menuCommentId === comment.id && (
                  <View className="absolute right-0 top-8 z-30 w-32 rounded-lg border border-gray-200 bg-white py-1 shadow-lg dark:border-gray-700 dark:bg-gray-800">
                    <Pressable
                      onPress={() => startEdit(comment)}
                      className="px-3 py-2"
                    >
                      <Text className="text-xs text-gray-700 dark:text-gray-200">
                        Edit
                      </Text>
                    </Pressable>

                    <Pressable
                      onPress={() => {
                        setMenuCommentId(null);
                        handleDelete(comment);
                      }}
                      className="px-3 py-2"
                    >
                      <Text className="text-xs text-red-500">
                        Delete
                      </Text>
                    </Pressable>
                  </View>
                )}
              </View>
            )}
          </View>

          {/* Reply target */}

          {comment.reply_to_user && (
            <Text className="mb-1 text-xs text-blue-500">
              Replying to @{comment.reply_to_user.username}
            </Text>
          )}

          {/* Comment text */}

          <Text className="mt-0.5 text-xs leading-relaxed text-gray-600 dark:text-gray-300">
            {comment.text}
          </Text>

          {/* Actions */}

          <View className="mt-2 flex-row flex-wrap items-center gap-4">
            <Pressable
              disabled={isBusy}
              onPress={() => void handleLike(comment)}
              accessibilityRole="button"
              accessibilityLabel={
                comment.is_liked
                  ? "Unlike comment"
                  : "Like comment"
              }
              className="flex-row items-center gap-1"
            >
              <Heart
                size={14}
                color={
                  comment.is_liked
                    ? "#2563EB"
                    : "#6B7280"
                }
                fill={
                  comment.is_liked
                    ? "#2563EB"
                    : "transparent"
                }
              />

              {comment.likes_count > 0 && (
                <Text className="text-xs text-gray-500">
                  {formatCount(comment.likes_count)}
                </Text>
              )}
            </Pressable>

            {!isReply && (
              <Pressable
                onPress={() => startReply(comment)}
              >
                <Text className="text-xs font-medium text-gray-500">
                  Reply
                </Text>
              </Pressable>
            )}

            {comment.created_at && (
              <Text className="text-xs text-gray-500">
                {formatDate(comment.created_at)}
              </Text>
            )}
          </View>

          {/* Nested replies */}

          {(comment.replies ?? []).map((reply) =>
            renderComment(reply, true)
          )}
        </View>
      </View>
    );
  };

  return (
    <Modal
      visible
      transparent
      animationType="slide"
      statusBarTranslucent
      onRequestClose={onClose}
    >
      <KeyboardAvoidingView
        className="flex-1 justify-end bg-gray-900/80"
        behavior={Platform.OS === "ios" ? "padding" : undefined}
      >
        <View className="max-h-[92%] w-full overflow-hidden rounded-t-2xl bg-white dark:bg-gray-900">
          {/* Header */}

          <View className="flex-row items-center justify-between border-b border-gray-200 px-4 py-4 dark:border-gray-800">
            <View>
              <Text className="text-lg font-bold text-gray-900 dark:text-gray-100">
                Comments
              </Text>

              <Text className="text-xs text-gray-500">
                Conversation about this advertisement
              </Text>
            </View>

            <Pressable
              onPress={onClose}
              accessibilityRole="button"
              accessibilityLabel="Close comments"
              className="rounded-full p-2"
            >
              <X
                size={20}
                color="#6B7280"
              />
            </Pressable>
          </View>

          {/* Comments list */}

          <ScrollView
            className="min-h-0 flex-1 px-4"
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
          >
            {loading ? (
              <View className="items-center justify-center py-12">
                <ActivityIndicator
                  size="large"
                  color="#4F46E5"
                />
              </View>
            ) : comments.length === 0 ? (
              <View className="items-center py-12">
                <MessageCircle
                  size={36}
                  color="#9CA3AF"
                />

                <Text className="mt-3 font-medium text-gray-800 dark:text-gray-200">
                  No comments yet
                </Text>

                <Text className="mt-1 text-sm text-gray-500">
                  Start the conversation.
                </Text>
              </View>
            ) : (
              <View className="pb-4">
                {comments.map((comment) =>
                  renderComment(comment)
                )}
              </View>
            )}
          </ScrollView>

          {/* Composer */}

          <View className="border-t border-gray-200 bg-white p-3 dark:border-gray-800 dark:bg-gray-900">
            {(replyTarget || editingComment) && (
              <View className="mb-2 flex-row items-center justify-between rounded-lg bg-indigo-50 px-3 py-2 dark:bg-indigo-950">
                <Text className="flex-1 text-xs text-indigo-800 dark:text-indigo-200">
                  {editingComment
                    ? "Editing your comment"
                    : `Replying to @${replyTarget?.user?.username || "user"}`}
                </Text>

                <Pressable
                  onPress={resetComposer}
                  accessibilityRole="button"
                  accessibilityLabel="Cancel reply or edit"
                >
                  <X
                    size={16}
                    color="#6366F1"
                  />
                </Pressable>
              </View>
            )}

            <View className="flex-row items-end gap-2">
              {/* Current user avatar */}

              {user?.avatar ? (
                <Image
                  source={{ uri: user.avatar }}
                  className="h-9 w-9 rounded-full"
                  resizeMode="cover"
                />
              ) : (
                <View className="h-9 w-9 flex-shrink-0 items-center justify-center rounded-full bg-indigo-100 dark:bg-indigo-900">
                  <Text className="text-sm font-bold text-indigo-700 dark:text-indigo-200">
                    {(user?.username || "U")
                      .slice(0, 1)
                      .toUpperCase()}
                  </Text>
                </View>
              )}

              {/* Text input */}

              <TextInput
                ref={textareaRef}
                value={text}
                onChangeText={setText}
                placeholder={
                  editingComment
                    ? "Edit your comment..."
                    : replyTarget
                      ? "Write a reply..."
                      : "Write a comment..."
                }
                placeholderTextColor="#9CA3AF"
                multiline
                maxLength={5000}
                textAlignVertical="top"
                className="max-h-32 min-h-10 flex-1 rounded-2xl border border-gray-200 bg-gray-50 px-4 py-3 text-sm text-gray-900 dark:border-gray-700 dark:bg-gray-900 dark:text-white"
              />

              {/* Send */}

              <Pressable
                onPress={() => void handleSubmit()}
                disabled={sending || !text.trim()}
                accessibilityRole="button"
                accessibilityLabel={
                  editingComment
                    ? "Save comment"
                    : "Send comment"
                }
                className={`h-10 w-10 flex-shrink-0 items-center justify-center rounded-full bg-indigo-600 ${
                  sending || !text.trim()
                    ? "opacity-50"
                    : ""
                }`}
              >
                {sending ? (
                  <ActivityIndicator
                    size="small"
                    color="#FFFFFF"
                  />
                ) : (
                  <Send
                    size={16}
                    color="#FFFFFF"
                  />
                )}
              </Pressable>
            </View>
          </View>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}