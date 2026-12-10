import {
  useState,
  useContext,
} from "react";

import {
  useLocalSearchParams,
} from "expo-router";
import * as Crypto from "expo-crypto";

import {
  Alert,
  Image,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
} from "react-native";

import { VideoView, useVideoPlayer } from "expo-video";
import {
  normalizeNativeMediaFile,
} from "@/utils/chat/nativeMediaFile";

import AppLink from "@/components/AppLink";
import ButtonLoader from "@/components/ButtonLoader";
import Skeleton from "@/components/Skeleton";
import {
  useMediaPicker,
} from "@/components/media/GlobalMediaPickerContext";

import {
  type StoredPostUploadJob,
} from "@/lib/postUploadDB";

import {
  useNavigation,
} from "@/utils/useNavigation";

import {
  useNetwork,
} from "@/components/networkConnection/NetworkContext";

import {
  useCommunityPermissions,
} from "@/hooks/createPost/useCommunityPermissions";

import {
  useEditPost,
} from "@/hooks/createPost/useEditPost";

import {
  usePostMedia,
} from "@/hooks/createPost/usePostMedia";

import {
  usePostDraft,
} from "@/hooks/createPost/usePostDraft";

import {
  useMediaUpload,
  getFileKey,
} from "@/hooks/createPost/useMediaUpload";

import {
  usePostUpload,
} from "@/components/PostUploadProvider";

import {
  deletePostDraft,
} from "@/lib/messageDB";

import {
  UserContext,
} from "@/components/UserContext";

import {
  updateFeedPost,
} from "@/lib/feedDb";

import type {
  UploadedMedia,
} from "@/utils/media";

type ExistingVideo = {
  url: string;
  thumbnail?: string;
};

function createClientPostId(): string {
  return Crypto.randomUUID();
}

function createId() {
  try {
    if (
      typeof crypto !== "undefined" &&
      typeof crypto.randomUUID === "function"
    ) {
      return crypto.randomUUID();
    }
  } catch {}

  return `${Date.now()}-${Math.random()
    .toString(36)
    .slice(2)}-${Math.random()
    .toString(36)
    .slice(2)}`;
}

function getImageSource(file: any) {
  if (typeof file === "string") {
    return {
      uri: file,
    };
  }

  if (file?.uri) {
    return {
      uri: file.uri,
    };
  }

  if (file?.url) {
    return {
      uri: file.url,
    };
  }

  return undefined;
}

function getVideoUri(video: any) {
  if (!video) {
    return undefined;
  }

  if (typeof video === "string") {
    return video;
  }

  return (
    video?.uri ||
    video?.url ||
    undefined
  );
}

function getVideoPoster(video: any) {
  if (!video) {
    return undefined;
  }

  if (
    typeof video === "object" &&
    video.thumbnail
  ) {
    return video.thumbnail;
  }

  return undefined;
}

function NativeVideoPreview({
  uri,
  poster,
  reel,
}: {
  uri: string;
  poster?: string;
  reel: boolean;
}) {
  const player =
    useVideoPlayer(
      uri,
      (player) => {
        player.loop = false;
      },
    );

  return (
    <View
      className={`w-full overflow-hidden rounded-lg bg-black ${
        reel
          ? "h-[500px]"
          : "h-48"
      }`}
    >
      <VideoView
        player={player}
        nativeControls
        contentFit={
          reel
            ? "cover"
            : "contain"
        }
        style={{
          width: "100%",
          height: "100%",
        }}
      />

      {poster && (
        <View className="absolute inset-0 -z-10">
          <Image
            source={{
              uri: poster,
            }}
            className="h-full w-full"
            resizeMode={
              reel
                ? "cover"
                : "contain"
            }
          />
        </View>
      )}
    </View>
  );
}

