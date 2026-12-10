import React, { useEffect, useState } from "react";
import {
  ActivityIndicator,
  Image,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
} from "react-native";
import {
  useMediaPicker,
} from "@/components/media/GlobalMediaPickerContext";
import { VideoView, useVideoPlayer } from "expo-video";
import {
  normalizeNativeMediaFile,
} from "@/utils/chat/nativeMediaFile";

import { uploadFile } from "@/utils/mediaUpload/uploadFile";

import type {
  CreatorPremium,
  PremiumType,
} from "@/lib/premium/types";

interface CreatorPremiumFormProps {
  premium?: CreatorPremium | null;
  loading?: boolean;
  submitting?: boolean;

  onSubmit: (data: {
    title: string;
    description: string;
    premium_type: PremiumType;
    price: string;
    currency: string;
    cover_image?: string;
    cover_media_id?: number | null;
    video_media_id?: number | null;
  }) => Promise<void> | void;

  onCancel?: () => void;
}

interface SelectedMedia {
  uri: string;
  name: string;
  type: string;
  size?: number;
}

const premiumTypes: {
  value: PremiumType;
  label: string;
  description: string;
}[] = [
  {
    value: "single",
    label: "Single",
    description: "One premium product.",
  },
  {
    value: "collection",
    label: "Collection",
    description: "A collection of premium content.",
  },
  {
    value: "course",
    label: "Course",
    description: "Structured learning content.",
  },
  {
    value: "program",
    label: "Program",
    description: "A longer structured program.",
  },
];

const currencies = [
  { value: "NGN", label: "NGN — Nigerian Naira (₦)" },
  { value: "USD", label: "USD — US Dollar ($)" },
  { value: "EUR", label: "EUR — Euro (€)" },
  { value: "GBP", label: "GBP — British Pound (£)" },
];

function VideoPreview({ uri }: { uri: string }) {
  const player = useVideoPlayer(uri, (instance) => {
    instance.loop = false;
  });

  return (
    <VideoView
      player={player}
      nativeControls
      contentFit="contain"
      allowsFullscreen
      style={{ width: "100%", height: 240 }}
    />
  );
}

function FormLabel({ children }: { children: React.ReactNode }) {
  return (
    <Text className="mb-2 text-sm font-medium text-gray-900 dark:text-white">
      {children}
    </Text>
  );
}

function ActionButton({
  title,
  onPress,
  disabled = false,
  loading = false,
  variant = "primary",
}: {
  title: string;
  onPress: () => void;
  disabled?: boolean;
  loading?: boolean;
  variant?: "primary" | "secondary" | "danger";
}) {
  const background =
    variant === "primary"
      ? "bg-indigo-600"
      : variant === "danger"
        ? "bg-red-600"
        : "border border-gray-300 bg-white dark:border-gray-700 dark:bg-gray-900";

  const textColor =
    variant === "secondary"
      ? "text-gray-800 dark:text-white"
      : "text-white";

  return (
    <Pressable
      onPress={onPress}
      disabled={disabled || loading}
      accessibilityRole="button"
      className={`min-h-12 flex-row items-center justify-center rounded-xl px-4 py-3 ${background} ${
        disabled || loading ? "opacity-50" : "active:opacity-80"
      }`}
    >
      {loading ? (
        <ActivityIndicator
          size="small"
          color={variant === "secondary" ? "#6366f1" : "#ffffff"}
        />
      ) : (
        <Text className={`text-sm font-semibold ${textColor}`}>
          {title}
        </Text>
      )}
    </Pressable>
  );
}

