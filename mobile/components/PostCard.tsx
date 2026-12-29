import React, {
  memo,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from "react";
import { normalizeImageUri } from "@/utils/normalizeImageUri";

import {
  Alert,
  Image,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  useColorScheme,
  View,
} from "react-native";

import { useVideoPlayer, VideoView } from "expo-video";
import {
  AlarmClock,
  Bookmark,
  ChartNoAxesColumn,
  Edit,
  MessageCircle,
  MoreHorizontal,
  Play,
  Trash2,
  ThumbsUp,
} from "lucide-react-native";

import { useNavigation } from "@/utils/useNavigation";

import { apiRequest } from "@/utils/api";
import { starCreator } from "@/lib/api";

import { UserContext } from "@/components/UserContext";

import { timeAgo } from "@/utils/timeAgo";
import { formatCount } from "@/utils/formatCount";

import { removePostsByUser, removeReelsByUser } from "@/lib/feedDb";

import RepostActions from "@/components/repost/RepostActions";
import ShareButton from "@/components/share/ShareButton";
import { useShareSheet } from "@/components/share/ShareContext";

import CommentsModal from "@/components/CommentsModal";
import MediaViewer from "@/components/media/MediaViewer";

import { useSmartPostView } from "@/lib/useSmartPostView";

type CardContext =
  | "feed"
  | "profile"
  | "community"
  | "search";

type MediaFile = {
  file_url?: string | string[] | null;
  thumbnail_url?: string | string[] | null;
  media_type: "image" | "video";
};

export type PostCardData = {
  id: number;

  user: {
    id: number;
    username: string;
    avatar?: string | null;
    has_creator_premium?: boolean;
  };

  community_name?: string;
  caption?: string | null;

  media_files: MediaFile[];

  content_type: string;

  likes_count: number;
  comments_count: number;
  views_count: number;
  shares_count?: number;

  is_liked?: boolean;
  liked_by_user?: boolean;

  community_id?: number;
  community_joined?: boolean;
  community_requested?: boolean;
  community_invited?: boolean;

  profile_pinned?: boolean;
  community_pinned?: boolean;

  has_reposted?: boolean;
  is_edited?: boolean;
  updated_at?: string;

  created_at: string;

  is_starred_by_user?: boolean;
  is_bookmarked?: boolean;

  [key: string]: any;
};

type PostCardProps = {
  post: PostCardData;

  setPosts?: React.Dispatch<React.SetStateAction<any[]>>;

  updateFeedPost?: (
    postId: number,
    updates: Partial<any>
  ) => Promise<void>;

  removeFeedPost?: (postId: number) => Promise<void>;

  starredUserIds?: Set<number>;

  setStarredUsers?: React.Dispatch<
    React.SetStateAction<Set<number>>
  >;

  user?: any;
  community?: any;
  onViewed?: (views: number) => void;
  isVisible?: boolean;

  hideCommunityName?: boolean;
  hideStarButton?: boolean;
  showJoinButton?: boolean;

  isMyProfile?: boolean;
  context?: CardContext;

  canEdit?: boolean;
  canDelete?: boolean;
  canRepost?: boolean;
  canReport?: boolean;

  onApprove?: (id: number) => void;
  onReject?: (id: number) => void;

  isRepostContext?: boolean;
  isShareContext?: boolean;
  isPending?: boolean;

  repostId?: number;
  shareId?: number;
  repostOwnerId?: number;
  shareOwnerId?: number;

  shouldHideStar?: boolean;

  canBulkSelect?: boolean;
  isSelected?: boolean;

  setSelectMode?: (value: boolean) => void;
  onLongPress?: () => void;
  onSelect?: (id: number) => void;

  handlePostAction?: (
    action: string,
    postId: number
  ) => void;

  onDelete?: (id: number) => void;
  onBookmarkRemoved?: (postId: number) => void;

  currentUser?: any;
  videoRef?: any;

  isPinnedDraggable?: boolean;

  onToggleProfilePin?: (postId: number) => void;
  onToggleCommunityPin?: (postId: number) => void;

  mutedUserIds?: Set<number>;
  blockedUserIds?: Set<number>;

  setMutedUserIds?: React.Dispatch<
    React.SetStateAction<Set<number>>
  >;

  setBlockedUserIds?: React.Dispatch<
    React.SetStateAction<Set<number>>
  >;

  showManageButtons?: boolean;
  canPin?: boolean;
  isEmbedded?: boolean;
  showPinnedLabel?: boolean;
};

function PostCard({
  post,
  onViewed,
  isVisible = false,

  setPosts,
  updateFeedPost,
  removeFeedPost,

  starredUserIds,
  setStarredUsers,

  hideCommunityName = false,
  hideStarButton = false,

  showJoinButton = false,

  isMyProfile,

  context = "feed",

  canEdit,
  canDelete,
  canRepost,
  canReport,

  onApprove,
  onReject,

  isRepostContext,
  isShareContext,

  isPending = false,

  repostId,
  shareId,

  canBulkSelect,
  isSelected,

  setSelectMode,
  onLongPress,
  onSelect,

  handlePostAction,

  onDelete,

  onBookmarkRemoved,

  isPinnedDraggable,

  onToggleProfilePin,
  onToggleCommunityPin,

  showManageButtons = false,

  canPin,

  isEmbedded = false,

  showPinnedLabel = true,
}: PostCardProps) {
  const {
    push,
  } = useNavigation();

  const colorScheme = useColorScheme();

  const isDark =
    colorScheme === "dark";

  const {
    user: currentUser,
    addBlockedUser,
    mutedUserIds,
    blockedUserIds,
    removeMutedUser,
  } = useContext(UserContext)!;

  const { showShare } =
    useShareSheet();

  const [liked, setLiked] =
    useState(
      !!post.is_liked ||
      !!post.liked_by_user
    );
  
  const isCreatorPremium =
  post?.user?.has_creator_premium === true;

  const [likes, setLikes] =
    useState(
      post.likes_count || 0
    );

  const [bookmarked, setBookmarked] =
    useState(
      !!post.is_bookmarked
    );

  const [commentsCount, setCommentsCount] =
    useState(
      post.comments_count || 0
    );

  const [viewsCount, setViewsCount] =
    useState(
      post.views_count || 0
    );

  const [sharesCount, setSharesCount] =
    useState(
      post.shares_count || 0
    );

  const [menuOpen, setMenuOpen] =
    useState(false);

  const [reportOpen, setReportOpen] =
    useState(false);

  const [viewerOpen, setViewerOpen] =
    useState(false);

  const [startIndex, setStartIndex] =
    useState(0);

  const [reportReason, setReportReason] =
    useState("");

  const [reportDetails, setReportDetails] =
    useState("");

  const [joinStatus, setJoinStatus] =
    useState<
      "none" |
      "joined" |
      "requested" |
      "invited"
    >("none");

  const postRef =
    useRef<View>(null);

  const isPostOwner =
    Number(currentUser?.id) ===
    Number(post?.user?.id);

  const isMuted =
    mutedUserIds?.has(
      post.user.id
    ) ?? false;

  const isBlocked =
    blockedUserIds?.has(
      post.user.id
    ) ?? false;

  const isStarred =
    starredUserIds?.has(
      post.user.id
    ) ||
    post.is_starred_by_user;

  const isLikedByUser =
    liked;

  const isSearch =
    context === "search";

  const shouldHideStar =
    hideStarButton ||
    isMyProfile ||
    isRepostContext ||
    isPostOwner;

  const videoRefs =
    useRef<
      Array<React.ElementRef<typeof VideoView> | null>
    >([]);

  useEffect(() => {
    setLiked(
      !!post.is_liked ||
      !!post.liked_by_user
    );

    setLikes(
      post.likes_count || 0
    );

    setBookmarked(
      !!post.is_bookmarked
    );

    setCommentsCount(
      post.comments_count || 0
    );

    setViewsCount(
      post.views_count || 0
    );

    setSharesCount(
      post.shares_count || 0
    );
  }, [
    post.id,
    post.is_liked,
    post.liked_by_user,
    post.likes_count,
    post.is_bookmarked,
    post.comments_count,
    post.views_count,
    post.shares_count,
  ]);

  const updatePostState = useCallback(
    (updates: Partial<PostCardData>) => {
      setPosts?.((prev) =>
        prev.map((p) =>
          p.id === post.id
            ? {
                ...p,
                ...updates,
              }
            : p
        )
      );
    },
    [post.id, setPosts]
  );
  
  const handlePostViewed = useCallback(
    (views: number) => {
      setViewsCount(views);
  
      updatePostState({
        views_count: views,
      });
  
      onViewed?.(views);
    },
    [updatePostState, onViewed]
  );
  
  useSmartPostView({
    post,
    ref: postRef,
    isVisible,
    onViewed: handlePostViewed,
  });

  const handleJoin = async () => {
    if (
      typeof post.community_id !==
      "number"
    ) {
      return;
    }

    try {
      const res =
        await apiRequest(
          `api/communities/${post.community_id}/join/`,
          {
            method: "POST",
          }
        );

      if (
        res.status === "joined" ||
        res.status ===
          "already_joined"
      ) {
        setJoinStatus("joined");

        updatePostState({
          community_joined: true,
        });

        await updateFeedPost?.(
          post.id,
          {
            community_joined: true,
          }
        );
      }

      else if (
        res.status === "requested" ||
        res.status ===
          "already_requested"
      ) {
        setJoinStatus("requested");

        updatePostState({
          community_joined: false,
        });

        await updateFeedPost?.(
          post.id,
          {
            community_joined: false,
          }
        );
      }

      else if (
        res.status === "invited" ||
        res.status ===
          "already_invited"
      ) {
        setJoinStatus("invited");

        updatePostState({
          community_joined: true,
        });

        await updateFeedPost?.(
          post.id,
          {
            community_joined: true,
          }
        );
      }
    } catch (error) {
      console.error(
        "Join community error:",
        error
      );

      Alert.alert(
        "Error",
        "Failed to join community."
      );
    }
  };

  const handleStar = async () => {
    const creatorId =
      post?.user?.id;

    if (
      !creatorId ||
      !setStarredUsers
    ) {
      return;
    }

    const previous =
      new Set(
        starredUserIds
      );

    setStarredUsers(
      (prev) => {
        const next =
          new Set(prev);

        if (
          next.has(creatorId)
        ) {
          next.delete(
            creatorId
          );
        } else {
          next.add(
            creatorId
          );
        }

        return next;
      }
    );

    setPosts?.((prev) =>
      prev.map((p) =>
        Number(
          p.user?.id
        ) ===
        Number(creatorId)
          ? {
              ...p,
              is_starred_by_user:
                true,
            }
          : p
      )
    );

    await updateFeedPost?.(
      post.id,
      {
        is_starred_by_user:
          true,
      }
    );

    try {
      const res =
        await starCreator(
          creatorId
        );

      setStarredUsers(
        (prev) => {
          const next =
            new Set(prev);

          if (
            res.starred
          ) {
            next.add(
              creatorId
            );
          } else {
            next.delete(
              creatorId
            );
          }

          return next;
        }
      );

      setPosts?.((prev) =>
        prev.map((p) =>
          Number(
            p.user?.id
          ) ===
          Number(creatorId)
            ? {
                ...p,
                is_starred_by_user:
                  res.starred,
              }
            : p
        )
      );

      await updateFeedPost?.(
        post.id,
        {
          is_starred_by_user:
            res.starred,
        }
      );
    } catch (error) {
      console.error(
        "Star creator error:",
        error
      );

      setStarredUsers(
        previous
      );

      setPosts?.((prev) =>
        prev.map((p) =>
          Number(
            p.user?.id
          ) ===
          Number(creatorId)
            ? {
                ...p,
                is_starred_by_user:
                  previous.has(
                    creatorId
                  ),
              }
            : p
        )
      );
    }
  };

  const isSameBookmarkTarget =
    (p: any) => {
      if (
        isRepostContext &&
        repostId
      ) {
        return (
          p.repost_id ===
          repostId
        );
      }

      if (
        isShareContext &&
        shareId
      ) {
        return (
          p.share_id ===
          shareId
        );
      }

      return (
        !p.repost_id &&
        !p.share_id &&
        p.id === post.id
      );
    };

  const handleBookmark =
    async () => {
      const previousBookmarked =
        bookmarked;

      let bookmarkPayload:
        Record<string, any>;

      if (
        isRepostContext &&
        repostId
      ) {
        bookmarkPayload = {
          type: "repost",
          repost_id:
            repostId,
        };
      }

      else if (
        isShareContext &&
        shareId
      ) {
        bookmarkPayload = {
          type: "share",
          share_id:
            shareId,
        };
      }

      else {
        bookmarkPayload = {
          type:
            post.content_type ===
            "short_video"
              ? "reel"
              : "post",

          post_id:
            post.id,
        };
      }

      const nextOptimistic =
        !previousBookmarked;

      setBookmarked(
        nextOptimistic
      );

      setPosts?.((prev) =>
        prev.map((p) =>
          isSameBookmarkTarget(
            p
          )
            ? {
                ...p,
                is_bookmarked:
                  nextOptimistic,
              }
            : p
        )
      );

      await updateFeedPost?.(
        post.id,
        {
          is_bookmarked:
            nextOptimistic,
        }
      );

      try {
        const result =
          await apiRequest(
            `api/bookmarks/toggle/`,
            {
              method: "POST",
              data:
                bookmarkPayload,
            }
          );

        const nextBookmarked =
          !!result.bookmarked;

        setBookmarked(
          nextBookmarked
        );

        setPosts?.(
          (prev) =>
            prev.map((p) =>
              isSameBookmarkTarget(
                p
              )
                ? {
                    ...p,
                    is_bookmarked:
                      nextBookmarked,
                  }
                : p
            )
        );

        await updateFeedPost?.(
          post.id,
          {
            is_bookmarked:
              nextBookmarked,
          }
        );

        if (
          !nextBookmarked
        ) {
          onBookmarkRemoved?.(
            post.id
          );
        }
      } catch (error) {
        console.error(
          "Bookmark error:",
          error
        );

        setBookmarked(
          previousBookmarked
        );

        setPosts?.(
          (prev) =>
            prev.map((p) =>
              isSameBookmarkTarget(
                p
              )
                ? {
                    ...p,
                    is_bookmarked:
                      previousBookmarked,
                  }
                : p
            )
        );

        await updateFeedPost?.(
          post.id,
          {
            is_bookmarked:
              previousBookmarked,
          }
        );

        Alert.alert(
          "Error",
          "Failed to update bookmark."
        );
      }
    };

  const handleLike = async () => {
    const previousLiked =
      liked;

    const previousLikes =
      likes;

    const optimisticLiked =
      !previousLiked;

    const optimisticLikes =
      optimisticLiked
        ? previousLikes + 1
        : Math.max(
            0,
            previousLikes - 1
          );

    setLiked(
      optimisticLiked
    );

    setLikes(
      optimisticLikes
    );

    updatePostState({
      liked_by_user:
        optimisticLiked,

      is_liked:
        optimisticLiked,

      likes_count:
        optimisticLikes,
    });

    await updateFeedPost?.(
      post.id,
      {
        liked_by_user:
          optimisticLiked,

        is_liked:
          optimisticLiked,

        likes_count:
          optimisticLikes,
      }
    );

    try {
      const result =
        await apiRequest(
          `api/likes/${post.id}/toggle/`,
          {
            method: "POST",
          }
        );

      setLiked(
        !!result.liked
      );

      setLikes(
        result.likes_count
      );

      updatePostState({
        liked_by_user:
          result.liked,

        is_liked:
          result.liked,

        likes_count:
          result.likes_count,
      });

      await updateFeedPost?.(
        post.id,
        {
          liked_by_user:
            result.liked,

          is_liked:
            result.liked,

          likes_count:
            result.likes_count,
        }
      );
    } catch (error) {
      console.error(
        "Like error:",
        error
      );

      /*
       * Rollback to the state
       * BEFORE the tap.
       */

      setLiked(
        previousLiked
      );

      setLikes(
        previousLikes
      );

      updatePostState({
        liked_by_user:
          previousLiked,

        is_liked:
          previousLiked,

        likes_count:
          previousLikes,
      });

      await updateFeedPost?.(
        post.id,
        {
          liked_by_user:
            previousLiked,

          is_liked:
            previousLiked,

          likes_count:
            previousLikes,
        }
      );

      Alert.alert(
        "Error",
        "Failed to update like."
      );
    }
  };

  const performDelete =
    async () => {
      try {
        await apiRequest(
          `api/post/${post.id}/`,
          {
            method: "DELETE",
          }
        );

        onDelete?.(
          post.id
        );

        setPosts?.(
          (prev) =>
            prev.filter(
              (p) =>
                p.id !==
                post.id
            )
        );

        await removeFeedPost?.(
          post.id
        );

        Alert.alert(
          "Deleted",
          "Post deleted."
        );
      } catch (error) {
        console.error(
          "Delete error:",
          error
        );

        Alert.alert(
          "Error",
          "Failed to delete post."
        );
      }
    };

  const handleDelete =
    () => {
      Alert.alert(
        "Delete post?",
        "This action cannot be undone.",
        [
          {
            text: "Cancel",
            style: "cancel",
          },
          {
            text: "Delete",
            style: "destructive",
            onPress:
              performDelete,
          },
        ]
      );
    };

  const handleMute = async () => {
    const userId =
      post.user.id;

    try {
      await apiRequest(
        `api/users/mute/${userId}/`,
        {
          method: "POST",
        }
      );

      setPosts?.(
        (prev) =>
          prev.filter(
            (p) =>
              Number(
                p.user?.id
              ) !==
              Number(userId)
          )
      );

      await removePostsByUser(
        userId
      );

      await removeReelsByUser(
        userId
      );

      removeMutedUser(
        userId
      );

      setMenuOpen(
        false
      );

      Alert.alert(
        "User muted",
        "You will no longer see posts from this user."
      );
    } catch (error) {
      console.error(
        "Mute error:",
        error
      );

      Alert.alert(
        "Error",
        "Failed to mute user."
      );
    }
  };

  const handleBlock =
    async () => {
      const userId =
        post.user.id;

      try {
        await apiRequest(
          `api/users/block/${userId}/`,
          {
            method: "POST",
          }
        );

        setPosts?.(
          (prev) =>
            prev.filter(
              (p) =>
                Number(
                  p.user?.id
                ) !==
                Number(userId)
            )
        );

        await removePostsByUser(
          userId
        );

        await removeReelsByUser(
          userId
        );

        addBlockedUser(
          userId
        );

        setMenuOpen(
          false
        );

        Alert.alert(
          "User blocked",
          "You will no longer see posts from this user."
        );
      } catch (error) {
        console.error(
          "Block error:",
          error
        );

        Alert.alert(
          "Error",
          "Failed to block user."
        );
      }
    };

  const handleReport =
    async () => {
      if (!reportReason) {
        Alert.alert(
          "Report post",
          "Please select a reason."
        );

        return;
      }

      try {
        await apiRequest(
          `api/post/${post.id}/report/`,
          {
            method: "POST",

            data: {
              reason:
                reportReason,

              details:
                reportDetails,
            },
          }
        );

        Alert.alert(
          "Report submitted",
          "Thank you for helping keep Tribe safe."
        );

        setReportOpen(
          false
        );

        setReportReason(
          ""
        );

        setReportDetails(
          ""
        );
      } catch (error: any) {
        console.error(
          "Report error:",
          error
        );

        Alert.alert(
          "Error",
          error?.data
            ?.message ||
            "Failed to submit report."
        );
      }
    };

  const handleMediaClick =
    () => {
      if (isPending) {
        Alert.alert(
          "Pending approval",
          "This post is waiting for approval."
        );

        return;
      }

      push(
        `/main/home/${post.id}` as any
      );
    };

  const openViewer =
    (index: number) => {
      setStartIndex(
        index
      );

      setViewerOpen(
        true
      );
    };

  const handleLongPress =
    () => {
      if (
        isSelected
      ) {
        return;
      }

      onLongPress?.();
    };

  const reportReasons = [
    {
      value: "spam",
      label: "Spam",
    },

    {
      value: "harassment",
      label: "Harassment",
    },

    {
      value: "hate_speech",
      label: "Hate Speech",
    },

    {
      value: "violence",
      label: "Violence",
    },

    {
      value: "nudity",
      label: "Nudity",
    },

    {
      value: "misinformation",
      label: "Misinformation",
    },

    {
      value: "copyright",
      label: "Copyright",
    },

    {
      value: "other",
      label: "Other",
    },
  ];

  const renderAvatar = () => {
    const avatarUri = normalizeImageUri(
      post?.user?.avatar
    );
  
    if (avatarUri) {
      return (
        <Image
          source={{ uri: avatarUri }}
          accessibilityLabel={
            post?.user?.username || "User avatar"
          }
          style={[
            styles.avatar,
            {
              borderColor: isDark
                ? "#ffffff"
                : "#9ca3af",
            },
          ]}
          resizeMode="cover"
        />
      );
    }
  
    return (
      <View style={styles.avatarFallback}>
        <Text style={styles.avatarFallbackText}>
          {post?.user?.username
            ? post.user.username.slice(0, 2).toUpperCase()
            : "??"}
        </Text>
      </View>
    );
  };

  const renderHeader =
    () => (
      <View
        style={
          styles.header
        }
      >
        <Pressable
          onPress={() =>
            push(
              `/main/profile/${post.user.username}` as any
            )
          }
          style={
            styles.avatarButton
          }
        >
          {renderAvatar()}
        </Pressable>

        <View
          style={
            styles.headerMiddle
          }
        >
          <View
            style={
              styles.usernameRow
            }
          >
            <Pressable
              onPress={() =>
                push(
                  `/main/profile/${post.user.username}` as any
                )
              }
              style={
                styles.usernameButton
              }
            >
              <Text
                numberOfLines={1}
                className={`font-bold truncate overflow-hidden whitespace-nowrap max-w-[100px] hover:underline ${
                  post.user.has_creator_premium
                    ? "text-indigo-600 dark:text-indigo-400"
                    : "text-gray-900 dark:text-gray-100"
                }`}
              >
                {post.user.username}
              </Text>
            </Pressable>

            {!shouldHideStar &&
              (!isStarred ? (
                <Pressable
                  onPress={
                    handleStar
                  }
                  style={
                    styles.starButton
                  }
                >
                  <Text
                    style={
                      styles.starButtonText
                    }
                  >
                    Star
                  </Text>
                </Pressable>
              ) : (
                <View
                  style={
                    styles.starredBadge
                  }
                >
                  <Text
                    style={
                      styles.starredText
                    }
                  >
                    ⭐
                  </Text>
                </View>
              ))}
          </View>

          <View
            style={
              styles.communityRow
            }
          >
            {!hideCommunityName &&
              post.community_name && (
                <Pressable
                  onPress={() => {
                    if (
                      post.community_id
                    ) {
                      push(
                        `/main/community/${post.community_id}` as any
                      );
                    }
                  }}
                >
                  <Text
                    numberOfLines={1}
                    style={[
                      styles.communityText,
                      {
                        color:
                          isDark
                            ? "#9ca3af"
                            : "#6b7280",
                      },
                    ]}
                  >
                    in{" "}
                    {
                      post.community_name
                    }
                  </Text>
                </Pressable>
              )}

            {showJoinButton &&
              !isRepostContext &&
              joinStatus ===
                "none" && (
                <Pressable
                  onPress={
                    handleJoin
                  }
                  style={
                    styles.joinButton
                  }
                >
                  <Text
                    style={
                      styles.joinButtonText
                    }
                  >
                    Join
                  </Text>
                </Pressable>
              )}

            {joinStatus ===
              "joined" && (
              <View
                style={
                  styles.joinStatus
                }
              >
                <Text
                  style={
                    styles.joinStatusText
                  }
                >
                  Joined
                </Text>
              </View>
            )}

            {joinStatus ===
              "requested" && (
              <View
                style={[
                  styles.joinStatus,
                  {
                    backgroundColor:
                      "#eab308",
                  },
                ]}
              >
                <Text
                  style={
                    styles.joinStatusText
                  }
                >
                  Requested
                </Text>
              </View>
            )}

            {joinStatus ===
              "invited" && (
              <View
                style={[
                  styles.joinStatus,
                  {
                    backgroundColor:
                      "#6366f1",
                  },
                ]}
              >
                <Text
                  style={
                    styles.joinStatusText
                  }
                >
                  Invited
                </Text>
              </View>
            )}
          </View>
        </View>

        <View
          style={
            styles.headerRight
          }
        >
          <View
            style={
              styles.timeRow
            }
          >
            <AlarmClock
              size={15}
              color={
                isDark
                  ? "#9ca3af"
                  : "#6b7280"
              }
            />

            <Text
              numberOfLines={1}
              style={[
                styles.timeText,
                {
                  color:
                    isDark
                      ? "#9ca3af"
                      : "#6b7280",
                },
              ]}
            >
              {post.is_edited &&
              post.updated_at
                ? `Edited • ${timeAgo(
                    post.updated_at
                  )}`
                : timeAgo(
                    post.created_at
                  )}
            </Text>
          </View>

          {showManageButtons && (
            <View style={styles.menuAnchor}>
              <Pressable
                onPress={() =>
                  setMenuOpen((value) => !value)
                }
                hitSlop={10}
                style={styles.moreButton}
              >
                <MoreHorizontal
                  size={21}
                  color={isDark ? "#d1d5db" : "#374151"}
                />
              </Pressable>
          
              {renderManageMenu()}
            </View>
          )}
        </View>
      </View>
    );

  const renderCaption =
    () => {
      if (!post.caption) {
        return null;
      }

      const isLong =
        post.caption.length >
        150;

      return (
        <View
          style={
            styles.captionContainer
          }
        >
          <Text
            numberOfLines={3}
            style={[
              styles.caption,
              {
                color:
                  isDark
                    ? "#d1d5db"
                    : "#4b5563",
              },
            ]}
          >
            {post.caption}
          </Text>

          {isLong && (
            <Pressable
              onPress={
                handleMediaClick
              }
              style={
                styles.moreCaptionButton
              }
            >
              <Text
                style={
                  styles.moreCaptionText
                }
              >
                More
              </Text>
            </Pressable>
          )}
        </View>
      );
    };

  const renderMedia = () => {
    if (
      !Array.isArray(post?.media_files) ||
      post.media_files.length === 0
    ) {
      return null;
    }
  
    const media = post.media_files
      .filter(
        (item) =>
          item &&
          typeof item === "object"
      )
      .slice(0, 4);
  
    if (media.length === 0) {
      return null;
    }
  
    const remaining = Math.max(
      0,
      post.media_files.length - 4
    );
  
    return (
      <View style={styles.mediaGrid}>
        {media.map((item, index) => {
          const showOverlay =
            index === 3 && remaining > 0;
  
          return (
            <View
              key={`${post.id}-${index}`}
              style={[
                styles.mediaCell,
                {
                  width:
                    media.length === 1
                      ? "100%"
                      : "49%",
                },
                media.length === 1 && {
                  aspectRatio:
                    item.media_type === "video"
                      ? 16 / 9
                      : 1,
                },
              ]}
            >
              <MediaItem
                media={item}
                index={index}
                videoRefs={videoRefs}
                onOpen={openViewer}
              />
  
              {showOverlay && (
                <Pressable
                  onPress={() => openViewer(index)}
                  style={styles.remainingOverlay}
                >
                  <Text style={styles.remainingText}>
                    +{remaining}
                  </Text>
                </Pressable>
              )}
            </View>
          );
        })}
      </View>
    );
  };

  const renderActions =
    () => (
      <View
        style={
          styles.actions
        }
      >
        <Pressable
          onPress={
            handleLike
          }
          style={
            styles.actionButton
          }
        >
          <ThumbsUp
            size={17}
            color={
              isLikedByUser
                ? "#2563eb"
                : "#6b7280"
            }
          />

          {likes > 0 && (
            <Text
              style={[
                styles.actionText,
                {
                  color:
                    isLikedByUser
                      ? "#2563eb"
                      : "#6b7280",
                },
              ]}
            >
              {formatCount(
                likes
              )}
            </Text>
          )}
        </Pressable>

        <Pressable
          onPress={
            handleMediaClick
          }
          style={
            styles.actionButton
          }
        >
          <MessageCircle
            size={17}
            color="#6b7280"
          />

          {commentsCount >
            0 && (
            <Text
              style={
                styles.actionText
              }
            >
              {formatCount(
                commentsCount
              )}
            </Text>
          )}
        </Pressable>

        <ShareButton
          post={post}
          onOpen={
            showShare
          }
          sharesCount={
            sharesCount
          }
        />

        <Pressable
          onPress={
            handleBookmark
          }
          accessibilityLabel={
            bookmarked
              ? "Remove bookmark"
              : "Bookmark post"
          }
          style={
            styles.actionButton
          }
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
                : "none"
            }
          />
        </Pressable>

        <View
          style={
            styles.actionButton
          }
        >
          <ChartNoAxesColumn
            size={17}
            color="#6b7280"
          />

          {viewsCount >
            0 && (
            <Text
              style={
                styles.actionText
              }
            >
              {formatCount(
                viewsCount
              )}
            </Text>
          )}
        </View>
      </View>
    );

  const renderManageMenu = () => {
    if (!menuOpen) return null;
  
    return (
      <View
        style={[
          styles.menu,
          styles.menuPopover,
          {
            backgroundColor: isDark
              ? "#1f2937"
              : "#ffffff",
          },
        ]}
        className="px-3"
      >
        <ScrollView
          style={{
            height: 180,
            flexGrow: 0,
          }}
          nestedScrollEnabled={true}
          scrollEnabled={true}
          showsVerticalScrollIndicator={true}
          persistentScrollbar={true}
          bounces={false}
          keyboardShouldPersistTaps="handled"
          onStartShouldSetResponder={() => true}
        >
          {canReport && !isPostOwner && (
            <View style={styles.repostContainer}>
              <MenuItem
                label="Report"
                onPress={() => {
                  setMenuOpen(false);
                  setReportOpen(true);
                }}
                dark={isDark}
              />
            </View>
          )}
  
          {!isPostOwner && !isBlocked && !isMuted && (
            <View style={styles.repostContainer}>
              <MenuItem
                label="Mute User"
                onPress={handleMute}
                dark={isDark}
              />
            </View>
          )}
  
          {!isPostOwner && !isBlocked && (
            <View style={styles.repostContainer}>
              <MenuItem
                label="Block User"
                onPress={handleBlock}
                dark={isDark}
              />
            </View>
          )}
  
          {onToggleCommunityPin && canPin && (
            <View style={styles.repostContainer}>
              <MenuItem
                label={
                  post.community_pinned
                    ? "Unpin Post"
                    : "Pin To Community"
                }
                onPress={() => {
                  setMenuOpen(false);
                  onToggleCommunityPin(post.id);
                }}
                dark={isDark}
              />
            </View>
          )}
  
          {onToggleProfilePin && (
            <View style={styles.repostContainer}>
              <MenuItem
                label={
                  post.profile_pinned
                    ? "Unpin Post"
                    : "Pin Post"
                }
                onPress={() => {
                  setMenuOpen(false);
                  onToggleProfilePin(post.id);
                }}
                dark={isDark}
              />
            </View>
          )}
  
          {canEdit && (
            <View style={styles.repostContainer}>
              <MenuItem
                label="Edit"
                icon={<Edit size={18} color="#6b7280" />}
                onPress={() => {
                  setMenuOpen(false);
                  handlePostAction?.("edit", post.id);
                }}
                dark={isDark}
              />
            </View>
          )}
  
          {onApprove && (
            <View style={styles.repostContainer}>
              <MenuItem
                label="👍 Approve"
                onPress={() => {
                  onApprove(post.id);
                  setMenuOpen(false);
                }}
                dark={isDark}
              />
            </View>
          )}
  
          {onReject && (
            <View style={styles.repostContainer}>
              <MenuItem
                label="👎 Reject"
                onPress={() => {
                  onReject(post.id);
                  setMenuOpen(false);
                }}
                dark={isDark}
              />
            </View>
          )}
  
          {canDelete && (
            <View style={styles.repostContainer}>
              <MenuItem
                label="Delete"
                icon={<Trash2 size={18} color="#ef4444" />}
                onPress={() => {
                  setMenuOpen(false);
  
                  if (isRepostContext && repostId) {
                    handlePostAction?.("delete_repost", repostId);
                  } else {
                    handlePostAction?.("delete", post.id);
                  }
                }}
                dark={isDark}
              />
            </View>
          )}
  
          {canRepost &&
            !post.community_pinned &&
            !post.has_reposted && (
              <View style={styles.repostContainer}>
                <RepostActions
                  onNormal={() => {
                    setMenuOpen(false);
                    handlePostAction?.("repost_normal", post.id);
                  }}
                  onQuote={() => {
                    setMenuOpen(false);
                    handlePostAction?.("repost_quote", post.id);
                  }}
                />
              </View>
            )}
        </ScrollView>
      </View>
    );
  };

  const renderReportModal =
    () => (
      <Modal
        transparent
        animationType="fade"
        visible={
          reportOpen
        }
        onRequestClose={() =>
          setReportOpen(
            false
          )
        }
      >
        <View
          style={
            styles.reportBackdrop
          }
        >
          <View
            style={[
              styles.reportModal,
              {
                backgroundColor:
                  isDark
                    ? "#111827"
                    : "#e5e7eb",
              },
            ]}
          >
            <Text
              style={[
                styles.reportTitle,
                {
                  color:
                    isDark
                      ? "#e5e7eb"
                      : "#1f2937",
                },
              ]}
            >
              Report Post
            </Text>

            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={
                false
              }
              style={
                styles.reasonScroll
              }
              contentContainerStyle={
                styles.reasonContainer
              }
            >
              {reportReasons.map(
                (reason) => {
                  const selected =
                    reportReason ===
                    reason.value;

                  return (
                    <Pressable
                      key={
                        reason.value
                      }
                      onPress={() =>
                        setReportReason(
                          reason.value
                        )
                      }
                      style={[
                        styles.reasonButton,
                        selected &&
                          styles.reasonButtonSelected,
                      ]}
                    >
                      <Text
                        style={[
                          styles.reasonText,
                          selected &&
                            styles.reasonTextSelected,
                        ]}
                      >
                        {
                          reason.label
                        }
                      </Text>
                    </Pressable>
                  );
                }
              )}
            </ScrollView>

            <View
              style={[
                styles.detailsInput,
                {
                  backgroundColor:
                    isDark
                      ? "#1f2937"
                      : "#f9fafb",
                  borderColor:
                    isDark
                      ? "#374151"
                      : "#d1d5db",
                },
              ]}
            >
              <Text
                style={[
                  styles.detailsText,
                  {
                    color:
                      isDark
                        ? "#e5e7eb"
                        : "#374151",
                  },
                ]}
              >
                {reportDetails ||
                  "Additional details (optional)"}
              </Text>
            </View>

            <View
              style={
                styles.reportButtons
              }
            >
              <Pressable
                onPress={() => {
                  setReportOpen(
                    false
                  );

                  setReportReason(
                    ""
                  );

                  setReportDetails(
                    ""
                  );
                }}
                style={
                  styles.cancelButton
                }
              >
                <Text
                  style={
                    styles.cancelText
                  }
                >
                  Cancel
                </Text>
              </Pressable>

              <Pressable
                onPress={
                  handleReport
                }
                style={
                  styles.submitReportButton
                }
              >
                <Text
                  style={
                    styles.submitReportText
                  }
                >
                  Submit
                </Text>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>
    );

  return (
    <>
      <Pressable
        ref={postRef}
        onLongPress={
          canBulkSelect
            ? handleLongPress
            : undefined
        }
        delayLongPress={500}
        onPress={() => {
          if (
            isSelected &&
            onSelect
          ) {
            onSelect(
              post.id
            );
          }
        }}
        style={[
          styles.card,
          {
            backgroundColor: isDark ? "#111827" : "#ffffff",
            borderBottomColor: isDark ? "#4b5563" : "#d1d5db",
            borderBottomWidth: isEmbedded ? 0 : 4,
            padding: isEmbedded ? 0 : 16,
        
            // Keep the open menu above neighbouring posts.
            zIndex: menuOpen ? 9999 : 1,
            elevation: menuOpen ? 25 : 0,
          },
        ]}
      >
        {showPinnedLabel &&
          (post.profile_pinned ||
            post.community_pinned) && (
            <View
              style={
                styles.pinnedLabelContainer
              }
            >
              <Text
                style={[
                  styles.pinnedLabel,
                  {
                    color:
                      post.profile_pinned
                        ? "#eab308"
                        : "#6366f1",
                  },
                ]}
              >
                📌{" "}
                {post.profile_pinned
                  ? "Pinned Posts"
                  : "Pinned"}
              </Text>
            </View>
          )}

        {renderHeader()}

        <Pressable
          onPress={
            handleMediaClick
          }
        >
          {renderCaption()}

          {renderMedia()}
        </Pressable>

        {renderActions()}
      </Pressable>

      {renderReportModal()}

      <MediaViewer
        open={viewerOpen}
        post={post}
        startIndex={startIndex}
        liked={liked}
        likes={likes}
        onClose={() => setViewerOpen(false)}
        onLike={handleLike}
        onComment={() => {
          /*
           * Connect this when MediaViewer
           * exposes a comment callback.
           */
        }}
        onShare={() => showShare(post)}
        onRepost={() =>
          handlePostAction?.("repost_normal", post.id)
        }
        more={() => setMenuOpen(true)}
      />
    </>
  );
}

