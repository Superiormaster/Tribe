import { useEffect, useState, useRef } from "react";
import {
  Alert,
  Image,
  Linking,
  Pressable,
  ScrollView,
  Text,
  View,
} from "react-native";
import { useLocalSearchParams } from "expo-router";
import { VideoView, useVideoPlayer } from "expo-video";

import Avatar from "@/components/Avatar";
import Skeleton from "@/components/Skeleton";
import CommentList from "@/components/CommentList";
import CommentInput from "@/components/CommentInput";
import ShareButton from "@/components/share/ShareButton";
import { useShareSheet } from "@/components/share/ShareContext";
import { usePostSocket } from "@/hooks/usePostSocket";

import { apiRequest } from "@/utils/api";
import { timeAgo } from "@/utils/timeAgo";

import {
  AlarmClock,
  Repeat,
  ThumbsUp,
  MessageCircle,
  ChartNoAxesColumn,
  Bookmark,
} from "lucide-react-native";

type ReplyTarget = {
  id: number | null;
  type: "reply" | "comment" | null;
  username?: string;
};

function MediaVideo({ uri }: { uri: string }) {
  const player = useVideoPlayer(uri, (player) => {
    player.loop = false;
    player.play();
  });

  return (
    <View className="w-full overflow-hidden rounded-2xl bg-gray-200 dark:bg-gray-700">
      <VideoView
        player={player}
        nativeControls
        contentFit="contain"
        style={{
          width: "100%",
          aspectRatio: 16 / 9,
        }}
      />
    </View>
  );
}

function CaptionWithLinks({ text }: { text: string }) {
  const parts = text.split(
    /(https?:\/\/[^\s]+|www\.[^\s]+)/gi
  );

  return (
    <Text className="mb-2 whitespace-pre-line text-gray-600 dark:text-gray-300">
      {parts.map((part, index) => {
        const isUrl =
          /^https?:\/\//i.test(part) ||
          /^www\./i.test(part);

        if (!isUrl) {
          return (
            <Text key={index}>
              {part}
            </Text>
          );
        }

        const url = /^https?:\/\//i.test(part)
          ? part
          : `https://${part}`;

        return (
          <Text
            key={index}
            className="text-indigo-600"
            onPress={() => Linking.openURL(url)}
          >
            {part}
          </Text>
        );
      })}
    </Text>
  );
}