export default function CreatorPremiumForm({
  premium,
  loading = false,
  submitting = false,
  onSubmit,
  onCancel,
}: CreatorPremiumFormProps) {
  const { openMediaPicker } = useMediaPicker();
  const [title, setTitle] = useState(premium?.title ?? "");
  const [description, setDescription] = useState(
    premium?.description ?? ""
  );

  const [premiumType, setPremiumType] = useState<PremiumType>(
    premium?.premium_type ?? "single"
  );

  const [price, setPrice] = useState(premium?.price ?? "");
  const [currency, setCurrency] = useState(
    premium?.currency ?? "NGN"
  );

  const [coverImage, setCoverImage] = useState(
    premium?.cover_image ?? ""
  );

  const [selectedImage, setSelectedImage] =
    useState<SelectedMedia | null>(null);

  const [selectedVideo, setSelectedVideo] =
    useState<SelectedMedia | null>(null);

  const [imageUploading, setImageUploading] = useState(false);
  const [videoUploading, setVideoUploading] = useState(false);

  const [imageProgress, setImageProgress] = useState(0);
  const [videoProgress, setVideoProgress] = useState(0);

  const [imagePreview, setImagePreview] = useState<string | null>(
    premium?.cover_image ?? null
  );

  const [videoPreview, setVideoPreview] = useState<string | null>(
    premium?.video_media?.original_url ?? null
  );

  const [coverMediaId, setCoverMediaId] = useState<number | null>(
    null
  );

  const [videoMediaId, setVideoMediaId] = useState<number | null>(
    null
  );

  const [coverImageUrl, setCoverImageUrl] = useState(
    premium?.cover_media?.original_url ?? ""
  );

  const [videoUrl, setVideoUrl] = useState(
    premium?.video_media?.original_url ?? ""
  );

  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!premium) return;

    setTitle(premium.title ?? "");
    setDescription(premium.description ?? "");
    setPremiumType(premium.premium_type ?? "single");
    setPrice(premium.price ?? "");
    setCurrency(premium.currency ?? "NGN");

    const existingCover = premium.cover_image ?? "";

    setCoverImage(existingCover);
    setCoverImageUrl(premium.cover_media?.original_url ?? "");
    setImagePreview(existingCover || null);

    const existingVideo =
      premium.video_media?.original_url ?? "";

    setVideoUrl(existingVideo);
    setVideoPreview(existingVideo || null);

    setSelectedImage(null);
    setSelectedVideo(null);
    setCoverMediaId(null);
    setVideoMediaId(null);
    setError(null);
  }, [premium]);

  async function handleSubmit() {
    if (submitting) return;

    if (imageUploading || videoUploading) {
      setError("Please wait for the uploads to finish.");
      return;
    }

    const cleanTitle = title.trim();
    const cleanDescription = description.trim();
    const cleanPrice = String(price).trim();
    const cleanCurrency = currency.trim().toUpperCase();

    if (!cleanTitle) {
      setError("A title is required.");
      return;
    }

    if (
      !cleanPrice ||
      Number(cleanPrice) <= 0 ||
      !Number.isFinite(Number(cleanPrice))
    ) {
      setError("Enter a valid price greater than zero.");
      return;
    }

    if (!cleanCurrency) {
      setError("Currency is required.");
      return;
    }

    if (selectedImage || selectedVideo) {
      setError(
        "Please upload or remove the selected image or video before saving."
      );
      return;
    }

    setError(null);

    try {
      await onSubmit({
        title: cleanTitle,
        description: cleanDescription,
        premium_type: premiumType,
        price: cleanPrice,
        currency: cleanCurrency,
        cover_image:
          coverImageUrl.trim() ||
          coverImage.trim() ||
          undefined,
        cover_media_id: coverMediaId,
        video_media_id: videoMediaId,
      });
    } catch (err: unknown) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to save premium content."
      );
    }
  }

  async function handleImageSelect() {
    try {
      setError("");
  
      const selectedMedia = await openMediaPicker({
        type: "image",
      });
  
      if (!selectedMedia?.uri) return;
  
      if (selectedMedia.type !== "image") {
        setError("Please select an image.");
        return;
      }
  
      setSelectedVideo(null);
      setVideoPreview(null);
      setVideoUrl("");
      setVideoMediaId(null);
  
      setSelectedImage({
        uri: selectedMedia.uri,
        name: selectedMedia.name || "cover-image",
        type: selectedMedia.mimeType || "image/jpeg",
        size: selectedMedia.size,
      });
  
      setImagePreview(selectedMedia.uri);
  
      setCoverMediaId(null);
      setCoverImageUrl("");
      setCoverImage("");
  
      setError("");
    } catch (err: unknown) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to select the image."
      );
    }
  }

  async function handleVideoSelect() {
    try {
      setError("");
  
      const selectedMedia = await openMediaPicker({
        type: "video",
      });
  
      if (!selectedMedia?.uri) return;
  
      if (selectedMedia.type !== "video") {
        setError("Please select a video.");
        return;
      }
  
      setSelectedImage(null);
      setImagePreview(null);
      setCoverImage("");
      setCoverImageUrl("");
      setCoverMediaId(null);
  
      setSelectedVideo({
        uri: selectedMedia.uri,
        name: selectedMedia.name || "premium-video",
        type: selectedMedia.mimeType || "video/mp4",
        size: selectedMedia.size,
      });
  
      setVideoPreview(selectedMedia.uri);
  
      setVideoMediaId(null);
      setVideoUrl("");
  
      setError("");
    } catch (err: unknown) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to select the video."
      );
    }
  }

  async function handleImageUpload() {
    if (!selectedImage || imageUploading) return;
  
    try {
      setImageUploading(true);
      setImageProgress(0);
      setError(null);
  
      const file = await normalizeNativeMediaFile({
        uri: selectedImage.uri,
        name: selectedImage.name,
        type: selectedImage.type,
        size: selectedImage.size,
        mediaType: "image",
      });
  
      const result = await uploadFile({
        file,
        onProgress: (percent: number) => {
          setImageProgress(percent);
        },
      });
  
      // Document uploads and media uploads have
      // different response structures.
      if (!("original_url" in result)) {
        throw new Error(
          "The image upload did not return a media URL."
        );
      }
  
      const mediaId = Number(result.id);
      const rawUrl = result.original_url;
      const url = Array.isArray(rawUrl)
        ? rawUrl[0]
        : rawUrl;
  
      if (!Number.isInteger(mediaId) || mediaId <= 0) {
        throw new Error(
          "Image uploaded but no valid media ID was returned."
        );
      }
  
      if (!url || typeof url !== "string") {
        throw new Error(
          "Image uploaded but no valid URL was returned."
        );
      }
  
      setCoverMediaId(mediaId);
      setCoverImageUrl(url);
      setCoverImage(url);
      setImagePreview(url);
      setSelectedImage(null);
    } catch (err: unknown) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to upload the image."
      );
    } finally {
      setImageUploading(false);
    }
  }

  async function handleVideoUpload() {
    if (!selectedVideo || videoUploading) return;
  
    try {
      setVideoUploading(true);
      setVideoProgress(0);
      setError(null);
  
      const file = await normalizeNativeMediaFile({
        uri: selectedVideo.uri,
        name: selectedVideo.name,
        type: selectedVideo.type,
        size: selectedVideo.size,
        mediaType: "video",
      });
  
      const result = await uploadFile({
        file,
        onProgress: (percent: number) => {
          setVideoProgress(percent);
        },
      });
  
      if (!("original_url" in result)) {
        throw new Error(
          "The video upload did not return a media URL."
        );
      }
  
      const mediaId = Number(result.id);
      const rawUrl = result.original_url;
      const url = Array.isArray(rawUrl)
        ? rawUrl[0]
        : rawUrl;
  
      if (!Number.isInteger(mediaId) || mediaId <= 0) {
        throw new Error(
          "Video uploaded but no valid media ID was returned."
        );
      }
  
      if (!url || typeof url !== "string") {
        throw new Error(
          "Video uploaded but no valid URL was returned."
        );
      }
  
      setVideoMediaId(mediaId);
      setVideoUrl(url);
      setVideoPreview(url);
      setSelectedVideo(null);
    } catch (err: unknown) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to upload the video."
      );
    } finally {
      setVideoUploading(false);
    }
  }

  function handleCoverUrlChange(value: string) {
    setCoverImage(value);
    setCoverImageUrl(value);
    setCoverMediaId(null);
    setSelectedImage(null);

    setSelectedVideo(null);
    setVideoUrl("");
    setVideoMediaId(null);
    setVideoPreview(null);

    setImagePreview(value.trim() || null);
    setError(null);
  }

  function removeCoverImage() {
    setSelectedImage(null);
    setCoverImage("");
    setCoverImageUrl("");
    setCoverMediaId(null);
    setImagePreview(null);
    setError(null);
  }

  function removeVideo() {
    setSelectedVideo(null);
    setVideoUrl("");
    setVideoMediaId(null);
    setVideoPreview(null);
    setError(null);
  }

  if (loading) {
    return (
      <View className="gap-5">
        {[0, 1, 2, 3, 4].map((item) => (
          <View
            key={item}
            className="h-12 rounded-xl bg-gray-200 dark:bg-gray-800"
          />
        ))}
      </View>
    );
  }

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === "ios" ? "padding" : undefined}
      className="flex-1"
    >
      <ScrollView
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: 32 }}
      >
        <View className="gap-6">
          {error && (
            <View className="rounded-xl border border-red-200 bg-red-50 p-4 dark:border-red-900/50 dark:bg-red-950/30">
              <Text className="text-sm text-red-700 dark:text-red-400">
                {error}
              </Text>
            </View>
          )}

          {/* TITLE */}
          <View>
            <FormLabel>Title</FormLabel>

            <TextInput
              value={title}
              onChangeText={setTitle}
              placeholder="Enter your premium title"
              placeholderTextColor="#9ca3af"
              editable={!submitting}
              className="rounded-xl border border-gray-300 bg-white px-4 py-3 text-sm text-gray-900 dark:border-gray-700 dark:bg-gray-900 dark:text-white"
            />
          </View>

          {/* DESCRIPTION */}
          <View>
            <FormLabel>Description</FormLabel>

            <TextInput
              value={description}
              onChangeText={setDescription}
              placeholder="Explain what buyers will get..."
              placeholderTextColor="#9ca3af"
              multiline
              textAlignVertical="top"
              numberOfLines={5}
              editable={!submitting}
              className="min-h-32 rounded-xl border border-gray-300 bg-white px-4 py-3 text-sm text-gray-900 dark:border-gray-700 dark:bg-gray-900 dark:text-white"
            />
          </View>

          {/* PREMIUM TYPE */}
          <View>
            <FormLabel>Premium type</FormLabel>

            <View className="flex-row flex-wrap gap-3">
              {premiumTypes.map((type) => {
                const selected = premiumType === type.value;

                return (
                  <Pressable
                    key={type.value}
                    onPress={() => setPremiumType(type.value)}
                    disabled={submitting}
                    className={`w-[48%] rounded-xl border p-4 ${
                      selected
                        ? "border-indigo-500 bg-indigo-50 dark:border-indigo-400 dark:bg-indigo-950/40"
                        : "border-gray-200 bg-white dark:border-gray-800 dark:bg-gray-900"
                    }`}
                  >
                    <Text className="text-sm font-semibold text-gray-900 dark:text-white">
                      {type.label}
                    </Text>

                    <Text className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                      {type.description}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </View>

          {/* PRICE */}
          <View>
            <FormLabel>Price</FormLabel>

            <TextInput
              value={String(price)}
              onChangeText={setPrice}
              placeholder="0.00"
              placeholderTextColor="#9ca3af"
              keyboardType="decimal-pad"
              editable={!submitting}
              className="rounded-xl border border-gray-300 bg-white px-4 py-3 text-sm text-gray-900 dark:border-gray-700 dark:bg-gray-900 dark:text-white"
            />
          </View>

          {/* CURRENCY */}
          <View>
            <FormLabel>Currency</FormLabel>

            <View className="gap-2">
              {currencies.map((item) => {
                const selected = currency === item.value;

                return (
                  <Pressable
                    key={item.value}
                    onPress={() => setCurrency(item.value)}
                    disabled={submitting}
                    className={`rounded-xl border px-4 py-3 ${
                      selected
                        ? "border-indigo-500 bg-indigo-50 dark:border-indigo-400 dark:bg-indigo-950/40"
                        : "border-gray-200 bg-white dark:border-gray-800 dark:bg-gray-900"
                    }`}
                  >
                    <Text className="text-sm text-gray-900 dark:text-white">
                      {item.label}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </View>

          {/* COVER IMAGE */}
          <View className="gap-3">
            <View>
              <FormLabel>Cover image</FormLabel>

              <TextInput
                value={coverImage}
                onChangeText={handleCoverUrlChange}
                placeholder="https://..."
                placeholderTextColor="#9ca3af"
                autoCapitalize="none"
                keyboardType="url"
                editable={!submitting && !imageUploading}
                className="rounded-xl border border-gray-300 bg-white px-4 py-3 text-sm text-gray-900 dark:border-gray-700 dark:bg-gray-900 dark:text-white"
              />

              <Text className="mt-2 text-xs text-gray-500 dark:text-gray-400">
                Paste an image URL or select an image from your device.
              </Text>
            </View>

            <ActionButton
              title={
                selectedImage
                  ? "Choose a Different Image"
                  : "Choose Cover Image"
              }
              variant="secondary"
              onPress={handleImageSelect}
              disabled={submitting || imageUploading}
            />

            {imagePreview && (
              <View className="overflow-hidden rounded-xl border border-gray-200 dark:border-gray-800">
                <Image
                  source={{ uri: imagePreview }}
                  resizeMode="cover"
                  className="h-56 w-full"
                  onError={() =>
                    setError(
                      "The cover image URL could not be loaded."
                    )
                  }
                />

                <View className="p-3">
                  <ActionButton
                    title="Remove image"
                    variant="danger"
                    onPress={removeCoverImage}
                    disabled={submitting || imageUploading}
                  />
                </View>
              </View>
            )}

            {selectedImage && (
              <View className="gap-2">
                <Text className="text-sm text-gray-600 dark:text-gray-400">
                  Image selected: {selectedImage.name}
                </Text>

                <ActionButton
                  title={`Upload Selected Image${
                    imageUploading ? `... ${imageProgress}%` : ""
                  }`}
                  onPress={handleImageUpload}
                  disabled={submitting || imageUploading}
                  loading={imageUploading}
                />
              </View>
            )}
          </View>

          {/* VIDEO */}
          <View className="gap-3">
            <View>
              <FormLabel>Premium video</FormLabel>

              <Text className="text-xs text-gray-500 dark:text-gray-400">
                Select the video that belongs to this premium product.
              </Text>
            </View>

            <ActionButton
              title={
                selectedVideo
                  ? "Choose a Different Video"
                  : videoUrl
                    ? "Replace Video"
                    : "Choose Video"
              }
              variant="secondary"
              onPress={handleVideoSelect}
              disabled={submitting || videoUploading}
            />

            {videoPreview && (
              <View className="overflow-hidden rounded-xl border border-gray-200 bg-black dark:border-gray-800">
                <VideoPreview uri={videoPreview} />

                <View className="bg-white p-3 dark:bg-gray-900">
                  <ActionButton
                    title="Remove video"
                    variant="danger"
                    onPress={removeVideo}
                    disabled={submitting || videoUploading}
                  />
                </View>
              </View>
            )}

            {selectedVideo && (
              <View className="gap-2">
                <Text className="text-sm text-gray-600 dark:text-gray-400">
                  Video selected: {selectedVideo.name}
                </Text>

                <ActionButton
                  title={`Upload Selected Video${
                    videoUploading ? `... ${videoProgress}%` : ""
                  }`}
                  onPress={handleVideoUpload}
                  disabled={submitting || videoUploading}
                  loading={videoUploading}
                />
              </View>
            )}

            {videoUrl && (
              <Text className="text-xs text-green-600 dark:text-green-400">
                Video uploaded successfully.
              </Text>
            )}
          </View>

          {/* ACTIONS */}
          <View className="gap-3">
            {onCancel && (
              <ActionButton
                title="Cancel"
                variant="secondary"
                onPress={onCancel}
                disabled={
                  submitting ||
                  imageUploading ||
                  videoUploading
                }
              />
            )}

            <ActionButton
              title={
                submitting
                  ? "Saving..."
                  : premium
                    ? "Save changes"
                    : "Create premium"
              }
              onPress={handleSubmit}
              disabled={
                submitting ||
                imageUploading ||
                videoUploading
              }
              loading={submitting}
            />
          </View>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}