type MenuItemProps = {
  label: string;
  onPress: () => void;
  dark: boolean;
  icon?: React.ReactNode;
};

function MenuItem({
  label,
  onPress,
  dark,
  icon,
}: MenuItemProps) {
  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [
        styles.menuItem,
        pressed &&
          styles.menuItemPressed,
      ]}
      className="flex-row gap-1"
    >
      {icon}

      <Text
        style={[
          styles.menuItemText,
          {
            color: dark
              ? "#d1d5db"
              : "#374151",
          },
        ]}
      >
        {label}
      </Text>
    </Pressable>
  );
}

interface MediaItemProps {
  media: MediaFile;

  index: number;

  videoRefs: React.MutableRefObject<
    Array<React.ElementRef<typeof VideoView> | null>
  >;

  onOpen: (
    index: number
  ) => void;
}

const MediaItem = ({
  media,
  index,
  videoRefs,
  onOpen,
}: MediaItemProps) => {
  const colorScheme = useColorScheme();
  const isDark = colorScheme === "dark";

  const fileUrl = normalizeImageUri(
    media?.file_url
  );

  const thumbnailUrl = normalizeImageUri(
    media?.thumbnail_url
  );

  if (media?.media_type === "image") {
    const imageUrl = fileUrl || thumbnailUrl;

    return (
      <Pressable
        onPress={() => onOpen(index)}
        style={[
          styles.imageContainer,
          {
            backgroundColor: isDark
              ? "#374151"
              : "#d1d5db",
          },
        ]}
      >
        {imageUrl ? (
          <Image
            source={{ uri: imageUrl }}
            resizeMode="cover"
            style={styles.image}
          />
        ) : null}
      </Pressable>
    );
  }

  if (media?.media_type === "video") {
    return (
      <VideoMediaItem
        fileUrl={fileUrl || ""}
        thumbnailUrl={thumbnailUrl || ""}
        index={index}
        videoRefs={videoRefs}
        onOpen={onOpen}
        isDark={isDark}
      />
    );
  }

  return null;
};