export default function RepostDetailPage() {
  const params = useLocalSearchParams<{
    id?: string | string[];
  }>();

  const id = Array.isArray(params.id)
    ? params.id[0]
    : params.id;

  const repostId = Number(id);

  const [repost, setRepost] = useState<any>(null);
  const { showShare } = useShareSheet();

  const [comments, setComments] = useState<any[]>([]);
  const [currentUser, setCurrentUser] = useState<any>(null);
  const [bookmarked, setBookmarked] = useState(false);

  const [liked, setLiked] = useState(false);
  const [likes, setLikes] = useState(0);

  const [replyTarget, setReplyTarget] = useState<ReplyTarget>({
    id: null,
    type: null,
  });

  const onReplaceComment = (
    clientId: string,
    comment: any
  ) => {
    setComments((prev) =>
      prev.map((c) =>
        c?.client_id === clientId ? comment : c
      )
    );
  };

  const onRemoveComment = (clientId: string) => {
    setComments((prev) =>
      prev.filter(
        (c) => c?.client_id !== clientId
      )
    );
  };

  usePostSocket({
    postId: repost?.post?.id ?? 0,

    onStats: (data) => {
      setRepost((prev: any) =>
        prev
          ? {
              ...prev,
              post: {
                ...prev.post,
                likes_count: data.likes_count,
                comments_count: data.comments_count,
                shares_count: data.shares_count,
                views_count: data.views_count,
              },
            }
          : prev
      );

      setLikes(data.likes_count);
    },

    onNewComment: (data) => {
      setRepost((prev: any) =>
        prev
          ? {
              ...prev,
              post: {
                ...prev.post,
                comments_count:
                  data.comments_count,
              },
            }
          : prev
      );

      const newComment = data.comment;

      if (!newComment) return;

      setComments((prev) => {
        const exists = prev.some(
          (comment) =>
            Number(comment.id) ===
            Number(newComment.id)
        );

        if (exists) return prev;

        if (!newComment.parent) {
          return [newComment, ...prev];
        }

        const addReply = (
          list: any[]
        ): any[] =>
          list.map((comment) => {
            if (
              Number(comment.id) ===
              Number(newComment.root_parent_id)
            ) {
              return {
                ...comment,
                replies: [
                  ...(comment.replies ?? []),
                  newComment,
                ],
              };
            }

            return {
              ...comment,
              replies: comment.replies
                ? addReply(comment.replies)
                : [],
            };
          });

        return addReply(prev);
      });
    },

    onCommentDeleted: (data) => {
      setRepost((prev: any) =>
        prev
          ? {
              ...prev,
              post: {
                ...prev.post,
                comments_count:
                  data.comments_count,
              },
            }
          : prev
      );

      const deletedCommentId =
        Number(data.comment_id);

      if (!deletedCommentId) return;

      const removeComment = (
        list: any[]
      ): any[] =>
        list
          .filter(
            (comment) =>
              Number(comment.id) !==
              deletedCommentId
          )
          .map((comment) => ({
            ...comment,
            replies: comment.replies
              ? removeComment(comment.replies)
              : [],
          }));

      setComments((prev) =>
        removeComment(prev)
      );
    },

    onCommentUpdated: (data) => {
      const updatedComment = data.comment;

      if (!updatedComment) return;

      const updateComment = (
        list: any[]
      ): any[] =>
        list.map((comment) => {
          if (
            Number(comment.id) ===
            Number(updatedComment.id)
          ) {
            return {
              ...comment,
              ...updatedComment,
            };
          }

          return {
            ...comment,
            replies: comment.replies
              ? updateComment(comment.replies)
              : [],
          };
        });

      setComments((prev) =>
        updateComment(prev)
      );
    },
  });

  const videoRef = useRef<any>(null);

  useEffect(() => {
    if (!repostId || Number.isNaN(repostId)) {
      return;
    }

    fetchRepost();
    fetchCurrentUser();
  }, [repostId]);

  const fetchCurrentUser = async () => {
    try {
      const user = await apiRequest(
        "api/users/me/"
      );

      setCurrentUser(user);
    } catch (err) {
      console.error(err);
    }
  };

  const fetchRepost = async () => {
    try {
      const data = await apiRequest(
        `api/reposts/${repostId}/`
      );

      setRepost(data);

      setLiked(
        data.post?.liked_by_user || false
      );

      setLikes(
        data.post?.likes_count || 0
      );

      setBookmarked(
        data.post?.is_bookmarked || false
      );
    } catch (err) {
      console.error(err);
    }
  };

  const handleLike = async () => {
    if (!repost?.post?.id) return;

    try {
      const result = await apiRequest(
        `api/likes/${repost.post.id}/toggle/`,
        {
          method: "POST",
        }
      );

      setLiked(result.liked);
      setLikes(result.likes_count);
    } catch (err) {
      console.error(err);
    }
  };

  const handleBookmark = async () => {
    const repostId = repost?.id;

    if (!repostId) return;

    const previousState = bookmarked;

    setBookmarked(!previousState);

    try {
      const result = await apiRequest(
        "api/bookmarks/toggle/",
        {
          method: "POST",
          data: {
            type: "repost",
            repost_id: repostId,
          },
        }
      );

      setBookmarked(result.bookmarked);

      setRepost((prev: any) =>
        prev
          ? {
              ...prev,
              is_bookmarked:
                result.bookmarked,
              post: {
                ...prev.post,
                is_bookmarked:
                  result.bookmarked,
              },
            }
          : prev
      );
    } catch (err) {
      setBookmarked(previousState);

      console.error(
        "Bookmark failed:",
        err
      );
    }
  };

  const onCommentsCountChange = (
    count: number
  ) => {
    setRepost((prev: any) =>
      prev
        ? {
            ...prev,
            post: {
              ...prev.post,
              comments_count: count,
            },
          }
        : prev
    );
  };

  const addNewComment = (
    newComment: any
  ) => {
    setComments((prev) => {
      const exists = prev.some(
        (comment) =>
          Number(comment.id) ===
          Number(newComment.id)
      );

      if (exists) return prev;

      if (!newComment.parent) {
        return [newComment, ...prev];
      }

      const addReply = (
        list: any[]
      ): any[] =>
        list.map((comment) => {
          if (
            Number(comment.id) ===
            Number(
              newComment.root_parent_id
            )
          ) {
            return {
              ...comment,
              replies: [
                ...(comment.replies ?? []),
                newComment,
              ],
            };
          }

          return {
            ...comment,
            replies: comment.replies
              ? addReply(comment.replies)
              : [],
          };
        });

      return addReply(prev);
    });
  };

  if (!repostId || Number.isNaN(repostId)) {
    return (
      <View className="flex-1 items-center justify-center bg-white dark:bg-gray-950">
        <Text className="text-gray-600 dark:text-gray-300">
          Invalid repost.
        </Text>
      </View>
    );
  }

  if (!repost) {
    return (
      <View className="mt-10">
        <Skeleton />
      </View>
    );
  }

  const post = repost.post;

  return (
    <View className="flex-1 bg-white dark:bg-[#0b141a]">
      <ScrollView
        className="flex-1"
        contentContainerStyle={{
          paddingTop: 24,
          paddingBottom: 100,
        }}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        {/* REPOST HEADER */}
        <View className="flex-row items-center gap-2 px-4 py-3">
          <Repeat
            size={16}
            color="#6b7280"
          />

          <Text className="font-medium text-gray-500">
            {repost.user.username} reposted
          </Text>

          <View className="ml-auto flex-row items-center">
            <AlarmClock
              size={16}
              color="#6b7280"
            />

            <Text className="ml-1 text-sm text-gray-500">
              {timeAgo(repost.created_at)}
            </Text>
          </View>
        </View>

        {/* QUOTE TEXT */}
        {repost.repost_type === "quote" &&
          repost.quote_text && (
            <View className="mb-4 px-4">
              <Text className="whitespace-pre-line text-gray-800 dark:text-gray-200">
                {repost.quote_text}
              </Text>
            </View>
          )}

        {/* ORIGINAL POST */}
        <View className="px-4">
          {/* HEADER */}
          <View className="mb-6 flex-row items-center gap-3">
            <Avatar
              username={post.user.username}
              avatarUrl={post.user.avatar}
              size={12}
            />

            <View className="flex-1">
              <Text className="font-bold text-gray-700 dark:text-gray-100">
                {post.user.username}
              </Text>

              {post.community_name && (
                <Text className="text-sm text-gray-500">
                  in {post.community_name}
                </Text>
              )}
            </View>
          </View>

          {/* CAPTION */}
          {post.caption && (
            <CaptionWithLinks
              text={post.caption}
            />
          )}

          {/* MEDIA */}
          {post.media_files?.length > 0 && (
            <View className="gap-4">
              {post.media_files.map(
                (media: any, index: number) => (
                  <View
                    key={`${media.id ?? index}`}
                    className="overflow-hidden rounded-2xl bg-gray-200 dark:bg-gray-700"
                  >
                    {media.media_type ===
                    "image" ? (
                      <Image
                        source={{
                          uri: media.file_url,
                        }}
                        resizeMode="cover"
                        style={{
                          width: "100%",
                          aspectRatio: 1,
                        }}
                      />
                    ) : (
                      <MediaVideo
                        uri={media.file_url}
                      />
                    )}
                  </View>
                )
              )}
            </View>
          )}

          {/* ACTIONS */}
          <View className="my-6 flex-row items-center">
            {/* LIKE */}
            <Pressable
              onPress={handleLike}
              className="mr-6 flex-row items-center active:opacity-70"
            >
              <ThumbsUp
                size={17}
                color={
                  liked
                    ? "#2563eb"
                    : "#6b7280"
                }
              />

              {likes > 0 && (
                <Text
                  className={`ml-2 text-xs font-medium ${
                    liked
                      ? "text-blue-600"
                      : "text-gray-500"
                  }`}
                >
                  {likes}
                </Text>
              )}
            </Pressable>

            {/* COMMENTS */}
            <Pressable className="mr-6 flex-row items-center active:opacity-70">
              <MessageCircle
                size={17}
                color="#6b7280"
              />

              {post.comments_count > 0 && (
                <Text className="ml-2 text-xs font-medium text-gray-500">
                  {post.comments_count}
                </Text>
              )}
            </Pressable>

            {/* SHARE */}
            <View className="mr-6">
              <ShareButton
                post={post}
                onOpen={(sharedPost: any) =>
                  showShare(sharedPost)
                }
              />
            </View>

            {/* BOOKMARK */}
            <Pressable
              onPress={handleBookmark}
              accessibilityLabel={
                bookmarked
                  ? "Remove bookmark"
                  : "Bookmark post"
              }
              className="mr-6 active:opacity-70"
            >
              <Bookmark
                size={17}
                color={
                  bookmarked
                    ? "#2563eb"
                    : "#6b7280"
                  }
                fill={
                  bookmarked
                    ? "#2563eb"
                    : "transparent"
                }
              />
            </Pressable>

            {/* VIEWS */}
            {post.views_count !==
              undefined && (
              <View className="ml-auto flex-row items-center">
                <ChartNoAxesColumn
                  size={17}
                  color="#9ca3af"
                />

                <Text className="ml-2 text-xs text-gray-400">
                  {post.views_count}
                </Text>
              </View>
            )}
          </View>

          {/* COMMENTS */}
          <CommentList
            user={currentUser}
            postId={post.id}
            setReplyTarget={
              setReplyTarget
            }
            comments={comments}
            onCommentsCountChange={
              onCommentsCountChange
            }
            setComments={setComments}
          />
        </View>
      </ScrollView>

      {/* COMMENT INPUT */}
      <View className="absolute bottom-0 left-0 right-0 z-50 border-t border-gray-200 bg-white dark:border-gray-800 dark:bg-gray-900">
        <View className="p-3">
          <CommentInput
            user={currentUser}
            postId={post.id}
            onCommentsCountChange={
              onCommentsCountChange
            }
            replyTarget={replyTarget}
            onClearReply={() =>
              setReplyTarget({
                id: null,
                type: null,
              })
            }
            onReplaceComment={
              onReplaceComment
            }
            onRemoveComment={
              onRemoveComment
            }
            onNewComment={
              addNewComment
            }
          />
        </View>
      </View>
    </View>
  );
}