export default function CreatePostPage() {
  const searchParams =
    useLocalSearchParams<{
      draftId?: string;
      edit?: string;
      postId?: string;
      mode?: string;
      communityId?: string;
    }>();

  const { isOnline } =
    useNetwork();

  const {
    user,
  } = useContext(UserContext)!;

  const { push } =
    useNavigation();

  const {
    enqueuePost,
  } = usePostUpload();
  
  const {
    openMediaPicker,
  } = useMediaPicker();

  const draftId =
    Array.isArray(searchParams.draftId)
      ? searchParams.draftId[0]
      : searchParams.draftId;

  const isEdit =
    searchParams.edit === "true";

  const postId =
    Array.isArray(searchParams.postId)
      ? searchParams.postId[0]
      : searchParams.postId;

  const modeParam =
    Array.isArray(searchParams.mode)
      ? searchParams.mode[0]
      : searchParams.mode;

  const communityIdParam =
    Array.isArray(
      searchParams.communityId,
    )
      ? searchParams.communityId[0]
      : searchParams.communityId;

  const [
    content,
    setContent,
  ] = useState("");

  const [
    loading,
    setLoading,
  ] = useState(false);

  const [
    mode,
    setMode,
  ] = useState<
    "global" |
    "community" |
    "reel"
  >(
    modeParam === "reel"
      ? "reel"
      : modeParam === "community"
        ? "community"
        : "global",
  );

  const [
    selectedCommunity,
    setSelectedCommunity,
  ] = useState<number | null>(
    communityIdParam
      ? Number(
          communityIdParam,
        )
      : null,
  );

  const isGlobal =
    mode === "global";

  const isCommunity =
    mode === "community";

  const isReel =
    mode === "reel";

  const {
    communityData,
    permissions,
    loadingCommunity,
  } =
    useCommunityPermissions({
      selectedCommunity,
      setMode,
    });

  const allowReel =
    permissions.allow_reels;

  const allowVideo =
    isGlobal ||
    isReel ||
    permissions.allow_videos ||
    allowReel;

  const {
    imageFiles,
    imageUrls,
    video,
    videoPreview,
    previewImages,

    setImageFiles,
    setImageUrls,
    setVideo,
    setVideoPreview,

    handleImagesChange,
    handleVideoChange,

    removeImage,
    removeVideo,

    clearMedia,
  } =
    usePostMedia({
      allowImages: true,
      allowVideo,
      maxImages: 15,
    });
  
  const handleAddVideo = async () => {
    if (
      imageFiles.length > 0 ||
      imageUrls.length > 0
    ) {
      return;
    }
  
    if (!allowVideo && !allowReel) {
      showError(
        "Video uploads are not allowed here."
      );
      return;
    }
  
    try {
      const media = await openMediaPicker({
        type: "video",
      });
  
      if (!media) {
        return;
      }
  
      if (media.type !== "video") {
        showError(
          "Please select a video."
        );
        return;
      }
  
      handleVideoChange({
        uri: media.uri,
        name: media.name,
        type: media.mimeType || "video/mp4",
        size: media.size,
      });
  
    } catch (error) {
      console.error(
        "[CreatePost] Video selection failed:",
        error
      );
  
      showError(
        "Could not select video."
      );
    }
  };
  
  const handleAddImages = async () => {
    if (video) return;
  
    const remaining =
      15 - previewImages.length;
  
    if (remaining <= 0) return;
  
    const media = await openMediaPicker({
      type: "image",
      multiple: true,
    });
  
    if (!media) return;
  
    handleImagesChange(
      media.slice(0, remaining).map((item) => ({
        uri: item.uri,
        name: item.name,
        type: item.mimeType || "image/jpeg",
        size: item.size,
      }))
    );
  };

  const {
    fileProgress,
    setUploadedMedia,
  } =
    useMediaUpload({
      content,
      imageFiles,
      imageUrls,
      video,
      selectedCommunity,
      isReel,
      isOnline,
    });

  const {
    draftCount,
    saveDraft,
    prepareForManualDraft,
    finishManualDraftSave,
  } =
    usePostDraft({
      isEdit,
      draftId,

      content,
      imageFiles,
      imageUrls,
      video,

      selectedCommunity,
      communityData,
      isOnline,

      setContent,
      setImageFiles,
      setImageUrls,
      setVideo,
      setVideoPreview,
      setSelectedCommunity,
    });

  useEditPost({
    isEdit,
    postId,

    setContent,
    setSelectedCommunity,
    setMode,

    setVideo,
    setVideoPreview,

    setImageUrls,
    setImageFiles,

    setUploadedMedia,
  });

  const showError =
    (message: string) => {
      Alert.alert(
        "Create Post",
        message,
      );
    };

  const showSuccess =
    (message: string) => {
      Alert.alert(
        "Create Post",
        message,
      );
    };

  const handleSaveDraft = async () => {
    if (
      !content.trim() &&
      imageFiles.length === 0 &&
      imageUrls.length === 0 &&
      !video
    ) {
      showError("Nothing to save as draft");
      return;
    }
  
    prepareForManualDraft();
  
    try {
      const saved = await saveDraft();
  
      if (!saved) {
        showError("Draft is already being saved.");
        return;
      }
  
      setContent("");
      clearMedia();
      setUploadedMedia([]);
  
      showSuccess("Draft saved");
    } catch (error) {
      console.error(
        "Save draft failed:",
        error
      );
  
      showError("Could not save draft.");
    } finally {
      finishManualDraftSave();
    }
  };

  const getPostFiles =
    (): any[] => {
      const files: any[] = [];

      for (
        const item of imageFiles
      ) {
        if (item) {
          files.push(item);
        }
      }

      if (video) {
        files.push(video);
      }

      return files;
    };

  const queuePost =
    async () => {
      console.log(
        "[CreatePost][1] queuePost() START",
        {
          isEdit,
          isOnline,
          userId: user?.id,
          contentLength:
            content.length,
          imageFilesCount:
            imageFiles.length,
          imageUrlsCount:
            imageUrls.length,
          hasVideo: !!video,
          mode,
          selectedCommunity,
        },
      );

      const hasText =
        content.trim().length > 0;

      const hasImages =
        imageFiles.length > 0 ||
        imageUrls.length > 0;

      const hasVideo =
        !!video;

      console.log(
        "[CreatePost][2] Content validation",
        {
          hasText,
          hasImages,
          hasVideo,
        },
      );

      if (
        !hasText &&
        !hasImages &&
        !hasVideo
      ) {
        console.warn(
          "[CreatePost] STOP: empty post",
        );

        showError(
          "Write something or attach media.",
        );

        return;
      }

      if (
        (
          mode === "community" ||
          mode === "reel"
        ) &&
        !selectedCommunity
      ) {
        console.warn(
          "[CreatePost] STOP: missing community",
        );

        showError(
          "Please select a community.",
        );

        return;
      }

      if (
        !isEdit &&
        imageUrls.length > 0
      ) {
        console.warn(
          "[CreatePost] STOP: create post contains remote imageUrls",
          imageUrls,
        );

        showError(
          "Please use uploaded files for a new post.",
        );

        return;
      }

      const files =
        getPostFiles();

      console.log(
        "[CreatePost][3] Files collected",
        files.map((file: any) => ({
          name:
            file?.name ||
            file?.fileName,
          type:
            file?.type ||
            file?.mimeType,
          size:
            file?.size ||
            file?.fileSize,
          lastModified:
            file?.lastModified,
        })),
      );

      const contentType =
        video
          ? isReel
            ? "short_video"
            : "long_video"
          : files.length > 0
            ? "image"
            : "text";

      console.log(
        "[CreatePost][4] Content type",
        {
          contentType,
          fileCount:
            files.length,
          isReel,
        },
      );

      prepareForManualDraft();

      try {
        console.log(
          "[CreatePost][5] Generating IDs...",
        );

        const jobId =
          createId();
  
        const clientPostId =
          createClientPostId();

        const ownerId =
          user.id;
  
        // Normalize native files before storing them in SQLite.
        const normalizedFiles = await Promise.all(
          files.map(async (file: any) => {
            const normalized =
              await normalizeNativeMediaFile(file);
        
            console.log(
              "[CreatePost][FILE NORMALIZED]",
              {
                name: normalized.name,
                uri: normalized.uri,
                type: normalized.type,
                size: normalized.size,
              },
            );
        
            return normalized;
          }),
        );

        console.log(
          "[CreatePost][6] IDs generated",
          {
            jobId,
            clientPostId,
            ownerId,
            ownerIdString:
              String(ownerId),
          },
        );

        const job:
          StoredPostUploadJob =
          {
            job_id: jobId,

            owner_id:
              String(ownerId),

            client_post_id:
              clientPostId,

            content,

            mode,

            content_type:
              contentType,

            selected_community:
              selectedCommunity,

            community_name:
              communityData?.name ||
              "",

            tribe_name:
              communityData?.tribe
                ?.name || "",

            media: normalizedFiles.map((file) => ({
              media_key: createId(),
            
              file,
            
              file_name: file.name,
            
              file_type: file.type,
            
              file_size: file.size,
            
              file_last_modified:
                file.lastModified || Date.now(),
            
              media_type:
                file.type.startsWith("video/")
                  ? "video"
                  : "image",
            
              status: "queued",
            
              progress: 0,
            
              uploaded_parts: [],
            })),

            status:
              "queued",

            progress: 0,

            retry_count: 0,

            is_draft: false,

            created_at:
              Date.now(),

            updated_at:
              Date.now(),
          };

        console.log(
          "[CreatePost][7] JOB CREATED",
          {
            jobId:
              job.job_id,
            ownerId:
              job.owner_id,
            clientPostId:
              job.client_post_id,
            status:
              job.status,
            contentType:
              job.content_type,
            mediaCount:
              job.media.length,
          },
        );

        console.log(
          "[CreatePost][8] Calling enqueuePost()...",
        );

        const createdJob =
          await enqueuePost(
            job,
          );

        console.log(
          "[CreatePost][9] enqueuePost() RETURNED",
          {
            jobId:
              createdJob.job_id,
            status:
              createdJob.status,
            progress:
              createdJob.progress,
          },
        );

        setContent("");

        clearMedia();

        setUploadedMedia([]);

        console.log(
          "[CreatePost][10] Composer cleared",
        );

        await deletePostDraft(
          selectedCommunity
            ? `auto-community-${selectedCommunity}`
            : "auto-global",
        );

        if (draftId) {
          await deletePostDraft(
            draftId,
          );
        }

        console.log(
          "[CreatePost][11] Draft cleanup complete",
        );

        showSuccess(
          isOnline
            ? "Post queued. Uploading in the background."
            : "Post queued. It will publish when you're back online.",
        );

        console.log(
          "[CreatePost][12] queuePost() SUCCESS",
          {
            jobId:
              createdJob.job_id,
          },
        );
      } catch (error) {
        console.error(
          "[CreatePost][ERROR] queuePost() FAILED",
          error,
        );

        showError(
          error instanceof Error
            ? error.message
            : "Could not queue post.",
        );
      } finally {
        finishManualDraftSave();

        console.log(
          "[CreatePost][13] queuePost() FINALLY",
        );
      }
    };

  const updateExistingPost =
    async () => {
      if (!postId) {
        throw new Error(
          "Missing post ID.",
        );
      }

      if (!isOnline) {
        throw new Error(
          "Reconnect to update this post.",
        );
      }

      const media:
        UploadedMedia[] = [];

      const {
        apiRequest,
      } = await import(
        "@/utils/api"
      );

      const contentType =
        video
          ? isReel
            ? "short_video"
            : "long_video"
          : imageUrls.length > 0
            ? "image"
            : "text";

      const payload = {
        caption:
          content.trim(),

        content_type:
          contentType,

        media_files:
          media,

        community:
          selectedCommunity,
      };

      const updatedPost =
        await apiRequest(
          `api/post/${postId}/`,
          {
            method: "PUT",
            data: payload,
          },
        );

      const numericPostId =
        Number(postId);

      if (
        !Number.isFinite(
          numericPostId,
        )
      ) {
        throw new Error(
          "Invalid post ID.",
        );
      }

      await updateFeedPost(
        numericPostId,
        {
          ...updatedPost,
          caption:
            updatedPost.caption,
          media_files:
            updatedPost.media_files,
          updated_at:
            updatedPost.updated_at,
          is_edited: true,
        },
      );

      showSuccess(
        "Post updated!",
      );

      push(
        "/main/home",
      );
    };

  const handlePost =
    async () => {
      if (loading) {
        return;
      }

      setLoading(true);

      try {
        if (isEdit) {
          await updateExistingPost();
          return;
        }

        await queuePost();
      } catch (error) {
        console.error(
          "[CreatePost] Post error:",
          error,
        );

        showError(
          error instanceof Error
            ? error.message
            : "Could not create post.",
        );
      } finally {
        setLoading(false);
      }
    };

  const renderProgressBar =
    (file: any) => {
      const progress =
        fileProgress[
          getFileKey(file)
        ] || 0;

      return (
        <View
          key={getFileKey(file)}
          className="mt-1 h-2 w-full overflow-hidden rounded-full bg-gray-200 dark:bg-gray-700"
        >
          <View
            className="h-2 rounded-full bg-indigo-600"
            style={{
              width: `${progress}%`,
            }}
          />
        </View>
      );
    };

  if (loadingCommunity) {
    return <Skeleton />;
  }

  return (
    <View className="flex-1 bg-gray-100 dark:bg-gray-900">
      <ScrollView
        className="flex-1"
        contentContainerStyle={{
          paddingHorizontal: 16,
          paddingTop: 60,
          paddingBottom: 40,
        }}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={
          false
        }
      >
        <View className="w-full max-w-3xl self-center">
          {/* HEADER */}

          <View className="mb-4 flex-row items-center justify-between">
            <Text className="flex-1 text-2xl font-bold text-gray-900 dark:text-gray-100">
              {isEdit
                ? allowReel
                  ? `Edit ${
                      communityData
                        ?.tribe
                        ?.name
                    } Post`
                  : selectedCommunity
                    ? `Edit ${
                        communityData
                          ?.name
                      } Post`
                    : "Edit Post"
                : allowReel
                  ? `Create ${
                      communityData
                        ?.tribe
                        ?.name
                    } Post`
                  : selectedCommunity
                    ? `Create ${
                        communityData
                          ?.name
                      } Post`
                    : "Create Post"}
            </Text>

            <AppLink
              href="/main/draft"
              className="ml-3 rounded-xl border border-gray-300 px-3 py-2 dark:border-gray-700"
            >
              <Text className="font-bold text-gray-700 dark:text-gray-200">
                Drafts • {draftCount}
              </Text>
            </AppLink>
          </View>

          <View className="rounded-2xl bg-white p-4 shadow-sm dark:bg-gray-900">
            {/* MODE SWITCH */}

            <View className="mb-3 flex-row flex-wrap gap-2">
              {isGlobal && (
                <Pressable
                  onPress={() => {
                    setMode(
                      "global",
                    );
                    setSelectedCommunity(
                      null,
                    );
                  }}
                  className="rounded-full bg-indigo-600 px-4 py-2 active:opacity-80"
                >
                  <Text className="font-medium text-white">
                    Global
                  </Text>
                </Pressable>
              )}

              {isCommunity && (
                <Pressable
                  onPress={() => {
                    setMode(
                      "community",
                    );
                  }}
                  className="rounded-full bg-indigo-600 px-4 py-2 active:opacity-80"
                >
                  <Text className="font-medium text-white">
                    Community
                  </Text>
                </Pressable>
              )}

              {isReel &&
                allowReel && (
                  <Pressable
                    onPress={() => {
                      setMode(
                        "reel",
                      );
                    }}
                    className="rounded-full bg-indigo-600 px-4 py-2 active:opacity-80"
                  >
                    <Text className="font-medium text-white">
                      {`${communityData?.tribe?.name} Post`}
                    </Text>
                  </Pressable>
                )}
            </View>

            {/* NETWORK INFORMATION */}

            {!isOnline && (
              <View className="mb-3 rounded-2xl border border-amber-200 bg-amber-50 p-4 dark:border-amber-900/50 dark:bg-amber-950/40">
                <View className="flex-row items-start">
                  <View className="mr-3 h-10 w-10 shrink-0 items-center justify-center rounded-full bg-amber-100 dark:bg-amber-900/50">
                    <Text className="text-lg text-amber-600 dark:text-amber-400">
                      ⚠
                    </Text>
                  </View>

                  <View className="flex-1">
                    <Text className="font-semibold text-amber-900 dark:text-amber-200">
                      You're offline
                    </Text>

                    <Text className="mt-1 text-sm text-amber-800/80 dark:text-amber-300/80">
                      You can still press Post.
                      Tribe will keep the
                      post in the background
                      queue and publish it when
                      your connection returns.
                    </Text>
                  </View>
                </View>
              </View>
            )}

            {/* TEXT */}

            <TextInput
              value={content}
              onChangeText={
                setContent
              }
              placeholder="What's happening in your tribe?"
              placeholderTextColor="#9ca3af"
              multiline
              textAlignVertical="top"
              className="min-h-[120px] w-full rounded-xl border border-gray-300 bg-gray-100 p-3 text-base text-gray-900 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-100"
            />

            {/* IMAGES */}

{previewImages.length > 0 && (
<View className="mt-4 flex-row flex-wrap">

{previewImages.map(
  (file: any, idx: number) => {
    const source = getImageSource(file);

    return (
      <View
        key={`${file?.uri || file?.url || idx}-${idx}`}
        className="relative mb-2 px-1"
        style={{
          width: "33.333333%",
        }}
      >
        <View
          className="relative w-full overflow-hidden rounded-lg bg-gray-200 dark:bg-gray-800"
          style={{
            aspectRatio: 1,
          }}
        >
          {source ? (
            <Image
              source={source}
              className="h-full w-full"
              resizeMode="cover"
            />
          ) : (
            <View className="h-full w-full items-center justify-center">
              <Text className="text-xs text-gray-500">
                Preview unavailable
              </Text>
            </View>
          )}

          {/* REMOVE IMAGE */}

          <Pressable
            onPress={() => {
              if (
                typeof file !== "string" &&
                file?.uri
              ) {
                const imageFileIndex =
                  imageFiles.findIndex(
                    (item: any) =>
                      item?.uri === file.uri
                  );

                if (imageFileIndex !== -1) {
                  removeImage(imageFileIndex);
                  return;
                }
              }

              if (typeof file === "string") {
                setImageUrls((prev) =>
                  prev.filter(
                    (_, i) => i !== idx
                  )
                );
                return;
              }

              const remoteIndex =
                idx - imageFiles.length;

              setImageUrls((prev) =>
                prev.filter(
                  (_, i) => i !== remoteIndex
                )
              );
            }}
            className="absolute right-2 top-2 h-7 w-7 items-center justify-center rounded-full bg-black/70"
            hitSlop={5}
          >
            <Text className="text-base font-bold text-white">
              ×
            </Text>
          </Pressable>
        </View>

        {/* UPLOAD PROGRESS */}

        {file &&
          typeof file !== "string" &&
          renderProgressBar(file)}
      </View>
    );
  }
)}

  </View>
)}

            {/* VIDEO */}

            {video && (
              <View className="relative mt-3">
                {getVideoUri(
                  video,
                ) ? (
                  <NativeVideoPreview
                    uri={
                      getVideoUri(
                        video,
                      )!
                    }
                    poster={
                      getVideoPoster(
                        video,
                      )
                    }
                    reel={
                      allowReel
                    }
                  />
                ) : (
                  <View className="h-48 items-center justify-center rounded-lg bg-gray-200 dark:bg-gray-800">
                    <Text className="text-gray-500">
                      Video preview unavailable
                    </Text>
                  </View>
                )}

                <Pressable
                  onPress={
                    removeVideo
                  }
                  className="absolute right-2 top-2 h-7 w-7 items-center justify-center rounded-full bg-gray-800/80 active:bg-red-600"
                >
                  <Text className="text-lg leading-none text-white">
                    ×
                  </Text>
                </Pressable>

                {video &&
                  renderProgressBar(
                    video,
                  )}
              </View>
            )}

            {/* MEDIA BUTTONS */}

            <View className="mt-6 flex-row gap-3">
            
              {/* ADD IMAGES */}
            
              {previewImages.length < 15 && (
                <Pressable
                  onPress={handleAddImages}
                  disabled={!!video}
                  className={`flex-1 items-center justify-center rounded-lg border-2 border-dashed p-3 ${
                    video
                      ? "opacity-50"
                      : "active:border-indigo-500"
                  }`}
                >
                  <Text className="text-center text-sm text-gray-500 dark:text-gray-400">
                    {previewImages.length > 0
                      ? `Add Images ${previewImages.length}/15`
                      : "Add Images"}
                  </Text>
                </Pressable>
              )}
            
              {/* ADD VIDEO / REEL */}
            
              <Pressable
                onPress={handleAddVideo}
                disabled={
                  imageFiles.length > 0 ||
                  imageUrls.length > 0 ||
                  (!allowVideo && !allowReel)
                }
                className={`flex-1 items-center justify-center rounded-lg border-2 border-dashed p-3 ${
                  imageFiles.length > 0 ||
                  imageUrls.length > 0 ||
                  (!allowVideo && !allowReel)
                    ? "opacity-50"
                    : "active:border-indigo-500"
                }`}
              >
                <Text className="text-center text-sm text-gray-500 dark:text-gray-400">
                  {allowReel
                    ? "Add Reel"
                    : "Add Video"}
                </Text>
              </Pressable>
            
            </View>

            {/* ACTIONS */}

            <View className="mt-3 flex-row gap-3">
              <Pressable
                onPress={
                  handleSaveDraft
                }
                className="flex-1 items-center rounded-lg border border-gray-300 py-3 active:opacity-70 dark:border-gray-700"
              >
                <Text className="font-medium text-gray-700 dark:text-white">
                  Save Draft
                </Text>
              </Pressable>

              <Pressable
                onPress={
                  handlePost
                }
                disabled={loading}
                className={`flex-1 items-center rounded-lg bg-indigo-600 py-3 ${
                  loading
                    ? "opacity-60"
                    : "active:bg-indigo-700"
                }`}
              >
                {loading ? (
                  <ButtonLoader />
                ) : (
                  <Text className="font-medium text-white">
                    {isEdit
                      ? "Update Post"
                      : "Post"}
                  </Text>
                )}
              </Pressable>
            </View>
          </View>
        </View>
      </ScrollView>
    </View>
  );
}