const VideoMediaItem = ({
  fileUrl,
  thumbnailUrl,
  index,
  videoRefs,
  onOpen,
  isDark,
}: {
  fileUrl: string;
  thumbnailUrl: string;
  index: number;
  videoRefs: React.MutableRefObject<
    Array<any | null>
  >;
  onOpen: (index: number) => void;
  isDark: boolean;
}) => {
  const player = useVideoPlayer(
    fileUrl || null,
    (player) => {
      player.loop = false;
    }
  );

  return (
    <Pressable
      onPress={() => onOpen(index)}
      style={[
        styles.videoContainer,
        {
          backgroundColor: isDark
            ? "#374151"
            : "#d1d5db",
        },
      ]}
    >
      {thumbnailUrl ? (
        <Image
          source={{ uri: thumbnailUrl }}
          resizeMode="cover"
          style={styles.videoThumbnail}
        />
      ) : fileUrl ? (
        <VideoView
          player={player}
          nativeControls
          contentFit="contain"
          ref={(ref) => {
            videoRefs.current[index] = ref;
          }}
          style={styles.videoThumbnail}
        />
      ) : null}

      <View
        pointerEvents="none"
        style={styles.playOverlay}
      >
        <View style={styles.playButton}>
          <Play
            size={25}
            color="#ffffff"
            fill="#ffffff"
          />
        </View>
      </View>
    </Pressable>
  );
};

