'use client';
import { useState, useEffect, useMemo, useContext } from 'react';
import { useParams } from 'next/navigation';
import { useNavigation } from "@/utils/useNavigation"
import AppLink from '@/components/AppLink';
import { useFeedSocket } from '@/lib/useFeedSocket';
import { uploadProfileMedia } from "@/utils/r2";
import { deletePostEverywhere } from '@/utils/deletePost';
import { UserContext } from '@/components/UserContext';
import FoundingBadge from "@/components/founding-creators/FoundingBadge";
import { openChat as openPrivateChat } from "@/lib/inbox/openChat";
import toast from "react-hot-toast";
import { 
  Home, Star, Camera, Image, Send, Video, Crown
} from 'lucide-react';
import { websiteToUrl, websiteDisplay } from "@/utils/normalizeWebsite";
import {
  DndContext,
  closestCenter,
} from "@dnd-kit/core"
import {
  arrayMove,
  SortableContext,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable"
import Skeleton from '@/components/Skeleton';
import PostCard from '@/components/PostCard';
import ReelCard from '@/components/ReelCard';
import ShareCard from '@/components/share/SharePostCard';
import RepostCard from '@/components/repost/RepostCard';
import {
  POST_DELETED_EVENT,
  REPOST_DELETED_EVENT,
  SHARE_DELETED_EVENT,
} from "@/lib/postEvents";
import {
  removePostFromState,
} from "@/lib/removePostFromState";
import SortablePinnedPost from '@/components/SortablePinnedPost';
import ShareButton from '@/components/share/ShareButton'
import {
  connectUser,
  removeConnection,
  cancelConnection,
  starCreator,
  getConnectedUsers
} from '@/lib/api'
import { apiRequest } from '@/utils/api';
import { formatCount } from '@/utils/formatCount';

type Post = {
  type?: "post" | "repost";

  post?: {
    media_files: {
      file_url: string;
      thumbnail_url?: string;
      media_type: "image" | "video";
    }[];
  };

  id: number;

  user: {
    id: number;
    username: string;
    avatar?: string;
    is_starred_by_user: boolean;
  };

  is_starred_by_user: boolean;

  caption?: string;
  media_files: {
    file_url: string;
    thumbnail_url?: string;
    media_type: "image" | "video";
  }[];
  content_type: string;
  likes_count: number;
  comments_count: number;
  liked_by_user: boolean;
  created_at: string;
  community_name?: string;
  views_count: number;
  is_deleted?: boolean;
  profile_pinned?: boolean;
  profile_pin_order?: number | null;
  community_pinned?: boolean;
  community_pin_order?: number | null;
};

type Profile = {
  avatar: string;
  cover_photo: string;
  full_name: string;
  bio: string;
  city: string;
  country: string;
  website: string;
  creatorType: string;
  stars: number;
  posts: number;
  starredBy: number;
  reputation_score?: number;
  reputation_level_name?: string | null;
};

export default function UserProfilePage({ videoRef }: { videoRef?: (el: HTMLVideoElement) => void }) {
  const params = useParams();
  const { push } = useNavigation()
  const { user: currentUser, setUser } = useContext(UserContext)!;
  const [hasPremium, setHasPremium] = useState(false);
  const username =
    Array.isArray(params.username)
      ? params.username[0]
      : params.username || '';
  const name = decodeURIComponent(username).replace(/\s+/g, "_");
  const [profileUserId, setProfileUserId] = useState<number | null>(null);
  const [avatarUploading, setAvatarUploading] = useState(false);
  const [isFoundingCreator, setIsFoundingCreator] = useState(false);
  const [avatarAssetId, setAvatarAssetId] =
    useState<string | null>(null);
  const [coverAssetId, setCoverAssetId] =
    useState<string | null>(null);
  const [avatarProgress, setAvatarProgress] = useState(0);
  const [avatarSuccess, setAvatarSuccess] = useState(false);
  const [coverUploading, setCoverUploading] = useState(false);
  const [coverProgress, setCoverProgress] = useState(0);
  const [coverSuccess, setCoverSuccess] = useState(false);
  const [isPrivate, setIsPrivate] = useState(false);
  const [nextPage, setNextPage] = useState<string | null>(null)
  const [loadingMore, setLoadingMore] = useState(false)

  const [profile, setProfile] = useState<Profile | null>(null);
  const [posts, setPosts] = useState<Post[]>([]);
  const [isMyProfile, setIsMyProfile] = useState(false);
  const [showUnstarModal, setShowUnstarModal] = useState(false);
  const [relationship, setRelationship] = useState({
    is_me: false,
    is_star: false,
    is_connected: false,
    request_sent: false,
    request_received: false
  })
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<'all' | 'images' | 'videos'>('all');

  const orderedPosts = useMemo(() => {
    return [...posts].sort((a, b) => {
      // pinned first
      if (
        a.profile_pinned &&
        !b.profile_pinned
      ) return -1
  
      if (
        !a.profile_pinned &&
        b.profile_pinned
      ) return 1
  
      // pin order
      if (
        a.profile_pinned &&
        b.profile_pinned
      ) {
  
        return (
          (a.profile_pin_order || 0) -
          (b.profile_pin_order || 0)
        )
      }
  
      // newest first
      return (
        new Date(
          b.created_at
        ).getTime() -
        new Date(
          a.created_at
        ).getTime()
      )
    })
  
  }, [posts])
  
  const handleFeedPostStats = (
    postId: number,
    data: any
  ) => {
  
    setPosts(prev =>
      prev.map((item: any) => {
  
        if (
          Number(item.id) === Number(postId)
        ) {
          return {
            ...item,
            likes_count:
              data.likes_count ??
              item.likes_count,
  
            comments_count:
              data.comments_count ??
              item.comments_count,
  
            shares_count:
              data.shares_count ??
              item.shares_count,
  
            views_count:
              data.views_count ??
              item.views_count,
          };
        }
  
        // repost
        if (
          item.type === "repost" ||
          item.feed_type === "repost"
        ) {
  
          const originalPostId = Number(
            item.post?.id ??
            item.data?.post?.id ??
            item.post_id
          );
  
          if (
            originalPostId === Number(postId)
          ) {
  
            return {
              ...item,
  
              post: {
                ...item.post,
  
                likes_count:
                  data.likes_count ??
                  item.post.likes_count,
  
                comments_count:
                  data.comments_count ??
                  item.post.comments_count,
  
                shares_count:
                  data.shares_count ??
                  item.post.shares_count,
  
                views_count:
                  data.views_count ??
                  item.post.views_count,
              },
            };
          }
        }
  
        // share
        if (
          item.type === "share" ||
          item.feed_type === "share"
        ) {
  
          const originalPostId = Number(
            item.post?.id ??
            item.data?.post?.id ??
            item.post_id
          );
  
          if (
            originalPostId === Number(postId)
          ) {
  
            return {
              ...item,
  
              post: {
                ...item.post,
  
                likes_count:
                  data.likes_count ??
                  item.post.likes_count,
  
                comments_count:
                  data.comments_count ??
                  item.post.comments_count,
  
                shares_count:
                  data.shares_count ??
                  item.post.shares_count,
  
                views_count:
                  data.views_count ??
                  item.post.views_count,
              },
            };
          }
        }
  
        return item;
      })
    );
  };
  
  useEffect(() => {
    if (!profileUserId) return;
  
    const checkFoundingCreator = async () => {
      try {
        const data = await apiRequest(
          `api/founding-creators/check/${profileUserId}/`
        );
  
        setIsFoundingCreator(
          data?.is_founding_creator === true
        );
      } catch (error) {
        console.error(
          "Failed to check founding creator status:",
          error
        );
  
        setIsFoundingCreator(false);
      }
    };
  
    checkFoundingCreator();
  }, [profileUserId]);
  
  useEffect(() => {
    const loadPremiumStatus = async () => {
      try {
        const data = await apiRequest(
          "api/wallets/premium/subscription/"
        );
  
        setHasPremium(data?.has_premium === true);
      } catch (error) {
        console.error(
          "Failed to load premium subscription status:",
          error
        );
  
        setHasPremium(false);
      }
    };
  
    loadPremiumStatus();
  }, []);
  
  useFeedSocket({
    type: 'profile',
    userId: profileUserId ?? undefined,
  
    onStats: (data) => {
      handleFeedPostStats(
        data.post_id,
        data
      );
    },
  
    onNewComment: (data) => {
      handleFeedPostStats(
        data.post_id,
        {
          comments_count:
            data.comments_count,
        }
      );
    },
  
    onCommentDeleted: (data) => {
      handleFeedPostStats(
        data.post_id,
        {
          comments_count:
            data.comments_count,
        }
      );
    },
  
    onCommentUpdated: () => {},
  });
  
  useEffect(() => {

    const handlePostDeleted = (event: Event) => {
      const customEvent =
        event as CustomEvent<{
          postId: number;
        }>;
  
      const deletedPostId =
        Number(customEvent.detail?.postId);
  
      if (!deletedPostId) return;
  
      setPosts(prev =>
        removePostFromState(
          prev,
          deletedPostId
        )
      );
    };
  
  
    const handleRepostDeleted = (event: Event) => {
      const customEvent =
        event as CustomEvent<{
          repostId: number;
        }>;
  
      const repostId =
        Number(
          customEvent.detail?.repostId
        );
  
      if (!repostId) return;
  
      setPosts(prev =>
        prev.filter(
          (post: any) => {
            const isRepost =
              post.type === "repost" ||
              post.feed_type === "repost";
  
            if (!isRepost) {
              return true;
            }
  
            return Number(post.id) !== repostId;
          }
        )
      );
    };
  
  
    const handleShareDeleted = (event: Event) => {
      const customEvent =
        event as CustomEvent<{
          shareId: number;
        }>;
  
      const shareId =
        Number(
          customEvent.detail?.shareId
        );
  
      if (!shareId) return;
  
      setPosts(prev =>
        prev.filter(
          (post: any) => {
            const isShare =
              post.type === "share" ||
              post.feed_type === "share";
  
            if (!isShare) {
              return true;
            }
  
            return Number(post.id) !== shareId;
          }
        )
      );
    };
  
  
    window.addEventListener(
      POST_DELETED_EVENT,
      handlePostDeleted
    );
  
    window.addEventListener(
      REPOST_DELETED_EVENT,
      handleRepostDeleted
    );
  
    window.addEventListener(
      SHARE_DELETED_EVENT,
      handleShareDeleted
    );
  
  
    return () => {
  
      window.removeEventListener(
        POST_DELETED_EVENT,
        handlePostDeleted
      );
  
      window.removeEventListener(
        REPOST_DELETED_EVENT,
        handleRepostDeleted
      );
  
      window.removeEventListener(
        SHARE_DELETED_EVENT,
        handleShareDeleted
      );
  
    };
  
  }, []);
  
  const filteredPosts = useMemo(() => {
    return orderedPosts.filter(post => {
      const media =
        post.type === "repost"
          ? post.post?.media_files || []
          : post.media_files || [];
  
      if (filter === "images") {
        return media.some(
          m => m.media_type === "image"
        );
      }
  
      if (filter === "videos") {
        return media.some(
          m => m.media_type === "video"
        );
      }
  
      return true;
    });
  }, [orderedPosts, filter]);
  
  const pinnedPosts = filteredPosts
    .filter(p => 
      p.type === "post" &&
      p.profile_pinned
    )
    .sort(
      (a, b) =>
        (a.profile_pin_order || 0) -
        (b.profile_pin_order || 0)
    )
  
  const normalPosts = filteredPosts.filter(
    p => !p.profile_pinned
  )
  
  const handleTogglePin = async (postId: number) => {
  
    const previousPosts = [...posts]
    const target = posts.find(p => p.id === postId)
  
    if (!target) return
  
    const isPinned = target.profile_pinned
  
    // -------------------------
    // OPTIMISTIC UPDATE
    // -------------------------
  
    let updatedPosts = [...posts]
  
    if (isPinned) {

      updatedPosts = updatedPosts
        .map(p =>
          p.id === postId
            ? {
                ...p,
                profile_pinned: false,
                profile_pin_order: null
              }
            : p
        )
    
      // reorder remaining pins
      const remainingPinned = updatedPosts
        .filter(p => p.profile_pinned)
        .sort(
          (a, b) =>
            (a.profile_pin_order || 0) -
            (b.profile_pin_order || 0)
        )
    
      remainingPinned.forEach((p, index) => {
        p.profile_pin_order = index + 1
      })
    } else {
  
      const currentPinned = updatedPosts.filter(
        p => p.profile_pinned
      )
  
      if (currentPinned.length >= 3) {
        alert("Maximum 3 pinned posts")
        return
      }
  
      updatedPosts = updatedPosts.map(p =>
        p.id === postId
          ? {
              ...p,
              profile_pinned: true,
              profile_pin_order:
                currentPinned.length + 1
            }
          : p
      )
    }
  
    setPosts(updatedPosts)
  
    try {
  
      await apiRequest(
        `api/post/${postId}/toggle_profile_pin/`,
        {
          method: "POST"
        }
      )
  
    } catch (err) {
  
      // ROLLBACK
      setPosts(previousPosts)
  
      console.error(err)
    }
  }
  
  const handleDragEnd = async (event: any) => {

    const { active, over } = event
  
    if (!over || active.id === over.id) return
  
    const pinned = posts
      .filter(p => p.profile_pinned)
      .sort(
        (a, b) =>
          (a.profile_pin_order || 0) -
          (b.profile_pin_order || 0)
      )
  
    const oldIndex = pinned.findIndex(
      p => p.id === active.id
    )
  
    const newIndex = pinned.findIndex(
      p => p.id === over.id
    )
  
    const reorderedPinned = arrayMove(
      pinned,
      oldIndex,
      newIndex
    ).map((p, index) => ({
      ...p,
      profile_pin_order: index + 1,
    }))
  
    const regularPosts = posts.filter(
      p => !p.profile_pinned
    )
  
    const updatedPosts = [
      ...reorderedPinned,
      ...regularPosts,
    ]
  
    setPosts(updatedPosts)
  
    try {
  
      await apiRequest(
        "api/post/reorder_pins/",
        {
          method: "POST",
          data: {
            post_ids: reorderedPinned.map(
              p => p.id
            ),
          },
        }
      )
  
    } catch (err) {
  
      console.error(err)
    }
  }
  
  const starredUserIds = useMemo(() => {
    return new Set(
      posts
        .filter(p => p.user.is_starred_by_user)
        .map(p => p.user.id)
    );
  }, [posts]);

  const mapMediaFiles = (media: any[] = []) => {
    if (!Array.isArray(media)) return [];
  
    return media.map((m: any) => ({
      file_url: m?.file_url || m?.url || "",
      thumbnail_url: m?.thumbnail_url || "",
      media_type:
        m?.media_type ||
        (m?.file_url?.endsWith(".mp4") ? "video" : "image"),
    }));
  };
  
  const mapPost = (p: any): any => {

    if (!p) return null;
  
    // REPOST
    if (p.type === "repost") {
    
      return {
        type: "repost",
  
        is_starred_by_user:
          p.data?.is_starred_by_user ?? false,
    
        id: p.data.id,
    
        created_at: p.data.created_at,
    
        repost_type: p.data.repost_type,
    
        quote_text: p.data.quote_text,
    
        user: p.data.user,
    
        post: {
          ...p.data.post,
    
          profile_pinned:
            p.data.post?.profile_pinned || false,
    
          profile_pin_order:
            p.data.post?.profile_pin_order || null,
    
          community_pinned:
            p.data.post?.community_pinned || false,
    
          community_pin_order:
            p.data.post?.community_pin_order || null,
    
          likes_count:
            p.data.post?.likes_count || 0,
    
          comments_count:
            p.data.post?.comments_count || 0,
    
          shares_count:
            p.data.post?.shares_count || 0,
    
          views_count:
            p.data?.post?.views_count ?? 0,
    
          liked_by_user:
            p.data.post?.is_liked || false,
    
          updated_at:
            p.data.post?.updated_at || null,
    
          media_files: mapMediaFiles(
            p.data.post?.media_files
          ),
        },
      };
    }
  
    // NORMAL POST
    return {
      ...p.data,
  
      type: "post",

      is_starred_by_user:
        p.data?.is_starred_by_user ?? false,
  
      profile_pinned:
        p.data?.profile_pinned || false,
  
      profile_pin_order:
        p.data?.profile_pin_order || null,
  
      community_pinned:
        p.data?.community_pinned || false,
  
      community_pin_order:
        p.data?.community_pin_order || null,
  
      caption:
        p.data?.caption || "",
  
      created_at:
        p.data?.created_at || "",
  
      likes_count:
        p.data?.likes_count || 0,
  
      comments_count:
        p.data?.comments_count || 0,
  
      shares_count:
        p.data?.shares_count || 0,

      views_count:
        p.data?.views_count ?? 0,
  
      liked_by_user:
        p.data?.is_liked || false,
  
      content_type:
        p.data?.content_type ||
        (p.data?.video ? "video" : "post"),
  
      user:
        p.data?.user || {
          id: 0,
          username: "Unknown",
          avatar: "",
        },
  
      updated_at:
        p.data?.updated_at || null,
  
      media_files: mapMediaFiles(
        p.data?.media_files
      ),
  
      community_name:
        p.data?.community_name || "",
    };
  };
  
  const fetchProfile = async () => {
    try {
      const data = await apiRequest(
        `api/users/profile/${username}/`
      );
  
      console.log("PROFILE API RESPONSE:", data);
  
      setIsPrivate(data?.is_private || false);
  
      const profileData = data?.profile || data;
  
      if (!profileData) {
        console.error("Profile data missing:", data);
        return {
          is_private: false,
          profile: null,
        };
      }
  
      setProfile({
        avatar: profileData.avatar || "",
        cover_photo: profileData.cover_photo || "",
        full_name: profileData.full_name || "",
        bio: profileData.bio || "",
        city: profileData.city || "",
        country: profileData.country || "",
        website: profileData.website || "",
        creatorType: profileData.creator_type || "",
        stars: profileData.starred_count || 0,
        posts: data.stats?.posts || 0,
        starredBy: profileData.stars_count || 0,
      });
  
      setProfileUserId(profileData.id);
  
      setRelationship({
        is_me: data.relationship?.is_me || false,
        is_star: data.relationship?.is_star || false,
        is_connected: data.relationship?.is_connected || false,
        request_sent: data.relationship?.request_sent || false,
        request_received: data.relationship?.request_received || false,
      });
  
      const isMe = data?.relationship?.is_me || false;
      setIsMyProfile(isMe);
  
      return {
        is_private: data?.is_private || false,
        profile: profileData,
        is_me: isMe,
      };
  
    } catch (err) {
      console.error(err);
  
      return {
        is_private: false,
        profile: null,
        is_me: false,
      };
    }
  };

  const fetchPosts = async (page?: number | string, isMe?: boolean) => {
    if (loadingMore) return;
  
    try {
      setLoadingMore(true);
  
      const endpoint = page
        ? `api/users/profile/${username}/posts/?page=${page}`
        : `api/users/profile/${username}/posts/`;
  
      const data = await apiRequest(endpoint);
  
      // 🔒 HANDLE PRIVATE PROFILE
      if (
        data?.code === "private_profile" &&
        !(isMe ?? isMyProfile)
      ) {
        setIsPrivate(true);
        setPosts([]);
        return;
      }
  
      const newPosts = (data.results || []).map(mapPost);
  
      setPosts(prev => {
        if (!page) return newPosts;
  
        const merged = [...prev, ...newPosts];
  
        return merged.filter(
          (post, index, self) =>
            index === self.findIndex(x => x.id === post.id)
        );
      });
  
      setNextPage(data.next);
  
    } catch (err: any) {
      if (
        err.status === 403 &&
        err.data?.code === "private_profile" &&
        !isMyProfile
      ) {
        setIsPrivate(true);
        setPosts([]);
        return;
      }
    
      console.error(err);
    } finally {
      setLoadingMore(false);
    }
  };
  
  useEffect(() => {
    if (!username) {
      return;
    }
  
    let cancelled = false;
  
    const load = async () => {
      setLoading(true);
  
      try {
        const profileResult = await fetchProfile();

        if (cancelled) {
          return;
        }
        
        await fetchPosts(
          undefined,
          profileResult.is_me
        );
  
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    };
  
    load();
  
    return () => {
      cancelled = true;
    };
  
  }, [username]);

  const handleChangeAvatar = () => {
    const input = document.createElement("input");
  
    input.type = "file";
    input.accept = "image/*";
  
    input.onchange = async (event: Event) => {
      const target = event.target as HTMLInputElement;
      const file = target.files?.[0];
  
      if (!file) return;
  
      if (avatarUploading) {
        toast.error("Please wait for the current upload to finish.");
        return;
      }
  
      const previewUrl = URL.createObjectURL(file);
      const previousAvatar = profile?.avatar || "";
  
      setProfile((prev) =>
        prev
          ? {
              ...prev,
              avatar: previewUrl,
            }
          : prev
      );
  
      setUser((prev: any) => ({
        ...prev,
        avatar: previewUrl,
      }));
  
      setAvatarUploading(true);
      setAvatarProgress(0);
      setAvatarSuccess(false);
  
      try {
  
        const completed = await uploadProfileMedia({
          file,
          mediaType: "avatar",
          onProgress: setAvatarProgress,
        });
  
        if (!completed?.original_url) {
          throw new Error(
            "Avatar upload completed but no URL was returned."
          );
        }
  
        const uploadedUrl = completed.original_url;
  
        await apiRequest("api/users/me/", {
          method: "PATCH",
          data: {
            avatar: uploadedUrl,
          },
        });
  
        setProfile((prev) =>
          prev
            ? {
                ...prev,
                avatar: uploadedUrl,
              }
            : prev
        );
  
        setUser((prev: any) => ({
          ...prev,
          avatar: uploadedUrl,
        }));
  
        setAvatarProgress(100);
        setAvatarSuccess(true);
  
        toast.success("Profile picture updated");
  
        setTimeout(() => {
          setAvatarSuccess(false);
          setAvatarUploading(false);
          setAvatarProgress(0);
  
          URL.revokeObjectURL(previewUrl);
        }, 700);
  
      } catch (err) {
        console.error("Avatar upload failed:", err);
  
        setProfile((prev) =>
          prev
            ? {
                ...prev,
                avatar: previousAvatar,
              }
            : prev
        );
  
        setUser((prev: any) => ({
          ...prev,
          avatar: previousAvatar,
        }));
  
        setAvatarUploading(false);
        setAvatarProgress(0);
        setAvatarSuccess(false);
  
        URL.revokeObjectURL(previewUrl);
  
        toast.error(
          err instanceof Error
            ? err.message
            : "Failed to update profile picture."
        );
      } finally {
        // Allow selecting the same file again
        target.value = "";
      }
    };
  
    input.click();
  };
  
  const handleChangeCover = () => {
    const input = document.createElement("input");
  
    input.type = "file";
    input.accept = "image/*";
  
    input.onchange = async (event: Event) => {
      const target = event.target as HTMLInputElement;
      const file = target.files?.[0];
  
      if (!file) return;
  
      if (coverUploading) {
        toast.error("Please wait for the current upload to finish.");
        return;
      }
  
      const previewUrl = URL.createObjectURL(file);
      const previousCover = profile?.cover_photo || "";
  
      setProfile((prev) =>
        prev
          ? {
              ...prev,
              cover_photo: previewUrl,
            }
          : prev
      );
  
      setUser((prev: any) => ({
        ...prev,
        cover_photo: previewUrl,
      }));
  
      setCoverUploading(true);
      setCoverProgress(0);
      setCoverSuccess(false);
  
      try {

        const completed = await uploadProfileMedia({
          file,
          mediaType: "cover",
          onProgress: setCoverProgress,
        });
  
        if (!completed?.original_url) {
          throw new Error(
            "Cover upload completed but no URL was returned."
          );
        }
  
        const uploadedUrl = completed.original_url;
  
        await apiRequest("api/users/me/", {
          method: "PATCH",
          data: {
            cover_photo: uploadedUrl,
          },
        });
  
        setProfile((prev) =>
          prev
            ? {
                ...prev,
                cover_photo: uploadedUrl,
              }
            : prev
        );
  
        setUser((prev: any) => ({
          ...prev,
          cover_photo: uploadedUrl,
        }));
  
        setCoverProgress(100);
        setCoverSuccess(true);
  
        toast.success("Cover photo updated");
  
        setTimeout(() => {
          setCoverSuccess(false);
          setCoverUploading(false);
          setCoverProgress(0);
  
          URL.revokeObjectURL(previewUrl);
        }, 700);
  
      } catch (err) {
        console.error("Cover upload failed:", err);
  
        setProfile((prev) =>
          prev
            ? {
                ...prev,
                cover_photo: previousCover,
              }
            : prev
        );
  
        setUser((prev: any) => ({
          ...prev,
          cover_photo: previousCover,
        }));
  
        setCoverUploading(false);
        setCoverProgress(0);
        setCoverSuccess(false);
  
        URL.revokeObjectURL(previewUrl);
  
        toast.error(
          err instanceof Error
            ? err.message
            : "Failed to update cover photo."
        );
      } finally {
        // Allow selecting the same file again
        target.value = "";
      }
    };
  
    input.click();
  };
  
  const handleStar = async () => {
    if (!profileUserId) return;

    try {
      const res = await starCreator(profileUserId) // or from API
      setRelationship(prev => ({
        ...prev,
        is_star: res.starred
      }))
    } catch (err) {
      console.error(err)
    }
  }
  
  const handleConnect = async () => {
    if (!profileUserId) return;

    try {
      const res = await connectUser(profileUserId)
  
      setRelationship(prev => ({
        ...prev,
        request_sent: true,
        is_connected: false
      }))
    } catch (err) {
      console.error(err)
    }
  }
  
  const handleOpenChat = async () => {
    if (!profileUserId) return;

    try {
      const res = await openPrivateChat(profileUserId);
  
      push(
        `/main/messages/chat/${res.chat.id}`
      );
    } catch (err) {
      console.error("Failed to open chat", err);
    }
  };

  const handleEditProfile = () => push('/main/edit-profile');

  const handlePostAction = async (
    action: string,
    postId: number
  ) => {
  
    switch (action) {
  
      // EDIT POST
      case 'edit':
        push(
          `/main/create-post?edit=true&postId=${postId}`
        );
        break;
  
      // DELETE POST
      case "delete_repost":
        try {
          await deletePostEverywhere(
            postId,
            "repost"
          );
      
          setPosts(prev =>
            prev.filter(
              (post: any) =>
                Number(post.id) !== Number(postId)
            )
          );
      
          toast.success("Repost deleted");
      
        } catch (err) {
          console.error(err);
          toast.error("Failed to delete repost");
        }
      
        break;
  
      case "delete_share":
        try {
          await deletePostEverywhere(
            postId,
            "share"
          );
      
          setPosts(prev =>
            prev.filter(
              (post: any) =>
                Number(post.id) !== Number(postId)
            )
          );
      
          toast.success("Share deleted");
      
        } catch (err) {
          console.error(err);
          toast.error("Failed to delete share");
        }
      
        break;
  
      case "delete":

        try {
      
          await deletePostEverywhere(postId);
      
          setPosts(prev =>
            prev.filter((post: any) => {
      
              if (post.id === postId) {
                return false;
              }
      
              if (
                post.type === "repost" &&
                (
                  post.post?.id === postId ||
                  post.post_id === postId
                )
              ) {
                return false;
              }
      
              return true;
            })
          );
      
          toast.success("Post deleted");
      
        } catch (err) {
          console.error(err);
        }
      
        break;
  
      // NORMAL REPOST
      case 'repost_normal':
  
        try {
  
          await apiRequest(
            `api/post/${postId}/repost/`,
            {
              method: 'POST',
              data: {
                type: 'normal',
              },
            }
          );
  
          alert("Reposted!");
  
        } catch (err) {
  
          console.error(err);
        }
  
        break;
  
      // QUOTE REPOST
      case 'repost_quote':
  
        push(`/main/repost/${postId}`);
  
        break;

      default:
        break;
    }
  };
  
  const websiteUrl = useMemo(() => {
    if (!profile?.website) {
      return null;
    }
  
    try {
      return websiteToUrl(
        profile.website
      );
    } catch {
      return null;
    }
  }, [profile?.website]);
  
  const websiteHost = useMemo(() => {
    if (!websiteUrl) {
      return "";
    }
  
    try {
      return new URL(
        websiteUrl
      ).hostname.replace(
        /^www\./,
        ""
      );
    } catch {
      return websiteUrl;
    }
  }, [websiteUrl]);

  if (loading)
    return (
      <div className="flex items-center justify-center h-screen">
        <Skeleton />
      </div>
    );

  return (
    <div className="max-w-3xl my-16 space-y-4">

      {/* Cover Photo */}
      <div className="relative h-40 overflow-hidden rounded-lg border border-gray-300 dark:border-gray-600 flex items-center justify-center hover:border-indigo-500 transition">
        {profile?.cover_photo
          ? <img src={profile?.cover_photo} alt="Cover" className="w-full h-full object-cover" />
          : <span className="text-gray-400 dark:text-gray-500 text-sm">Tribe Cover Photo</span>
        }
        {isMyProfile && (
          <button disabled={coverUploading} onClick={handleChangeCover} 
            className={`
              absolute bottom-0 right-0
              w-8 h-8
              bg-indigo-600
              rounded-full
              flex items-center justify-center
              transition
              hover:bg-indigo-700
              disabled:opacity-50
              disabled:cursor-not-allowed
            `}>
            <Camera className="w-4 h-4 text-white" />
          </button>
        )}
  
        {coverUploading && (
          <div
            className="absolute bottom-0 left-0 h-1.5 bg-indigo-600 rounded-r-full transition-all duration-150"
            style={{ width: `${coverProgress}%` }}
          />
        )}

        {coverSuccess && (
          <div className="absolute inset-0 bg-black/20 flex items-center justify-center">
            <div className="w-12 h-12 rounded-full bg-green-500 flex items-center justify-center text-white text-2xl font-bold shadow-lg">
              ✓
            </div>
          </div>
        )}
      </div>

      {/* Profile Info */}
      <div className="flex flex-col gap-3 p-4 bg-white dark:bg-gray-900 rounded-2xl shadow-sm">
        <div className="flex flex-row gap-4 items-center">
          <div className="relative w-24 h-24">
            {(avatarUploading || avatarSuccess) && (
              <svg
                className="absolute inset-0 w-24 h-24 -rotate-90"
                viewBox="0 0 100 100"
              >
                <circle
                  cx="50"
                  cy="50"
                  r="46"
                  stroke="#E5E7EB"
                  strokeWidth="4"
                  fill="none"
                />
          
                <circle
                  cx="50"
                  cy="50"
                  r="46"
                  stroke={avatarSuccess ? "#22C55E" : "#4F46E5"}
                  strokeWidth="4"
                  fill="none"
                  strokeLinecap="round"
                  strokeDasharray={289}
                  strokeDashoffset={
                    avatarSuccess
                      ? 0
                      : 289 - (289 * avatarProgress) / 100
                  }
                  className="transition-all duration-150"
                />
              </svg>
            )}
          
            {profile?.avatar ? (
              <img
                src={profile.avatar}
                alt={name}
                className="w-24 h-24 rounded-full object-cover"
              />
            ) : (
              <div className="w-24 h-24 rounded-full bg-gray-400 text-white flex items-center justify-center text-xl font-bold">
                {username.slice(0, 2).toUpperCase()}
              </div>
            )}
          
            {avatarUploading && (
              <div className="absolute inset-0 flex items-center justify-center">
                <span className="text-xs font-bold text-white bg-black/60 px-2 py-1 rounded-full">
                  {avatarProgress}%
                </span>
              </div>
            )}
          
            {avatarSuccess && (
              <div className="absolute inset-0 flex items-center justify-center">
                <div className="w-10 h-10 rounded-full bg-green-500 flex items-center justify-center text-white text-xl font-bold">
                  ✓
                </div>
              </div>
            )}
          
            {isMyProfile && (
              <button
                disabled={avatarUploading}
                onClick={handleChangeAvatar}
                className="absolute bottom-0 right-0 w-8 h-8 bg-indigo-600 rounded-full flex items-center justify-center hover:bg-indigo-700 transition disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <Camera className="w-4 h-4 text-white" />
              </button>
            )}
          </div>
          <div className="flex-1 flex flex-col gap-1 text-gray-800 dark:text-gray-200">
            <div className="flex items-center gap-2">
              <h1 className="text-xl font-medium">
                {profile?.full_name}
              </h1>
            
              {hasPremium && (
                <span
                  title="Tribe Premium"
                  aria-label="Tribe Premium"
                  className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-indigo-600 text-white shadow-sm"
                >
                  <Crown className="h-3.5 w-3.5" />
                </span>
              )}
            </div>
            <p className="text-xs font-bold">@{name}</p>
            {profile?.bio && <p className="text-gray-500 dark:text-gray-400 text-sm">{profile?.bio}</p>}
            <div className="grid grid-cols-3 gap-2 mt-2 text-sm text-gray-500 dark:text-gray-400">
              <div><span className="font-semibold">{profile?.posts}</span> Posts</div>
              {isMyProfile ? (
                <AppLink
                  prefetch={false}
                  href="/main/stars/received"
                  className="flex items-center gap-1"
                >
                  <Star className="w-4 h-4 text-yellow-400" />
                  <span className="font-semibold">
                    {formatCount(profile?.stars ?? 0)}
                  </span>{" "}
                  Stars
                </AppLink>
              ) : (
                <div className="flex items-center gap-1">
                  <Star className="w-4 h-4 text-yellow-400" />
                  <span className="font-semibold">
                    {formatCount(profile?.stars ?? 0)}
                  </span>{" "}
                  Stars
                </div>
              )}
            
              {isMyProfile ? (
                <AppLink
                  prefetch={false}
                  href="/main/stars/sent"
                >
                  <span className="font-semibold">
                    {formatCount(profile?.starredBy ?? 0)}
                  </span>{" "}
                  Starred
                </AppLink>
              ) : (
                <div>
                  <span className="font-semibold">
                    {formatCount(profile?.starredBy ?? 0)}
                  </span>{" "}
                  Starred
                </div>
              )}
            </div>
          </div>
        </div>

        {websiteUrl && (
          <a href={websiteUrl} target="_blank" rel="noopener noreferrer" className="text-indigo-600">
            {websiteHost}
          </a>
        )}
        {isFoundingCreator && (
          <FoundingBadge size="sm" />
        )}

        <div className="flex gap-3">

          {isMyProfile && (
            <button onClick={handleEditProfile}
              className="px-4 py-2 border border-indigo-600 text-indigo-600 rounded-lg">
              Edit Profile
            </button>
          )}
        
          {!relationship.is_me && (
            <>
              {/* CONNECTED */}
              {relationship.is_connected && (
                <button onClick={handleOpenChat} className="px-4 py-2 bg-indigo-600 text-white rounded-lg">
                  <Send />
                </button>
              )}
          
              {/* REQUEST SENT */}
              {!relationship.is_connected && relationship.request_sent && (
                <button disabled className="px-4 py-2 bg-gray-500 text-white rounded-lg">
                  Request Sent
                </button>
              )}
          
              {/* DEFAULT CONNECT */}
              {!relationship.is_connected &&
                !relationship.request_sent && (
                  <button
                    onClick={handleConnect}
                    className="px-4 py-2 bg-indigo-600 text-white rounded-lg"
                  >
                    Connect
                  </button>
              )}
          
              {/* STAR BUTTON */}
              <button
                onClick={() => {
                  if (relationship.is_star) {
                    setShowUnstarModal(true);
                  } else {
                    handleStar();
                  }
                }}
                className={`px-4 py-2 rounded-lg ${
                  relationship.is_star ? 'bg-yellow-500' : 'bg-indigo-600'
                }`}
              >
                {relationship.is_star ? '⭐' : 'Star'}
              </button>
            </>
          )}
        </div>
      </div>

      {/* Filter Tabs */}
      <div className="flex justify-center gap-4 bg-white dark:bg-gray-900 p-2 rounded-2xl shadow-sm">
        <button
          className={`p-2 rounded-lg ${
            filter === 'all'
              ? 'bg-indigo-600 text-white'
              : 'text-gray-500 dark:text-gray-400'
          }`}
          onClick={() => setFilter('all')}
          title="All posts"
          aria-label="All posts"
        >
          <Home className="w-5 h-5" />
        </button>
      
        <button
          className={`p-2 rounded-lg ${
            filter === 'images'
              ? 'bg-indigo-600 text-white'
              : 'text-gray-500 dark:text-gray-400'
          }`}
          onClick={() => setFilter('images')}
          title="Images"
          aria-label="Images"
        >
          <Image className="w-5 h-5" />
        </button>
      
        <button
          className={`p-2 rounded-lg ${
            filter === 'videos'
              ? 'bg-indigo-600 text-white'
              : 'text-gray-500 dark:text-gray-400'
          }`}
          onClick={() => setFilter('videos')}
          title="Videos"
          aria-label="Videos"
        >
          <Video className="w-5 h-5" />
        </button>
      
        {hasPremium && (
          <AppLink
            href={`/main/premium/creator/public/${username}/premium`}
            className="p-2 rounded-lg text-yellow-500 hover:bg-yellow-50 dark:hover:bg-gray-800 transition"
            title="Premium products"
            aria-label="Premium products"
          >
            <Crown className="w-5 h-5" />
          </AppLink>
        )}
      </div>

    {/* Posts */}
    {isPrivate && !isMyProfile ? (
      <div className="flex flex-col items-center justify-center py-16 text-center">
        <div className="text-5xl">🔒</div>
    
        <h2 className="text-xl font-bold mt-4">
          This profile is private
        </h2>
    
        <p className="text-gray-500 mt-2">
          You need permission to view this user's posts.
        </p>
      </div>
    ) : (
      <DndContext
        collisionDetection={closestCenter}
        onDragEnd={handleDragEnd}
      >
        {/* ---------------- PINNED POSTS ---------------- */}
        <SortableContext
          items={pinnedPosts.map((p) => p.id)}
          strategy={verticalListSortingStrategy}
        >
          {pinnedPosts.map((post) => (
            <SortablePinnedPost
              key={post.id}
              post={post}
            >
              {post.content_type === "short_video" ? (
                <ReelCard
                  post={post}
                />
              ) : (
                <PostCard
                  post={post}
                  videoRef={videoRef}
                  currentUser={currentUser}
                  isMyProfile={isMyProfile}
                  handlePostAction={handlePostAction}
                  showManageButtons={isMyProfile}
                  hideStarButton={true}
                  showJoinButton={false}
                  onToggleProfilePin={handleTogglePin}
                  isPinnedDraggable={true}
                  canEdit={true}
                  canRepost={true}
                  canDelete={true}
                  onDelete={(id: number) => {
                    setPosts(prev =>
                      prev.filter(p => p.id !== id)
                    )
                  }}
                  onViewed={() => {
                    setPosts(prev =>
                      prev.map(p =>
                        p.id === post.id
                          ? {
                              ...p,
                              views_count:
                                (p.views_count || 0) + 1
                            }
                          : p
                      )
                    )
                  }}
                />
              )}
            </SortablePinnedPost>
          ))}
        </SortableContext>
      
        {/* ---------------- NORMAL POSTS ---------------- */}
        {(
          <>
            {/* Posts section */}
            {normalPosts.length === 0 ? (
              <p className="text-center text-gray-500 dark:text-gray-400 mt-4">
                No posts yet.
              </p>
            ) : (
              normalPosts.map((item) => {
    
                if (!item) return null;
    
                // REPOST
                if (item.type === "repost") {
                  return (
                    <RepostCard
                      key={`repost-${item.id}`}
                      repost={item}
                      currentUser={currentUser}
                      handlePostAction={handlePostAction}
                      starredUserIds={starredUserIds}
                      hideStarButton={true}
                    />
                  );
                }
              
                // SHORT VIDEO
                if (item.content_type === "short_video") {
                  return (
                    <ReelCard
                      key={item.id}
                      post={item}
                    />
                  );
                }
              
                // NORMAL POST
                return (
                  <PostCard
                    key={item.id}
              
                    post={item}
              
                    videoRef={videoRef}
              
                    currentUser={currentUser}
              
                    isMyProfile={isMyProfile}
              
                    handlePostAction={
                      handlePostAction
                    }
              
                    showManageButtons={
                      isMyProfile
                    }
              
                    canEdit={true}
              
                    canRepost={true}
              
                    canDelete={true}
              
                    hideStarButton={true}
              
                    showJoinButton={false}
              
                    showPinnedLabel={false}
              
                    isPinnedDraggable={false}
              
                    onToggleProfilePin={
                      handleTogglePin
                    }
              
                    onDelete={(id: number) => {
              
                      setPosts(prev =>
                        prev.filter(
                          p => p.id !== id
                        )
                      )
              
                    }}
              
                    onViewed={() => {
              
                      setPosts(prev =>
                        prev.map(p =>
                          p.id === item.id
                            ? {
                                ...p,
              
                                views_count:
                                  (
                                    p.views_count || 0
                                  ) + 1
                              }
                            : p
                        )
                      )
              
                    }}
                  />
                );
              })
            )}
          </>
        )}
      </DndContext>
    )}

    {showUnstarModal && (
      <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
        <div className="bg-indigo-200 dark:bg-indigo-700 p-6 rounded-xl w-80 text-center">
          <h2 className="text-lg text-gray-700 dark:text-gray-300 font-semibold mb-4">
            Unstar this user?
          </h2>
    
          <div className="flex justify-center gap-4">
            <button
              onClick={() => setShowUnstarModal(false)}
              className="px-4 py-2 bg-gray-300 text-gray-700 rounded-lg"
            >
              Cancel
            </button>
    
            <button
              onClick={async () => {
                await handleStar();
                setShowUnstarModal(false);
              }}
              className="px-4 py-2 bg-red-500 text-white rounded-lg"
            >
              Unstar
            </button>
          </div>
        </div>
      </div>
    )}

      <div className="flex justify-center py-4">
        {nextPage && !isPrivate && (
          <div className="flex justify-center py-6">
            <button
              type="button"
              disabled={loadingMore}
              onClick={() => {
                if (!nextPage) {
                  return;
                }
  
                try {
                  const url =
                    new URL(
                      nextPage,
                      window.location.origin
                    );
  
                  const page =
                    url.searchParams.get(
                      "page"
                    );
  
                  if (page) {
                    fetchPosts(page);
                  }
                } catch (err) {
                  console.error(
                    "Invalid pagination URL:",
                    err
                  );
                }
              }}
              className="
                px-5 py-2
                rounded-lg
                bg-indigo-600
                text-white
                hover:bg-indigo-700
                disabled:opacity-50
                disabled:cursor-not-allowed
              "
            >
              {loadingMore
                ? "Loading..."
                : "Load more"}
            </button>
          </div>
        )}
  
        {/* End of posts */}
        {!loadingMore &&
          !nextPage &&
          filteredPosts.length > 0 && (
            <p className="text-center text-xs text-gray-400 py-6">
              You've reached the end.
            </p>
          )}
  
        {loadingMore && (
          <div className="flex justify-center py-6">
            <div className="w-6 h-6 border-2 border-indigo-600 border-t-transparent rounded-full animate-spin" />
          </div>
        )}
      </div>
    </div>
  );
}