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
import { normalizeImageUri } from "@/utils/normalizeImageUri";

import {
  registerView,
  completeView,
  cancelView,
} from "@/lib/useViewTracker";
import {
  useLocalSearchParams,
} from "expo-router";

import {
  useVideoPlayer,
  VideoView,
} from "expo-video";

import Skeleton from "@/components/Skeleton";
import Avatar from "@/components/Avatar";

import {
  AlarmClock,
  ThumbsUp,
  ChartNoAxesColumn,
  Bookmark,
  MessageCircle,
} from "lucide-react-native";

import CommentList from "@/components/CommentList";
import CommentInput from "@/components/CommentInput";

import ShareButton from "@/components/share/ShareButton";
import {
  useShareSheet,
} from "@/components/share/ShareContext";

import {
  usePostSocket,
} from "@/hooks/usePostSocket";

import { apiRequest } from "@/utils/api";
import { timeAgo } from "@/utils/timeAgo";

type User = {
  id: number;
  username: string;
  avatar?: string;
};

type MediaFile = {
  file_url: string;
  thumbnail_url?: string;
  media_type: "image" | "video";
};

type Post = {
  id: number;
  user: User;
  caption?: string;
  content_file?: string;
  media_files: MediaFile[];
  community_name?: string;
  created_at: string;
  updated_at?: string;
  is_edited?: boolean;
  likes_count: number;
  shares_count?: number;
  comments_count: number;
  liked_by_user: boolean;
  views_count?: number;
  is_bookmarked: boolean;
  content_type: "post" | "short_video" | string;
};

