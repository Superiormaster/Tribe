import {
  useEffect,
  useRef,
  useState,
} from "react";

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
  Share2,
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

function LinkifiedText({
  text,
  className = "",
}: {
  text: string;
  className?: string;
}) {
  const parts = text.split(
    /(https?:\/\/[^\s]+)/g
  );

  return (
    <Text
      className={`whitespace-pre-line ${className}`}
    >
      {parts.map((part, index) => {
        if (
          /^https?:\/\//i.test(part)
        ) {
          return (
            <Text
              key={index}
              className="text-indigo-600"
              onPress={() =>
                Linking.openURL(part).catch(
                  () => {}
                )
              }
            >
              {part}
            </Text>
          );
        }

        return (
          <Text key={index}>
            {part}
          </Text>
        );
      })}
    </Text>
  );
}

function MediaVideo({
  uri,
}: {
  uri: string;
}) {
  const player = useVideoPlayer(
    uri,
    (player) => {
      player.loop = false;
      player.play();
    }
  );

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

export default function ShareDetailPage() {
  const params =
    useLocalSearchParams<{
      id?: string | string[];
    }>();

  const shareId = Number(
    Array.isArray(params.id)
      ? params.id[0]
      : params.id
  );

  const [share, setShare] =
    useState<any>(null);

  const [comments, setComments] =
    useState<any[]>([]);

  const [currentUser, setCurrentUser] =
    useState<any>(null);

  const { showShare } =
    useShareSheet();

  const [liked, setLiked] =
    useState(false);

  const [likes, setLikes] =
    useState(0);

  const [bookmarked, setBookmarked] =
    useState(false);

  const [replyTarget, setReplyTarget] =
    useState<ReplyTarget>({
      id: null,
      type: null,
    });

  const videoRef =
    useRef<any>(null);

  const onReplaceComment = (
    clientId: string,
    comment: any
  ) => {
    setComments((prev) =>
      prev.map((c) =>
        c?.client_id === clientId
          ? comment
          : c
      )
    );
  };

  const onRemoveComment = (
    clientId: string
  ) => {
    setComments((prev) =>
      prev.filter(
        (c) =>
          c?.client_id !== clientId
      )
    );
  };

  usePostSocket({
    postId: share?.post?.id ?? 0,

    onStats: (data) => {
      setShare((prev: any) =>
        prev
          ? {
              ...prev,
              post: {
                ...prev.post,
                likes_count:
                  data.likes_count,
                comments_count:
                  data.comments_count,
                shares_count:
                  data.shares_count,
                views_count:
                  data.views_count,
              },
            }
          : prev
      );

      setLikes(data.likes_count);
    },

    onNewComment: (data) => {
      setShare((prev: any) =>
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

      const newComment =
        data.comment;

      if (!newComment) return;

      setComments((prev) => {
        const exists = prev.some(
          (comment) =>
            Number(comment.id) ===
            Number(newComment.id)
        );

        if (exists) return prev;

        if (!newComment.parent) {
          return [
            newComment,
            ...prev,
          ];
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
                  ...(comment.replies ??
                    []),
                  newComment,
                ],
              };
            }

            return {
              ...comment,
              replies: comment.replies
                ? addReply(
                    comment.replies
                  )
                : [],
            };
          });

        return addReply(prev);
      });
    },

    onCommentDeleted: (data) => {
      setShare((prev: any) =>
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
              ? removeComment(
                  comment.replies
                )
              : [],
          }));

      setComments((prev) =>
        removeComment(prev)
      );
    },

    onCommentUpdated: (data) => {
      const updatedComment =
        data.comment;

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
              ? updateComment(
                  comment.replies
                )
              : [],
          };
        });

      setComments((prev) =>
        updateComment(prev)
      );
    },
  });

  useEffect(() => {
    fetchShare();
    fetchCurrentUser();
  }, []);

  const fetchCurrentUser =
    async () => {
      try {
        const user =
          await apiRequest(
            "api/users/me/"
          );

        setCurrentUser(user);
      } catch (err) {
        console.error(err);
      }
    };

  const fetchShare = async () => {
    try {
      const data =
        await apiRequest(
          `api/shares/${shareId}/`
        );

      setShare(data);

      setLiked(
        data.post?.is_liked ?? false
      );

      setLikes(
        data.post?.likes_count ?? 0
      );

      setBookmarked(
        data.post?.is_bookmarked ??
          false
      );
    } catch (err) {
      console.error(
        "FETCH SHARE ERROR:",
        err
      );
    }
  };

  const handleLike = async () => {
    if (!share?.post?.id) return;

    try {
      const result =
        await apiRequest(
          `api/likes/${share.post.id}/toggle/`,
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

  const handleBookmark =
    async () => {
      const postId =
        share?.post?.id;

      if (!postId) return;

      const previousState =
        bookmarked;

      setBookmarked(
        !previousState
      );

      try {
        const result =
          await apiRequest(
            "api/bookmarks/toggle/",
            {
              method: "POST",
              data: {
                type: "share",
                share_id: share.id,
              },
            }
          );

        setBookmarked(
          result.bookmarked
        );
      } catch (err) {
        setBookmarked(
          previousState
        );

        console.error(
          "Bookmark failed:",
          err
        );
      }
    };

  const onCommentsCountChange =
    (count: number) => {
      setShare((prev: any) =>
        prev
          ? {
              ...prev,
              post: {
                ...prev.post,
                comments_count:
                  count,
              },
            }
          : prev
      );
    };

  if (!share) {
    return (
      <View className="flex-1 bg-white px-4 pt-10 dark:bg-gray-950">
        <Skeleton />
      </View>
    );
  }

  const post = share.post;
  const community =
    share.community;

  return (
    <View className="flex-1 bg-white dark:bg-gray-950">
      <ScrollView
        className="flex-1"
        contentContainerStyle={{
          paddingBottom: 110,
        }}
        showsVerticalScrollIndicator={false}
      >
        <View className="w-full max-w-3xl self-center">
          {/* SHARE HEADER */}

          <View className="flex-row items-center px-4 py-3">
            <Share2
              size={16}
              color="#6b7280"
            />

            <Text className="ml-2 flex-1 font-medium text-gray-500">
              {share.user.username}
              {" shared to "}
              {community?.name ??
                "Community"}
            </Text>

            <View className="flex-row items-center">
              <AlarmClock
                size={15}
                color="#6b7280"
              />

              <Text className="ml-1 text-sm text-gray-500">
                {timeAgo(
                  share.created_at
                )}
              </Text>
            </View>
          </View>

          {/* SHARE TEXT */}

          {share.share_text ? (
            <View className="mb-4 px-4">
              <LinkifiedText
                text={
                  share.share_text
                }
                className="text-gray-800 dark:text-gray-200"
              />
            </View>
          ) : null}

          {/* ORIGINAL POST */}

          <View className="px-4">
            {/* HEADER */}

            <View className="mb-6 flex-row items-center">
              <Avatar
                username={
                  post.user.username
                }
                avatarUrl={
                  post.user.avatar
                }
                size={12}
              />

              <View className="ml-3 flex-1">
                <Text className="font-bold text-gray-700 dark:text-gray-100">
                  {post.user.username}
                </Text>

                {post.community_name ? (
                  <Text className="mt-1 text-sm text-gray-500">
                    in{" "}
                    {
                      post.community_name
                    }
                  </Text>
                ) : null}
              </View>
            </View>

            {/* CAPTION */}

            {post.caption ? (
              <View className="mb-2">
                <LinkifiedText
                  text={post.caption}
                  className="text-gray-600 dark:text-gray-300"
                />
              </View>
            ) : null}

            {/* MEDIA */}

            {post.media_files
                ?.length > 0 ? (
              <View>
                {post.media_files.map(
                  (
                    media: any,
                    index: number
                  ) => (
                    <View
                      key={index}
                      className="mb-4 overflow-hidden rounded-2xl bg-gray-200 dark:bg-gray-700"
                    >
                      {media.media_type ===
                      "image" ? (
                        <Image
                          source={{
                            uri: media.file_url,
                          }}
                          resizeMode="cover"
                          className="w-full"
                          style={{
                            aspectRatio:
                              1,
                          }}
                        />
                      ) : (
                        <MediaVideo
                          uri={
                            media.file_url
                          }
                        />
                      )}
                    </View>
                  )
                )}
              </View>
            ) : null}

            {/* ACTIONS */}

            <View className="my-6 flex-row items-center">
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
                  fill={
                    liked
                      ? "#2563eb"
                      : "none"
                  }
                />

                {likes > 0 ? (
                  <Text
                    className={`ml-1 text-xs font-medium ${
                      liked
                        ? "text-blue-600"
                        : "text-gray-500"
                    }`}
                  >
                    {likes}
                  </Text>
                ) : null}
              </Pressable>

              <Pressable className="mr-6 flex-row items-center active:opacity-70">
                <MessageCircle
                  size={17}
                  color="#6b7280"
                />

                {post.comments_count >
                0 ? (
                  <Text className="ml-1 text-xs font-medium text-gray-500">
                    {
                      post.comments_count
                    }
                  </Text>
                ) : null}
              </Pressable>

              <View className="mr-6">
                <ShareButton
                  post={post}
                  sharesCount={
                    post.shares_count ??
                    0
                  }
                  onOpen={(post) =>
                    showShare(post)
                  }
                />
              </View>

              <Pressable
                onPress={
                  handleBookmark
                }
                accessibilityLabel={
                  bookmarked
                    ? "Remove bookmark"
                    : "Bookmark post"
                }
                className="active:opacity-70"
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
                      : "none"
                  }
                />
              </Pressable>

              {post.views_count !==
              undefined ? (
                <View className="ml-auto flex-row items-center">
                  <ChartNoAxesColumn
                    size={17}
                    color="#9ca3af"
                  />

                  <Text className="ml-1 text-xs text-gray-400">
                    {
                      post.views_count
                    }
                  </Text>
                </View>
              ) : null}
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
              setComments={
                setComments
              }
            />
          </View>
        </View>
      </ScrollView>

      {/* COMMENT INPUT */}

      <View className="absolute bottom-0 left-0 right-0 z-50 border-t border-gray-200 bg-white dark:border-gray-800 dark:bg-gray-900">
        <View className="w-full max-w-3xl self-center p-3">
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
            onNewComment={(
              newComment
            ) => {
              setComments((prev) => {
                const exists =
                  prev.some(
                    (comment) =>
                      Number(
                        comment.id
                      ) ===
                      Number(
                        newComment.id
                      )
                  );

                if (exists)
                  return prev;

                if (
                  !newComment.parent
                ) {
                  return [
                    newComment,
                    ...prev,
                  ];
                }

                const addReply = (
                  list: any[]
                ): any[] =>
                  list.map(
                    (comment) => {
                      if (
                        Number(
                          comment.id
                        ) ===
                        Number(
                          newComment.root_parent_id
                        )
                      ) {
                        return {
                          ...comment,
                          replies: [
                            ...(comment.replies ??
                              []),
                            newComment,
                          ],
                        };
                      }

                      return {
                        ...comment,
                        replies:
                          comment.replies
                            ? addReply(
                                comment.replies
                              )
                            : [],
                      };
                    }
                  );

                return addReply(prev);
              });
            }}
          />
        </View>
      </View>
    </View>
  );
}