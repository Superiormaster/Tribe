import React, {
useState,
useRef } from "react";
import { uploadFile } from "@/utils/mediaUpload/uploadFile";

import {
ActivityIndicator,
Pressable,
ScrollView,
Text,
TextInput,
View,
} from "react-native";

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
currency: string;
cover_image?: string;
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
const [coverImageUrl, setCoverImageUrl] = useState("");
const [videoUrl, setVideoUrl] = useState("");

const [imageUploading, setImageUploading] = useState(false);
const [videoUploading, setVideoUploading] = useState(false);

const [imagePreview, setImagePreview] = useState<string | null>(null);
const [videoPreview, setVideoPreview] = useState<string | null>(null);

const imageInputRef = useRef<HTMLInputElement>(null);
const videoInputRef = useRef<HTMLInputElement>(null);

const [error, setError] = useState<string | null>(
null
);

const handleSubmit = async () => {
const cleanTitle = title.trim();
const cleanDescription = description.trim();
const cleanPrice = price.trim();
const cleanCurrency =
currency.trim().toUpperCase();

if (!cleanTitle) {
  setError("A title is required.");
  return;
}

if (
  !cleanPrice ||
  Number(cleanPrice) <= 0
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

setError(null);

try {
  await onSubmit({
    title: cleanTitle,
    description: cleanDescription,
    premium_type: premiumType,
    price: cleanPrice,
    currency: cleanCurrency,
    cover_image:
      coverImage.trim() || undefined,
  });
} catch (err) {
  setError(
    err instanceof Error
      ? err.message
      : "Unable to save premium content."
  );
}

};

if (loading) {
return (
<View className="items-center py-10">
<ActivityIndicator
size="small"
color="#6366f1"
/>
</View>
);
}

return (
<ScrollView
keyboardShouldPersistTaps="handled"
showsVerticalScrollIndicator={false}
className="flex-1 bg-white dark:bg-gray-950"
contentContainerClassName="gap-6 p-4 pb-10"
>
{error ? (
<View className="rounded-xl border border-red-200 bg-red-50 p-4 dark:border-red-900/50 dark:bg-red-950/30">
<Text className="text-sm leading-5 text-red-700 dark:text-red-400">
{error}
</Text>
</View>
) : null}

  <View>
    <Text className="mb-2 text-sm font-medium text-gray-900 dark:text-white">
      Title
    </Text>

    <TextInput
      value={title}
      onChangeText={setTitle}
      placeholder="Enter your premium title"
      placeholderTextColor="#9ca3af"
      editable={!submitting}
      className="rounded-xl border border-gray-300 bg-white px-4 py-3 text-sm text-gray-900 dark:border-gray-700 dark:bg-gray-900 dark:text-white"
    />
  </View>

  <View>
    <Text className="mb-2 text-sm font-medium text-gray-900 dark:text-white">
      Description
    </Text>

    <TextInput
      value={description}
      onChangeText={setDescription}
      placeholder="Explain what buyers will get..."
      placeholderTextColor="#9ca3af"
      multiline
      textAlignVertical="top"
      editable={!submitting}
      className="min-h-[130px] rounded-xl border border-gray-300 bg-white px-4 py-3 text-sm text-gray-900 dark:border-gray-700 dark:bg-gray-900 dark:text-white"
    />
  </View>

  <View>
    <Text className="mb-3 text-sm font-medium text-gray-900 dark:text-white">
      Premium type
    </Text>

    <View className="gap-3">
      {premiumTypes.map((type) => {
        const selected =
          premiumType === type.value;

        return (
          <Pressable
            key={type.value}
            disabled={submitting}
            onPress={() =>
              setPremiumType(type.value)
            }
            className={`rounded-xl border p-4 ${
              selected
                ? "border-indigo-500 bg-indigo-50 dark:border-indigo-400 dark:bg-indigo-950/40"
                : "border-gray-200 bg-white dark:border-gray-800 dark:bg-gray-900"
            }`}
          >
            <Text className="text-sm font-semibold text-gray-900 dark:text-white">
              {type.label}
            </Text>

            <Text className="mt-1 text-xs leading-5 text-gray-500 dark:text-gray-400">
              {type.description}
            </Text>
          </Pressable>
        );
      })}
    </View>
  </View>

  <View className="flex-row gap-3">
    <View className="flex-1">
      <Text className="mb-2 text-sm font-medium text-gray-900 dark:text-white">
        Price
      </Text>

      <TextInput
        value={price}
        onChangeText={setPrice}
        placeholder="0.00"
        placeholderTextColor="#9ca3af"
        keyboardType="decimal-pad"
        editable={!submitting}
        className="rounded-xl border border-gray-300 bg-white px-4 py-3 text-sm text-gray-900 dark:border-gray-700 dark:bg-gray-900 dark:text-white"
      />
    </View>

    <View className="w-28">
      <Text className="mb-2 text-sm font-medium text-gray-900 dark:text-white">
        Currency
      </Text>

      <TextInput
        value={currency}
        onChangeText={(value) =>
          setCurrency(value.toUpperCase())
        }
        placeholder="NGN"
        placeholderTextColor="#9ca3af"
        maxLength={3}
        autoCapitalize="characters"
        editable={!submitting}
        className="rounded-xl border border-gray-300 bg-white px-4 py-3 text-sm uppercase text-gray-900 dark:border-gray-700 dark:bg-gray-900 dark:text-white"
      />
    </View>
  </View>

  <View>
    <Text className="mb-2 text-sm font-medium text-gray-900 dark:text-white">
      Cover image URL
    </Text>

    <TextInput
      value={coverImage}
      onChangeText={setCoverImage}
      placeholder="https://..."
      placeholderTextColor="#9ca3af"
      autoCapitalize="none"
      autoCorrect={false}
      editable={!submitting}
      className="rounded-xl border border-gray-300 bg-white px-4 py-3 text-sm text-gray-900 dark:border-gray-700 dark:bg-gray-900 dark:text-white"
    />

    <Text className="mt-2 text-xs leading-5 text-gray-500 dark:text-gray-400">
      You can add or replace the cover image later.
    </Text>
  </View>

  <View className="gap-3 pt-2">
    {onCancel ? (
      <Pressable
        onPress={onCancel}
        disabled={submitting}
        className="items-center rounded-xl border border-gray-300 px-5 py-3 dark:border-gray-700"
      >
        <Text className="text-sm font-medium text-gray-700 dark:text-gray-300">
          Cancel
        </Text>
      </Pressable>
    ) : null}

    <Pressable
      onPress={handleSubmit}
      disabled={submitting}
      className="items-center rounded-xl bg-indigo-600 px-5 py-3 active:bg-indigo-700 disabled:opacity-60"
    >
      {submitting ? (
        <ActivityIndicator
          size="small"
          color="#ffffff"
        />
      ) : (
        <Text className="text-sm font-semibold text-white">
          {premium
            ? "Save changes"
            : "Create premium"}
        </Text>
      )}
    </Pressable>
  </View>
</ScrollView>

);
}