function VideoMedia({
  mediaUri,
  startTime,
}: {
  mediaUri: string;
  startTime: number;
}) {
  const player = useVideoPlayer(
    mediaUri,
    (player) => {
      player.loop = false;
      player.muted = false;

      if (startTime > 0) {
        player.currentTime = startTime;
      }

      player.play();
    }
  );

  return (
    <View className="w-full overflow-hidden rounded-xl bg-gray-200 dark:bg-gray-700">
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

function CaptionText({
  caption,
}: {
  caption: string;
}) {
  const parts = caption.split(
    /(https?:\/\/[^\s]+)/g
  );

  return (
    <Text className="mb-2 text-base leading-6 text-gray-600 dark:text-gray-300">
      {parts.map((part, index) => {
        const isUrl =
          /^https?:\/\//i.test(part);

        if (!isUrl) {
          return (
            <Text key={index}>
              {part}
            </Text>
          );
        }

        return (
          <Text
            key={index}
            className="text-indigo-600"
            onPress={() => {
              void Linking.openURL(part);
            }}
          >
            {part}
          </Text>
        );
      })}
    </Text>
  );
}

export default function PostPage() {
  const params =
    useLocalSearchParams<{
      id?: string | string[];
      t?: string | string[];
    }>();

  const rawPostId = Array.isArray(params.id)
    ? params.id[0]
    : params.id;

  const rawStartTime = Array.isArray(params.t)
    ? params.t[0]
    : params.t;

  const startTime =
    Number(rawStartTime) || 0;

  const postId = Number(rawPostId);

  const [post, setPost] =
    useState<Post | null>(null);

  const [bookmarked, setBookmarked] =
    useState(false);

  const { showShare } =
    useShareSheet();

  const [newComment, setNewComment] =
    useState("");

  const [comments, setComments] =
    useState<any[]>([]);

  const [
    openCommentsPostId,
    setOpenCommentsPostId,
  ] = useState<number | null>(null);

  const [currentUser, setCurrentUser] =
    useState<User | null>(null);

  const [liked, setLiked] =
    useState(false);

  const [posts, setPosts] =
    useState<Post[]>([]);

  const [likes, setLikes] =
    useState(0);

  const [loading, setLoading] =
    useState(true);

  const [replyTarget, setReplyTarget] =
    useState<{
      id: number | null;
      type:
        | "comment"
        | "reply"
        | null;
      username?: string;
    }>({
      id: null,
      type: null,
    });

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

  const fetchCurrentUser =
    async () => {
      try {
        const user =
          await apiRequest(
            "api/users/me/"
          );

        setCurrentUser(user);
      } catch {
        setCurrentUser(null);
      }
    };

  usePostSocket({
    postId,

    onStats: (data) => {
      setPost((prev) =>
        prev
          ? {
              ...prev,
              likes_count:
                data.likes_count,
              comments_count:
                data.comments_count,
              shares_count:
                data.shares_count,
              views_count:
                data.views_count,
            }
          : prev
      );

      setLikes(
        data.likes_count
      );
    },

    onNewComment: (data) => {
      setPost((prev) =>
        prev
          ? {
              ...prev,
              comments_count:
                data.comments_count,
            }
          : prev
      );

      const newComment =
        data.comment;

      if (!newComment) {
        return;
      }

      setComments((prev) => {
        const alreadyExists =
          prev.some(
            (comment) =>
              Number(comment.id) ===
              Number(newComment.id)
          );

        if (alreadyExists) {
          return prev;
        }

        if (!newComment.parent) {
          return [
            newComment,
            ...prev,
          ];
        }

        const addReply = (
          list: any[]
        ): any[] => {
          return list.map(
            (comment) => {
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
                replies:
                  comment.replies
                    ? addReply(
                        comment.replies
                      )
                    : [],
              };
            }
          );
        };

        return addReply(prev);
      });
    },

    onCommentDeleted: (data) => {
      setPost((prev) =>
        prev
          ? {
              ...prev,
              comments_count:
                data.comments_count,
            }
          : prev
      );

      const deletedCommentId =
        Number(
          data.comment_id
        );

      if (!deletedCommentId) {
        return;
      }

      const removeComment = (
        list: any[]
      ): any[] => {
        return list
          .filter(
            (comment) =>
              Number(comment.id) !==
              deletedCommentId
          )
          .map((comment) => ({
            ...comment,
            replies:
              comment.replies
                ? removeComment(
                    comment.replies
                  )
                : [],
          }));
      };

      setComments((prev) =>
        removeComment(prev)
      );
    },

    onCommentUpdated: (data) => {
      const updatedComment =
        data.comment;

      if (!updatedComment) {
        return;
      }

      const updateComment = (
        list: any[]
      ): any[] => {
        return list.map(
          (comment) => {
            if (
              Number(comment.id) ===
              Number(
                updatedComment.id
              )
            ) {
              return {
                ...comment,
                ...updatedComment,
              };
            }

            return {
              ...comment,
              replies:
                comment.replies
                  ? updateComment(
                      comment.replies
                    )
                  : [],
            };
          }
        );
      };

      setComments((prev) =>
        updateComment(prev)
      );
    },
  });

  useEffect(() => {
    if (!post?.id) return;
  
    const currentPostId = post.id;
  
    // Prevent duplicate requests and respect the view cooldown.
    if (!registerView(currentPostId)) return;
  
    let cancelled = false;
  
    const recordView = async () => {
      try {
        const response = await apiRequest(
          `api/post/${currentPostId}/view/`,
          {
            method: "POST",
          }
        );
  
        completeView(currentPostId);
  
        if (cancelled) return;
  
        setPost((prev) =>
          prev
            ? {
                ...prev,
                views_count:
                  typeof response?.views_count === "number"
                    ? response.views_count
                    : (prev.views_count ?? 0) + 1,
              }
            : prev
        );
      } catch (error) {
        cancelView(currentPostId);
  
        console.error(
          "Failed to record post view:",
          error
        );
      }
    };
  
    void recordView();
  
    return () => {
      cancelled = true;
    };
  }, [post?.id]);

  const fetchPost = async () => {
    if (!postId) {
      return;
    }

    try {
      setLoading(true);

      const data =
        await apiRequest(
          `api/post/${postId}/`
        );

      setPost(data);

      setLikes(
        data.likes_count
      );

      setLiked(
        data.liked_by_user
      );

      setBookmarked(
        data.is_bookmarked ??
          false
      );
    } catch (err) {
      console.error(err);

      Alert.alert(
        "Unable to load post",
        "We couldn't load this post."
      );
    } finally {
      setLoading(false);
    }
  };

  const handleLike = async () => {
    if (!post) {
      return;
    }

    try {
      const result =
        await apiRequest(
          `api/likes/${post.id}/toggle/`,
          {
            method: "POST",
          }
        );

      setLiked(result.liked);

      setLikes(
        result.likes_count
      );

      setPost((prev) =>
        prev
          ? {
              ...prev,
              liked_by_user:
                result.liked,
              likes_count:
                result.likes_count,
            }
          : prev
      );
    } catch (error) {
      console.error(
        "Failed to toggle like:",
        error
      );
    }
  };

  const handleBookmark =
    async () => {
      if (!post) {
        return;
      }

      try {
        const result =
          await apiRequest(
            `api/bookmarks/toggle/`,
            {
              method: "POST",
              data: {
                type:
                  post.content_type ===
                  "short_video"
                    ? "reel"
                    : "post",
                post_id: post.id,
              },
            }
          );

        setBookmarked(
          result.bookmarked
        );

        setPost((prev) =>
          prev
            ? {
                ...prev,
                is_bookmarked:
                  result.bookmarked,
              }
            : prev
        );
      } catch (error) {
        console.error(
          "Failed to toggle bookmark:",
          error
        );

        Alert.alert(
          "Bookmark failed",
          "Failed to update bookmark."
        );
      }
    };

  useEffect(() => {
    void fetchPost();
    void fetchCurrentUser();
  }, []);

  const onCommentsCountChange =
    (count: number) => {
      setPost((prev) =>
        prev
          ? {
              ...prev,
              comments_count:
                count,
            }
          : prev
      );
    };

  const PostHeader = () => {
    if (!post) {
      return null;
    }

    return (
      <View className="mb-8 mt-6 flex-row items-center">
        <Avatar
          username={
            post.user.username
          }
          avatarUrl={
            post.user.avatar
          }
          size={40}
        />

        <View className="ml-3 flex-1">
          <Text className="font-bold text-gray-700 dark:text-gray-100">
            {post.user.username}
          </Text>

          {post.community_name && (
            <Text className="mt-0.5 text-sm text-gray-500 dark:text-gray-400">
              in {post.community_name}
            </Text>
          )}
        </View>

        <View className="flex-row items-center">
          <AlarmClock
            size={15}
            color="#6b7280"
          />

          <Text className="ml-1 text-xs text-gray-600 dark:text-gray-400">
            {post.is_edited
              ? `Edited • ${timeAgo(
                  post.updated_at ??
                    post.created_at
                )}`
              : timeAgo(
                  post.created_at
                )}
          </Text>
        </View>
      </View>
    );
  };

  const PostMedia = () => {
    if (!post) {
      return null;
    }
  
    if (
      !Array.isArray(post.media_files) ||
      post.media_files.length === 0
    ) {
      return null;
    }
  
    return (
      <View className="gap-4">
        {post.media_files.map((media, index) => {
          if (!media || typeof media !== "object") {
            return null;
          }
  
          const fileUri = normalizeImageUri(
            media.file_url
          );
  
          const thumbnailUri = normalizeImageUri(
            media.thumbnail_url
          );
  
          const isVideo =
            media.media_type === "video";
  
          // VIDEO
          if (isVideo) {
            if (!fileUri) {
              return (
                <View
                  key={index}
                  className="w-full aspect-video items-center justify-center rounded-xl bg-gray-200 dark:bg-gray-700"
                >
                  <Text className="text-sm text-gray-500">
                    Video unavailable
                  </Text>
                </View>
              );
            }
  
            return (
              <View
                key={index}
                className="w-full overflow-hidden rounded-xl bg-gray-200 dark:bg-gray-700"
              >
                <VideoMedia
                  mediaUri={fileUri}
                  startTime={startTime}
                />
              </View>
            );
          }
  
          // IMAGE
          const imageUri = fileUri || thumbnailUri;
  
          if (!imageUri) {
            return (
              <View
                key={index}
                className="w-full aspect-square items-center justify-center rounded-xl bg-gray-200 dark:bg-gray-700"
              >
                <Text className="text-sm text-gray-500">
                  Image unavailable
                </Text>
              </View>
            );
          }
  
          return (
            <View
              key={index}
              className="w-full overflow-hidden rounded-xl bg-gray-200 dark:bg-gray-700"
            >
              <Image
                source={{ uri: imageUri }}
                resizeMode="cover"
                accessibilityLabel="Post media"
                style={{
                  width: "100%",
                  aspectRatio: 1,
                }}
              />
            </View>
          );
        })}
      </View>
    );
  };

  const PostActions = () => {
    if (!post) {
      return null;
    }

    return (
      <View className="my-6 flex-row items-center">
        {/* LIKE */}
        <Pressable
          onPress={
            handleLike
          }
          className="mr-5 flex-row items-center active:opacity-60"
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
                : "transparent"
            }
          />

          {likes > 0 && (
            <Text
              className={[
                "ml-1 text-xs font-medium",
                liked
                  ? "text-blue-600"
                  : "text-gray-500",
              ].join(" ")}
            >
              {likes}
            </Text>
          )}
        </Pressable>

        {/* COMMENTS */}
        <Pressable
          onPress={() =>
            setOpenCommentsPostId(
              post.id
            )
          }
          className="mr-5 flex-row items-center active:opacity-60"
        >
          <MessageCircle
            size={17}
            color="#6b7280"
          />

          {post.comments_count >
            0 && (
            <Text className="ml-1 text-xs font-medium text-gray-500">
              {post.comments_count}
            </Text>
          )}
        </Pressable>

        {/* SHARE */}
        <ShareButton
          post={post}
          sharesCount={
            post.shares_count ?? 0
          }
          onOpen={(post) =>
            showShare(post)
          }
        />

        {/* BOOKMARK */}
        <Pressable
          onPress={
            handleBookmark
          }
          accessibilityLabel={
            bookmarked
              ? "Remove bookmark"
              : "Bookmark post"
          }
          className="ml-5 active:opacity-60"
        >
          <Bookmark
            size={18}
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

            {post.views_count >
              0 && (
              <Text className="ml-1 text-xs text-gray-400">
                {post.views_count}
              </Text>
            )}
          </View>
        )}
      </View>
    );
  };

  if (loading && !post) {
    return (
      <View className="flex-1 bg-white px-4 pt-6 dark:bg-gray-950">
        <Skeleton />
      </View>
    );
  }

  if (!post) {
    return (
      <View className="flex-1 items-center justify-center bg-white px-6 dark:bg-gray-950">
        <Text className="text-center text-base text-gray-500 dark:text-gray-400">
          This post could not be found.
        </Text>
      </View>
    );
  }

  return (
    <View className="flex-1 bg-white dark:bg-gray-900">
      <ScrollView
        className="flex-1"
        contentContainerStyle={{
          paddingHorizontal: 16,
          paddingBottom: 120,
        }}
        showsVerticalScrollIndicator={
          false
        }
      >
        <PostHeader />

        {/* CAPTION */}
        {post.caption && (
          <CaptionText
            caption={post.caption}
          />
        )}

        {/* MEDIA */}
        <PostMedia />

        {/* ACTIONS */}
        <PostActions />

        {/* COMMENTS */}
        <CommentList
          user={currentUser}
          postId={postId}
          setReplyTarget={
            setReplyTarget
          }
          onCommentsCountChange={
            onCommentsCountChange
          }
          comments={comments}
          setComments={
            setComments
          }
        />
      </ScrollView>

      {/* FIXED COMMENT INPUT */}
      <View className="absolute bottom-0 left-0 right-0 z-50 border-t border-gray-200 bg-white dark:border-gray-800 dark:bg-gray-900">
        <View className="px-3 py-3">
          <CommentInput
            user={currentUser}
            postId={postId}
            replyTarget={
              replyTarget
            }
            onClearReply={() =>
              setReplyTarget({
                id: null,
                type: null,
              })
            }
            onCommentsCountChange={
              onCommentsCountChange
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
              setComments(
                (prev) => {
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

                  if (exists) {
                    return prev;
                  }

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

                  return addReply(
                    prev
                  );
                }
              );
            }}
          />
        </View>
      </View>
    </View>
  );
}