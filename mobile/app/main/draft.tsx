import { useEffect, useState } from "react";
import {
  Alert,
  Pressable,
  ScrollView,
  Text,
  View,
} from "react-native";

import AppLink from "@/components/AppLink";

import {
  getAllPostDrafts,
  deletePostDraft,
} from "@/lib/messageDB";

import type { PostDraft } from "@/lib/messageDB";

export default function DraftsPage() {
  const [drafts, setDrafts] =
    useState<PostDraft[]>([]);

  useEffect(() => {
    loadDrafts();
  }, []);

  const loadDrafts = async () => {
    try {
      const data =
        await getAllPostDrafts();

      setDrafts(data);
    } catch (error) {
      console.error(
        "Failed to load drafts:",
        error,
      );
    }
  };

  const handleDelete = async (
    id: string,
  ) => {
    try {
      await deletePostDraft(id);

      setDrafts((prev) =>
        prev.filter(
          (d) => d.draftId !== id,
        ),
      );

      Alert.alert(
        "Draft deleted",
        "The draft has been deleted.",
      );
    } catch (error) {
      console.error(
        "Failed to delete draft:",
        error,
      );

      Alert.alert(
        "Error",
        "Failed to delete draft.",
      );
    }
  };

  const formatDate = (
    time: number,
  ) => {
    const date = new Date(time);
    const now = new Date();

    const today = new Date(
      now.getFullYear(),
      now.getMonth(),
      now.getDate(),
    );

    const yesterday = new Date(today);

    yesterday.setDate(
      today.getDate() - 1,
    );

    if (date >= today) {
      return `Today • ${date.toLocaleTimeString(
        [],
        {
          hour: "numeric",
          minute: "2-digit",
        },
      )}`;
    }

    if (date >= yesterday) {
      return `Yesterday • ${date.toLocaleTimeString(
        [],
        {
          hour: "numeric",
          minute: "2-digit",
        },
      )}`;
    }

    return date.toLocaleDateString(
      [],
      {
        month: "short",
        day: "numeric",
      },
    );
  };

  return (
    <View className="flex-1 bg-gray-50 dark:bg-gray-900">
      <ScrollView
        className="flex-1"
        contentContainerStyle={{
          paddingHorizontal: 16,
          paddingTop: 30,
          paddingBottom: 40,
        }}
        showsVerticalScrollIndicator={
          false
        }
      >
        <View className="w-full max-w-2xl self-center">
          {/* HEADER */}

          <Text className="mb-6 text-2xl font-bold text-gray-700 dark:text-gray-200">
            📝 Drafts • {drafts.length}
          </Text>

          {/* EMPTY STATE */}

          {drafts.length === 0 && (
            <View className="items-center py-20">
              <Text className="text-center text-gray-500 dark:text-gray-400">
                No saved drafts
              </Text>
            </View>
          )}

          {/* DRAFTS */}

          <View className="gap-4">
            {drafts.map((draft) => {
              const imageCount =
                (draft.imageFiles
                  ?.length || 0) +
                (draft.imageUrls
                  ?.length || 0);

              const hasVideo =
                !!draft.video;

              return (
                <View
                  key={draft.draftId}
                  className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm dark:border-gray-800 dark:bg-gray-900"
                >
                  <AppLink
                    href={`/main/create-post?draftId=${draft.draftId}`}
                  >
                    <View>
                      {/* TITLE */}

                      <Text
                        numberOfLines={2}
                        className="text-lg font-semibold text-gray-800 dark:text-gray-100"
                      >
                        {draft.title}
                      </Text>

                      {/* COMMUNITY */}

                      {draft.communityName && (
                        <Text
                          numberOfLines={1}
                          className="mt-2 text-sm text-indigo-600"
                        >
                          {
                            draft.communityName
                          }
                        </Text>
                      )}

                      {/* CONTENT */}

                      <Text
                        numberOfLines={2}
                        ellipsizeMode="tail"
                        className="mt-2 text-gray-600 dark:text-gray-300"
                      >
                        {draft.content ||
                          "No text"}
                      </Text>

                      {/* MEDIA */}

                      <View className="mt-3 flex-row flex-wrap items-center gap-4">
                        {imageCount >
                          0 && (
                          <Text className="text-sm text-gray-500 dark:text-gray-400">
                            🖼{" "}
                            {
                              imageCount
                            }{" "}
                            Image
                            {imageCount >
                            1
                              ? "s"
                              : ""}
                          </Text>
                        )}

                        {hasVideo && (
                          <Text className="text-sm text-gray-500 dark:text-gray-400">
                            {draft.title ===
                            "Entertainment"
                              ? "🎬 Reel"
                              : "🎥 Video"}
                          </Text>
                        )}
                      </View>

                      {/* DATE */}

                      <Text className="mt-3 text-xs text-gray-400">
                        {formatDate(
                          draft.updated_at,
                        )}
                      </Text>
                    </View>
                  </AppLink>

                  {/* DELETE */}

                  <View className="mt-4 items-end">
                    <Pressable
                      onPress={() =>
                        handleDelete(
                          draft.draftId,
                        )
                      }
                      className="rounded-lg px-2 py-1 active:opacity-70"
                    >
                      <Text className="text-sm font-medium text-red-500">
                        🗑 Delete
                      </Text>
                    </Pressable>
                  </View>
                </View>
              );
            })}
          </View>
        </View>
      </ScrollView>
    </View>
  );
}