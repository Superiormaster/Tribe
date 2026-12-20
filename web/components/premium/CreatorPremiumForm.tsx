"use client";

import {
  FormEvent,
  useEffect,
  useRef,
  useState,
} from "react";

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

export default function CreatorPremiumForm({
  premium,
  loading = false,
  submitting = false,
  onSubmit,
  onCancel,
}: CreatorPremiumFormProps) {
  const [title, setTitle] = useState(
    premium?.title ?? ""
  );

  const [description, setDescription] = useState(
    premium?.description ?? ""
  );

  const [premiumType, setPremiumType] =
    useState<PremiumType>(
      premium?.premium_type ?? "single"
    );

  const [price, setPrice] = useState(
    premium?.price ?? ""
  );

  const [currency, setCurrency] = useState(
    premium?.currency ?? "NGN"
  );

  const [coverImage, setCoverImage] = useState(
    premium?.cover_image ?? ""
  );
  
  const [selectedImage, setSelectedImage] =
    useState<File | null>(null);
  
  const [selectedVideo, setSelectedVideo] =
    useState<File | null>(null);

  const [imageUploading, setImageUploading] =
    useState(false);

  const [videoUploading, setVideoUploading] =
    useState(false);

  const [imageProgress, setImageProgress] =
    useState(0);

  const [videoProgress, setVideoProgress] =
    useState(0);

  const [imagePreview, setImagePreview] =
    useState<string | null>(
      premium?.cover_image ?? null
    );

  const [videoPreview, setVideoPreview] =
    useState<string | null>(
      premium?.video_media?.original_url ?? null
    );
  
  const [coverMediaId, setCoverMediaId] =
    useState<number | null>(null);
  
  const [videoMediaId, setVideoMediaId] =
    useState<number | null>(null);
  
  const [coverImageUrl, setCoverImageUrl] =
    useState(premium?.cover_media?.original_url ?? "");
  
  const [videoUrl, setVideoUrl] =
    useState(premium?.video_media?.original_url ?? "");

  const imageInputRef =
    useRef<HTMLInputElement>(null);

  const videoInputRef =
    useRef<HTMLInputElement>(null);

  const imageObjectUrlRef =
    useRef<string | null>(null);

  const videoObjectUrlRef =
    useRef<string | null>(null);

  const [error, setError] =
    useState<string | null>(null);

  useEffect(() => {
    return () => {
      if (imageObjectUrlRef.current) {
        URL.revokeObjectURL(
          imageObjectUrlRef.current
        );
      }

      if (videoObjectUrlRef.current) {
        URL.revokeObjectURL(
          videoObjectUrlRef.current
        );
      }
    };
  }, []);

  useEffect(() => {
    if (!premium) return;

    setTitle(premium.title ?? "");
    setDescription(premium.description ?? "");
    setPremiumType(
      premium.premium_type ?? "single"
    );
    setPrice(premium.price ?? "");
    setCurrency(
      premium.currency ?? "NGN"
    );

    const existingCover =
      premium.cover_image ?? "";

    setCoverImage(existingCover);
    setImagePreview(
      existingCover || null
    );

    const existingVideo =
      premium.video_media?.original_url ?? "";

    setVideoUrl(existingVideo);
    setVideoPreview(
      existingVideo || null
    );
  }, [premium]);

  const handleSubmit = async (
    event: FormEvent<HTMLFormElement>
  ) => {
    event.preventDefault();

    if (submitting) return;

    if (imageUploading || videoUploading) {
      setError(
        "Please wait for the uploads to finish."
      );
      return;
    }

    const cleanTitle = title.trim();
    const cleanDescription =
      description.trim();

    const cleanPrice = price.trim();

    const cleanCurrency =
      currency.trim().toUpperCase();

    const cleanCoverImage =
      coverImage.trim();

    const cleanVideoUrl =
      videoUrl.trim();

    if (!cleanTitle) {
      setError("A title is required.");
      return;
    }

    if (
      !cleanPrice ||
      Number(cleanPrice) <= 0 ||
      !Number.isFinite(Number(cleanPrice))
    ) {
      setError(
        "Enter a valid price greater than zero."
      );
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
  };

  function handleImageSelect(
    event: React.ChangeEvent<HTMLInputElement>
  ) {
    const file = event.target.files?.[0];
  
    if (!file) return;
  
    if (!file.type.startsWith("image/")) {
      setError("Please select an image file.");
      event.target.value = "";
      return;
    }
  
    // Release the previous image preview.
    if (imageObjectUrlRef.current) {
      URL.revokeObjectURL(imageObjectUrlRef.current);
    }
  
    // Clear any selected video so only one media type is used.
    if (videoObjectUrlRef.current) {
      URL.revokeObjectURL(videoObjectUrlRef.current);
      videoObjectUrlRef.current = null;
    }
  
    setSelectedVideo(null);
    setVideoPreview(null);
    setVideoUrl("");
    setVideoMediaId(null);
  
    if (videoInputRef.current) {
      videoInputRef.current.value = "";
    }
  
    const preview = URL.createObjectURL(file);
  
    imageObjectUrlRef.current = preview;
  
    setSelectedImage(file);
    setImagePreview(preview);
    setError(null);
  
    setCoverMediaId(null);
    setCoverImageUrl("");
    setCoverImage("");
  }
  
  function handleVideoSelect(
    event: React.ChangeEvent<HTMLInputElement>
  ) {
    const file = event.target.files?.[0];
  
    if (!file) return;
  
    if (!file.type.startsWith("video/")) {
      setError("Please select a video file.");
      event.target.value = "";
      return;
    }
  
    // Release the previous video preview.
    if (videoObjectUrlRef.current) {
      URL.revokeObjectURL(videoObjectUrlRef.current);
    }
  
    // Clear any selected image so only one media type is used.
    if (imageObjectUrlRef.current) {
      URL.revokeObjectURL(imageObjectUrlRef.current);
      imageObjectUrlRef.current = null;
    }
  
    setSelectedImage(null);
    setImagePreview(null);
    setCoverImage("");
    setCoverImageUrl("");
    setCoverMediaId(null);
  
    if (imageInputRef.current) {
      imageInputRef.current.value = "";
    }
  
    const preview = URL.createObjectURL(file);
  
    videoObjectUrlRef.current = preview;
  
    setSelectedVideo(file);
    setVideoPreview(preview);
    setError(null);
  
    setVideoMediaId(null);
    setVideoUrl("");
  }
  
  async function handleImageUpload() {
    if (!selectedImage || imageUploading) return;
  
    try {
      setImageUploading(true);
      setImageProgress(0);
      setError(null);
  
      const result = await uploadFile({
          file: selectedImage,
          onProgress: (percent) => {
            setImageProgress(percent);
          },
        });
  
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

        if (!mediaId) {
          throw new Error(
            "Image uploaded but no media ID was returned."
          );
        }
  
        if (!url || typeof url !== "string") {
          throw new Error(
            "Image uploaded but no URL was returned."
          );
        }
  
        setCoverMediaId(mediaId);
        setCoverImageUrl(url);
        setCoverImage(url);
        setImagePreview(url);
        setSelectedImage(null);
  
      if (imageObjectUrlRef.current) {
        URL.revokeObjectURL(imageObjectUrlRef.current);
        imageObjectUrlRef.current = null;
      }
    } catch (err: unknown) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to upload the image."
      );
    } finally {
      setImageUploading(false);
  
      if (imageInputRef.current) {
        imageInputRef.current.value = "";
      }
    }
  }
  
  async function handleVideoUpload() {
    if (!selectedVideo || videoUploading) return;
  
    try {
      setVideoUploading(true);
      setVideoProgress(0);
      setError(null);
  
      const result = await uploadFile({
          file: selectedVideo,
          onProgress: (percent) => {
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

        if (!mediaId) {
          throw new Error(
            "Video uploaded but no media ID was returned."
          );
        }
  
        if (!url || typeof url !== "string") {
          throw new Error(
            "Video uploaded but no URL was returned."
          );
        }
  
        setVideoMediaId(mediaId);
        setVideoUrl(url);
        setVideoPreview(url);
        setSelectedVideo(null);
  
      if (videoObjectUrlRef.current) {
        URL.revokeObjectURL(videoObjectUrlRef.current);
        videoObjectUrlRef.current = null;
      }
    } catch (err: unknown) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to upload the video."
      );
    } finally {
      setVideoUploading(false);
  
      if (videoInputRef.current) {
        videoInputRef.current.value = "";
      }
    }
  }
  
  function handleCoverUrlChange(value: string) {
    setCoverImage(value);
    setCoverImageUrl(value);
    setCoverMediaId(null);
    setSelectedImage(null);
  
    // Clear video selection and its saved media reference.
    if (videoObjectUrlRef.current) {
      URL.revokeObjectURL(videoObjectUrlRef.current);
      videoObjectUrlRef.current = null;
    }
  
    setSelectedVideo(null);
    setVideoUrl("");
    setVideoMediaId(null);
    setVideoPreview(null);
  
    if (videoInputRef.current) {
      videoInputRef.current.value = "";
    }
  
    setImagePreview(value.trim() || null);
  
    if (imageObjectUrlRef.current) {
      URL.revokeObjectURL(imageObjectUrlRef.current);
      imageObjectUrlRef.current = null;
    }
  
    setError(null);
  }
  
  function removeCoverImage() {
    if (imageObjectUrlRef.current) {
      URL.revokeObjectURL(imageObjectUrlRef.current);
      imageObjectUrlRef.current = null;
    }
  
    setSelectedImage(null);
    setCoverImage("");
    setCoverImageUrl("");
    setCoverMediaId(null);
    setImagePreview(null);
  
    if (imageInputRef.current) {
      imageInputRef.current.value = "";
    }
  }
  
  function removeVideo() {
    if (videoObjectUrlRef.current) {
      URL.revokeObjectURL(videoObjectUrlRef.current);
      videoObjectUrlRef.current = null;
    }
  
    setSelectedVideo(null);
    setVideoUrl("");
    setVideoMediaId(null);
    setVideoPreview(null);
  
    if (videoInputRef.current) {
      videoInputRef.current.value = "";
    }
  }

  if (loading) {
    return (
      <div className="animate-pulse space-y-5">
        <div className="h-11 rounded-xl bg-gray-200 dark:bg-gray-800" />
        <div className="h-32 rounded-xl bg-gray-200 dark:bg-gray-800" />
        <div className="h-11 rounded-xl bg-gray-200 dark:bg-gray-800" />
        <div className="h-11 rounded-xl bg-gray-200 dark:bg-gray-800" />
        <div className="h-11 rounded-xl bg-gray-200 dark:bg-gray-800" />
      </div>
    );
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="space-y-6"
    >
      {error && (
        <div className="rounded-xl border border-red-200 bg-red-50 p-4 dark:border-red-900/50 dark:bg-red-950/30">
          <p className="text-sm text-red-700 dark:text-red-400">
            {error}
          </p>
        </div>
      )}

      {/* TITLE */}
      <div>
        <label
          htmlFor="premium-title"
          className="mb-2 block text-sm font-medium text-gray-900 dark:text-white"
        >
          Title
        </label>

        <input
          id="premium-title"
          value={title}
          onChange={(event) =>
            setTitle(event.target.value)
          }
          placeholder="Enter your premium title"
          disabled={submitting}
          className="w-full rounded-xl border border-gray-300 bg-white px-4 py-3 text-sm text-gray-900 outline-none transition placeholder:text-gray-400 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 disabled:opacity-60 dark:border-gray-700 dark:bg-gray-900 dark:text-white dark:placeholder:text-gray-500"
        />
      </div>

      {/* DESCRIPTION */}
      <div>
        <label
          htmlFor="premium-description"
          className="mb-2 block text-sm font-medium text-gray-900 dark:text-white"
        >
          Description
        </label>

        <textarea
          id="premium-description"
          value={description}
          onChange={(event) =>
            setDescription(event.target.value)
          }
          placeholder="Explain what buyers will get..."
          rows={5}
          disabled={submitting}
          className="w-full resize-none rounded-xl border border-gray-300 bg-white px-4 py-3 text-sm text-gray-900 outline-none transition placeholder:text-gray-400 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 disabled:opacity-60 dark:border-gray-700 dark:bg-gray-900 dark:text-white dark:placeholder:text-gray-500"
        />
      </div>

      {/* PREMIUM TYPE */}
      <div>
        <label className="mb-3 block text-sm font-medium text-gray-900 dark:text-white">
          Premium type
        </label>

        <div className="grid gap-3 sm:grid-cols-2">
          {premiumTypes.map((type) => {
            const selected =
              premiumType === type.value;

            return (
              <button
                key={type.value}
                type="button"
                disabled={submitting}
                onClick={() =>
                  setPremiumType(type.value)
                }
                className={`rounded-xl border p-4 text-left transition ${
                  selected
                    ? "border-indigo-500 bg-indigo-50 dark:border-indigo-400 dark:bg-indigo-950/40"
                    : "border-gray-200 bg-white hover:border-gray-300 dark:border-gray-800 dark:bg-gray-900 dark:hover:border-gray-700"
                }`}
              >
                <p className="text-sm font-semibold text-gray-900 dark:text-white">
                  {type.label}
                </p>

                <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                  {type.description}
                </p>
              </button>
            );
          })}
        </div>
      </div>

      {/* PRICE + CURRENCY */}
      <div className="grid gap-4 sm:grid-cols-[1fr_140px]">
        <div>
          <label
            htmlFor="premium-price"
            className="mb-2 block text-sm font-medium text-gray-900 dark:text-white"
          >
            Price
          </label>

          <input
            id="premium-price"
            value={price}
            onChange={(event) =>
              setPrice(event.target.value)
            }
            placeholder="0.00"
            inputMode="decimal"
            disabled={submitting}
            className="w-full rounded-xl border border-gray-300 bg-white px-4 py-3 text-sm text-gray-900 outline-none transition placeholder:text-gray-400 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 disabled:opacity-60 dark:border-gray-700 dark:bg-gray-900 dark:text-white dark:placeholder:text-gray-500"
          />
        </div>

        <div>
          <label
            htmlFor="premium-currency"
            className="mb-2 block text-sm font-medium text-gray-900 dark:text-white"
          >
            Currency
          </label>

          <select
            id="premium-currency"
            value={currency}
            onChange={(event) => setCurrency(event.target.value)}
            disabled={submitting}
            className="w-full rounded-xl border border-gray-300 bg-white px-4 py-3 text-sm text-gray-900 outline-none transition focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 disabled:opacity-60 dark:border-gray-700 dark:bg-gray-900 dark:text-white"
          >
            <option value="NGN">NGN — Nigerian Naira (₦)</option>
            <option value="USD">USD — US Dollar ($)</option>
            <option value="EUR">EUR — Euro (€)</option>
            <option value="GBP">GBP — British Pound (£)</option>
          </select>
        </div>
      </div>

      {/* COVER IMAGE */}
      <div className="space-y-3">
        <div>
          <label
            htmlFor="premium-cover"
            className="mb-2 block text-sm font-medium text-gray-900 dark:text-white"
          >
            Cover image
          </label>

          <input
            id="premium-cover"
            type="url"
            value={coverImage}
            onChange={(event) =>
              handleCoverUrlChange(
                event.target.value
              )
            }
            placeholder="https://..."
            disabled={
              submitting ||
              imageUploading
            }
            className="w-full rounded-xl border border-gray-300 bg-white px-4 py-3 text-sm text-gray-900 outline-none transition placeholder:text-gray-400 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 disabled:opacity-60 dark:border-gray-700 dark:bg-gray-900 dark:text-white dark:placeholder:text-gray-500"
          />

          <p className="mt-2 text-xs text-gray-500 dark:text-gray-400">
            Paste an image URL or upload an image.
          </p>
        </div>

        <div className="text-center text-xs text-gray-500">
          OR
        </div>

        <input
          ref={imageInputRef}
          type="file"
          accept="image/jpeg,image/png,image/webp"
          onChange={handleImageSelect}
          className="hidden"
        />
        
        <button
          type="button"
          disabled={submitting || imageUploading}
          onClick={() => imageInputRef.current?.click()}
          className="w-full rounded-xl border border-gray-300 bg-white px-4 py-3 text-sm font-medium text-gray-900 transition hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-60 dark:border-gray-700 dark:bg-gray-900 dark:text-white dark:hover:bg-gray-800"
        >
          {selectedImage
            ? "Choose a Different Image"
            : "Choose Cover Image"}
        </button>

        {imagePreview && (
          <div className="relative overflow-hidden rounded-xl border border-gray-200 dark:border-gray-800">
            <img
              src={imagePreview}
              alt="Cover preview"
              className="h-56 w-full object-cover"
              onError={() =>
                setError(
                  "The cover image URL could not be loaded."
                )
              }
            />

            <button
              type="button"
              onClick={removeCoverImage}
              disabled={submitting}
              className="absolute right-3 top-3 rounded-lg bg-black/70 px-3 py-2 text-xs font-medium text-white hover:bg-black/80 disabled:opacity-50"
            >
              Remove
            </button>
          </div>
        )}
      </div>
  
      {selectedImage && (
        <div className="space-y-2">
          <p className="text-sm text-gray-600 dark:text-gray-400">
            Image selected: {selectedImage.name}
          </p>
      
          <button
            type="button"
            onClick={handleImageUpload}
            disabled={submitting || imageUploading}
            className="w-full rounded-xl bg-indigo-600 px-4 py-3 text-sm font-semibold text-white transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {imageUploading
              ? `Uploading image... ${imageProgress}%`
              : "Upload Selected Image"}
          </button>
        </div>
      )}

      {/* VIDEO */}
      <div className="space-y-3">
        <div>
          <label className="block text-sm font-medium text-gray-900 dark:text-white">
            Premium video
          </label>

          <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
            Upload the video that belongs to this premium product.
          </p>
        </div>

        <input
          ref={videoInputRef}
          type="file"
          accept="video/mp4,video/webm,video/quicktime"
          onChange={handleVideoSelect}
          className="hidden"
        />

        <button
          type="button"
          disabled={submitting || videoUploading}
          onClick={() => videoInputRef.current?.click()}
          className="w-full rounded-xl border border-gray-300 bg-white px-4 py-3 text-sm font-medium text-gray-900 transition hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-60 dark:border-gray-700 dark:bg-gray-900 dark:text-white dark:hover:bg-gray-800"
        >
          {selectedVideo
            ? "Choose a Different Video"
            : videoUrl
              ? "Replace Video"
              : "Choose Video"}
        </button>

        {videoPreview && (
          <div className="relative overflow-hidden rounded-xl border border-gray-200 bg-black dark:border-gray-800">
            <video
              src={videoPreview}
              controls
              playsInline
              preload="metadata"
              className="max-h-[420px] w-full"
            />

            <button
              type="button"
              onClick={removeVideo}
              disabled={submitting}
              className="absolute right-3 top-3 rounded-lg bg-black/70 px-3 py-2 text-xs font-medium text-white hover:bg-black/80 disabled:opacity-50"
            >
              Remove
            </button>
          </div>
        )}
  
        {selectedVideo && (
          <div className="space-y-2">
            <p className="text-sm text-gray-600 dark:text-gray-400">
              Video selected: {selectedVideo.name}
            </p>
        
            <button
              type="button"
              onClick={handleVideoUpload}
              disabled={submitting || videoUploading}
              className="w-full rounded-xl bg-indigo-600 px-4 py-3 text-sm font-semibold text-white transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {videoUploading
                ? `Uploading video... ${videoProgress}%`
                : "Upload Selected Video"}
            </button>
          </div>
        )}

        {videoUrl && (
          <p className="text-xs text-green-600 dark:text-green-400">
            Video uploaded successfully.
          </p>
        )}
      </div>

      {/* ACTIONS */}
      <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
        {onCancel && (
          <button
            type="button"
            onClick={onCancel}
            disabled={
              submitting ||
              imageUploading ||
              videoUploading
            }
            className="rounded-xl border border-gray-300 px-5 py-3 text-sm font-medium text-gray-700 transition hover:bg-gray-50 disabled:opacity-50 dark:border-gray-700 dark:text-gray-300 dark:hover:bg-gray-800"
          >
            Cancel
          </button>
        )}

        <button
          type="submit"
          disabled={
            submitting ||
            imageUploading ||
            videoUploading
          }
          className="rounded-xl bg-indigo-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {submitting
            ? "Saving..."
            : premium
              ? "Save changes"
              : "Create premium"}
        </button>
      </div>
    </form>
  );
}