const styles =
  StyleSheet.create({
    card: {
      width: "100%",
      position: "relative",
      overflow: "visible",
    },

    pinnedLabelContainer: {
      marginBottom: 8,
    },

    pinnedLabel: {
      fontSize: 14,
      fontWeight: "700",
    },

    header: {
      flexDirection: "row",
      alignItems: "center",
      width: "100%",
      marginBottom: 12,
      minHeight: 44,
      position: "relative",
      zIndex: 100,
    },

    headerRight: {
      marginLeft: 7,
      alignItems: "flex-end",
      justifyContent: "center",
      position: "relative",
      zIndex: 1000,
      elevation: 20,
    },

    avatarButton: {
      marginRight: 10,
    },

    avatar: {
      width: 42,
      height: 42,
      borderRadius: 21,
      borderWidth: 2,
    },

    avatarFallback: {
      width: 42,
      height: 42,
      borderRadius: 21,
      backgroundColor:
        "#9ca3af",
      justifyContent:
        "center",
      alignItems:
        "center",
    },

    avatarFallbackText: {
      color: "#ffffff",
      fontWeight:
        "700",
      fontSize: 13,
    },

    headerMiddle: {
      flex: 1,
      minWidth: 0,
    },

    usernameRow: {
      flexDirection:
        "row",
      alignItems:
        "center",
      minWidth: 0,
      marginBottom: 2,
    },

    usernameButton: {
      maxWidth: 120,
      marginRight: 7,
    },

    username: {
      fontSize: 15,
      fontWeight:
        "700",
    },

    starButton: {
      paddingHorizontal: 8,
      paddingVertical: 4,
      borderRadius: 6,
      backgroundColor:
        "#4f46e5",
    },

    starButtonText: {
      color: "#ffffff",
      fontSize: 11,
      fontWeight:
        "700",
    },

    starredBadge: {
      paddingHorizontal: 5,
      paddingVertical: 3,
    },

    starredText: {
      fontSize: 16,
    },

    communityRow: {
      flexDirection:
        "row",
      alignItems:
        "center",
      minWidth: 0,
    },

    communityText: {
      fontSize: 13,
      maxWidth: 150,
    },

    joinButton: {
      marginLeft: 7,
      paddingHorizontal: 8,
      paddingVertical: 4,
      borderRadius: 5,
      backgroundColor:
        "#16a34a",
    },

    joinButtonText: {
      color: "#ffffff",
      fontSize: 11,
      fontWeight:
        "700",
    },

    joinStatus: {
      marginLeft: 7,
      paddingHorizontal: 8,
      paddingVertical: 4,
      borderRadius: 5,
      backgroundColor:
        "#6b7280",
    },

    joinStatusText: {
      color: "#ffffff",
      fontSize: 11,
      fontWeight:
        "700",
    },

    timeRow: {
      flexDirection:
        "row",
      alignItems:
        "center",
      maxWidth: 110,
    },

    timeText: {
      fontSize: 11,
      marginLeft: 3,
    },

    moreButton: {
      padding: 5,
      marginTop: 2,
    },

    /*
     * Caption
     */

    captionContainer: {
      marginBottom: 8,
    },

    caption: {
      fontSize: 15,
      lineHeight: 21,
    },

    moreCaptionButton: {
      marginTop: 3,
    },

    moreCaptionText: {
      color: "#4f46e5",
      fontSize: 13,
      fontWeight:
        "600",
    },

    /*
     * Media
     */

    mediaGrid: {
      width: "100%",
      flexDirection: "row",
      flexWrap: "wrap",
      justifyContent: "space-between",
      rowGap: 4,
      marginTop: 5,
    },

    mediaCell: {
      position: "relative",
      aspectRatio: 1,
      overflow: "hidden",
    },

    imageContainer: {
      width: "100%",
      height: "100%",
      borderRadius: 12,
      overflow: "hidden",
    },

    image: {
      width: "100%",
      height: "100%",
    },

    videoContainer: {
      width: "100%",
      height: "100%",
      borderRadius: 12,
      overflow: "hidden",
      position: "relative",
    },

    videoThumbnail: {
      width: "100%",
      height: "100%",
    },

    remainingOverlay: {
      position: "absolute",
      left: 0,
      right: 0,
      top: 0,
      bottom: 0,
      borderRadius: 12,
      backgroundColor: "rgba(0,0,0,0.55)",
      justifyContent: "center",
      alignItems: "center",
    },

    playOverlay: {
      position: "absolute",
      left: 0,
      right: 0,
      top: 0,
      bottom: 0,
      justifyContent:
        "center",
      alignItems:
        "center",
    },

    playButton: {
      width: 54,
      height: 54,
      borderRadius: 27,
      backgroundColor:
        "rgba(0,0,0,0.55)",
      justifyContent:
        "center",
      alignItems:
        "center",
    },

    remainingText: {
      color: "#ffffff",
      fontSize: 27,
      fontWeight:
        "800",
    },

    /*
     * Actions
     */

    actions: {
      flexDirection:
        "row",
      alignItems:
        "center",
      flexWrap:
        "wrap",
      gap: 20,
      marginTop: 10,
    },

    actionButton: {
      flexDirection:
        "row",
      alignItems:
        "center",
      minHeight: 28,
    },

    actionText: {
      color: "#6b7280",
      fontSize: 12,
      fontWeight:
        "600",
      marginLeft: 4,
    },

    /*
     * Menu
     */

    menuBackdrop: {
      flex: 1,
      backgroundColor:
        "rgba(0,0,0,0.15)",
      justifyContent:
        "flex-start",
      alignItems:
        "flex-end",
      paddingTop:
        Platform.OS ===
        "android"
          ? 55
          : 75,
      paddingRight: 12,
    },

    menuAnchor: {
      position: "relative",
      alignItems: "flex-end",
      zIndex: 9999,
      elevation: 30,
    },
    
    menu: {
      width: 205,
      maxHeight: 430,
      borderRadius: 10,
      paddingVertical: 6,
      overflow: "hidden",
      elevation: 30,
      shadowColor: "#000000",
      shadowOpacity: 0.3,
      shadowRadius: 8,
      shadowOffset: {
        width: 0,
        height: 3,
      },
    },
    
    menuPopover: {
      position: "absolute",
      top: 35,
      right: 0,
      zIndex: 99999,
      elevation: 35,
    },

    menuItem: {
      minHeight: 44,
      flexDirection:
        "row",
      alignItems:
        "center",
      paddingHorizontal: 14,
      paddingVertical: 9,
      gap: 8,
    },

    menuItemPressed: {
      opacity: 0.6,
    },

    menuItemText: {
      fontSize: 14,
      fontWeight:
        "500",
    },

    repostContainer: {
      paddingHorizontal: 10,
      paddingVertical: 5,
    },

    /*
     * Report
     */

    reportBackdrop: {
      flex: 1,
      backgroundColor:
        "rgba(0,0,0,0.55)",
      justifyContent:
        "center",
      alignItems:
        "center",
      padding: 20,
    },

    reportModal: {
      width: "100%",
      maxWidth: 430,
      borderRadius: 16,
      padding: 18,
    },

    reportTitle: {
      fontSize: 18,
      fontWeight:
        "800",
      marginBottom: 14,
    },

    reasonScroll: {
      marginBottom: 12,
    },

    reasonContainer: {
      gap: 8,
      paddingVertical: 3,
    },

    reasonButton: {
      borderWidth: 1,
      borderColor:
        "#9ca3af",
      paddingHorizontal: 11,
      paddingVertical: 8,
      borderRadius: 8,
    },

    reasonButtonSelected: {
      backgroundColor:
        "#dc2626",
      borderColor:
        "#dc2626",
    },

    reasonText: {
      color: "#374151",
      fontSize: 12,
      fontWeight:
        "600",
    },

    reasonTextSelected: {
      color: "#ffffff",
    },

    detailsInput: {
      minHeight: 90,
      borderWidth: 1,
      borderRadius: 8,
      padding: 12,
      marginBottom: 14,
    },

    detailsText: {
      fontSize: 14,
    },

    reportButtons: {
      flexDirection:
        "row",
      justifyContent:
        "flex-end",
      alignItems:
        "center",
      gap: 12,
    },

    cancelButton: {
      paddingHorizontal: 12,
      paddingVertical: 9,
    },

    cancelText: {
      color: "#6b7280",
      fontWeight:
        "600",
    },

    submitReportButton: {
      backgroundColor:
        "#dc2626",
      paddingHorizontal: 14,
      paddingVertical: 9,
      borderRadius: 7,
    },

    submitReportText: {
      color: "#ffffff",
      fontWeight:
        "700",
    },
  });

export default memo(
  PostCard
);