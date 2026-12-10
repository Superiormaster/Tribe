import React, { useEffect, useState } from "react";
import {
  Alert,
  Image,
  Modal,
  Pressable,
  Text,
  TextInput,
  View,
} from "react-native";

import AppLink from "@/components/AppLink";
import { normalizeImageUri } from "@/utils/normalizeImageUri";
import {
  Share2,
  AlarmClock,
  MoreHorizontal,
  Trash2,
  Flag,
  X,
} from "lucide-react-native";

import { timeAgo } from "@/utils/timeAgo";
import { starCreator } from "@/lib/api";
import PostCard from "@/components/PostCard";
import { apiRequest } from "@/utils/api";
import { useNavigation } from "@/utils/useNavigation";

type CardContext =
  | "feed"
  | "profile"
  | "community"
  | "search";

type ShareCardProps = {
  share: any;

  handlePostAction?: (
    action: string,
    postId: number,
  ) => void | Promise<void>;

  currentUser: any;

  canBulkSelect?: boolean;
  isSelected?: boolean;

  onSelect?: () => void;
  onLongPress?: () => void;

  setSelectMode?: React.Dispatch<
    React.SetStateAction<boolean>
  >;

  hideStarButton?: boolean;
  starredUserIds?: Set<number>;
  shouldHideStar?: boolean;
  canModerateShares?: boolean;
  canReport?: boolean;
  context?: CardContext;
};

export default function ShareCard({
  share,
  handlePostAction,
  currentUser,
  context = "feed",

  canBulkSelect = false,
  isSelected = false,

  onSelect,
  onLongPress,
  setSelectMode,

  hideStarButton = false,
  starredUserIds = new Set(),
  shouldHideStar = false,
  canModerateShares = false,
  canReport = true,
}: ShareCardProps) {
  const [isStarred, setIsStarred] =
    useState(false);

  const [menuOpen, setMenuOpen] =
    useState(false);

  const [reportOpen, setReportOpen] =
    useState(false);

  const [reportReason, setReportReason] =
    useState("");

  const [reportDetails, setReportDetails] =
    useState("");

  const { push } = useNavigation();

  const currentUserId =
    Number(currentUser?.id);

  const shareUserId =
    Number(share?.user?.id);
  
  const shareAvatarUri = normalizeImageUri(
    share?.user?.avatar
  );

  const isOwnProfile =
    currentUserId === shareUserId;

  const hideStar =
    hideStarButton ||
    shouldHideStar ||
    isOwnProfile;

  const handleStar = async (
    userId: number
  ) => {
    if (userId === currentUserId) {
      console.warn(
        "Cannot star yourself"
      );
      return;
    }

    const previous = isStarred;

    setIsStarred(!previous);

    try {
      const starred =
        await starCreator(userId);

      setIsStarred(starred);
    } catch (err: any) {
      if (
        err?.data?.error ===
        "You cannot star yourself"
      ) {
        console.warn(
          "Self-star blocked"
        );
        return;
      }

      setIsStarred(previous);
    }
  };

  useEffect(() => {
    if (!share?.user?.id) {
      return;
    }

    setIsStarred(
      starredUserIds.has(
        Number(share.user.id)
      )
    );
  }, [
    starredUserIds,
    share?.user?.id,
  ]);

  const handleDeleteShare = () => {
    handlePostAction?.(
      "delete_share",
      share.id
    );
  };

  const handleReport = async () => {
    if (!reportReason) {
      Alert.alert(
        "Report",
        "Please select a reason"
      );
      return;
    }

    if (!share?.post?.id) {
      Alert.alert(
        "Report",
        "Unable to report this post"
      );
      return;
    }

    try {
      await apiRequest(
        `api/post/${share.post.id}/report/`,
        {
          method: "POST",
          data: {
            reason: reportReason,
            details: reportDetails,
          },
        }
      );

      Alert.alert(
        "Report submitted",
        "Thank you for your report."
      );

      setReportOpen(false);
      setReportReason("");
      setReportDetails("");
    } catch (err: any) {
      Alert.alert(
        "Error",
        err?.data?.message ||
          "Failed to submit report"
      );

      console.error(err);
    }
  };

  const isShareOwner =
    currentUserId === shareUserId;

  const canDeleteShare =
    isShareOwner ||
    canModerateShares;

  const openShare = () => {
    if (!share?.id) {
      return;
    }

    push(`/main/share/${share.id}`);
  };

  const openProfile = () => {
    if (!share?.user?.username) {
      return;
    }

    push(
      `/main/profile/${share.user.username}`
    );
  };

  return (
    <>
      <View
        className={`relative bg-white dark:bg-gray-900 border-b-4 border-gray-600 p-2 my-4 ${
          canBulkSelect && isSelected
            ? "border-2 border-blue-500 rounded-xl"
            : ""
        }`}
      >
        {/* HEADER */}
        <View className="flex-row items-center mb-2">
          {/* AVATAR */}
          <Pressable
            onPress={openProfile}
            onLongPress={() => {
              if (canBulkSelect) {
                onLongPress?.();
              }
            }}
            className="mr-2"
          >
            {shareAvatarUri ? (
              <Image
                source={{ uri: shareAvatarUri }}
                accessibilityLabel={
                  share?.user?.username || "User avatar"
                }
                className="w-10 h-10 rounded-full border-2 border-gray-400 dark:border-white"
                resizeMode="cover"
              />
            ) : (
              <View className="w-10 h-10 rounded-full bg-gray-400 items-center justify-center border-2 border-gray-400 dark:border-white">
                <Text className="text-white font-bold">
                  {share?.user?.username
                    ?.slice(0, 2)
                    .toUpperCase() || "??"}
                </Text>
              </View>
            )}
          </Pressable>

          {/* USERNAME */}
          <Pressable
            onPress={openProfile}
            className="mr-2"
          >
            <Text className="font-semibold text-gray-800 dark:text-gray-200">
              {share.user.username}
            </Text>
          </Pressable>

          {/* STAR BUTTON */}
          {!hideStar &&
            (!isStarred ? (
              <Pressable
                onPress={(event) => {
                  event.stopPropagation();

                  if (
                    !share?.user?.id
                  ) {
                    return;
                  }

                  handleStar(
                    Number(
                      share.user.id
                    )
                  );
                }}
                className="px-2 py-1 bg-indigo-600 rounded-md mr-2 active:bg-indigo-700"
              >
                <Text className="text-xs text-white">
                  Star
                </Text>
              </Pressable>
            ) : (
              <View className="px-2 py-1 mr-2">
                <Text className="text-xs text-white">
                  ⭐
                </Text>
              </View>
            ))}

          {/* SHARE LABEL */}
          <View className="flex-row items-center">
            <Share2
              size={15}
              color="#6b7280"
            />

            <Text className="ml-1 text-gray-500">
              shared
            </Text>
          </View>

          {/* TIME */}
          <View className="ml-2 flex-1 flex-row items-center">
            <AlarmClock
              size={15}
              color="#6b7280"
            />

            <Text className="ml-1 text-gray-500 text-sm">
              {timeAgo(
                share.created_at
              )}
            </Text>
          </View>

          {/* MENU */}
          {(canDeleteShare ||
            (canReport &&
              !isShareOwner)) && (
            <View className="relative">
              <Pressable
                onPress={(event) => {
                  event.stopPropagation();

                  setMenuOpen(
                    (previous) =>
                      !previous
                  );
                }}
                className="p-1 rounded-full active:bg-gray-200 dark:active:bg-gray-800"
              >
                <MoreHorizontal
                  size={20}
                  color="#6b7280"
                />
              </Pressable>

              {menuOpen && (
                <View className="absolute right-0 top-9 w-40 bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-700 rounded-lg z-50 overflow-hidden">
                  {/* DELETE */}
                  {canDeleteShare && (
                    <Pressable
                      onPress={() => {
                        handleDeleteShare();
                        setMenuOpen(false);
                      }}
                      className="flex-row items-center px-3 py-3 active:bg-gray-100 dark:active:bg-gray-700"
                    >
                      <Trash2
                        size={17}
                        color="#ef4444"
                      />

                      <Text className="ml-2 text-red-500">
                        Delete
                      </Text>
                    </Pressable>
                  )}

                  {/* REPORT */}
                  {canReport &&
                    !isShareOwner && (
                      <Pressable
                        onPress={() => {
                          setMenuOpen(false);
                          setReportOpen(true);
                        }}
                        className="flex-row items-center px-3 py-3 active:bg-gray-100 dark:active:bg-gray-700"
                      >
                        <Flag
                          size={17}
                          color="#6b7280"
                        />

                        <Text className="ml-2 text-gray-700 dark:text-gray-300">
                          Report
                        </Text>
                      </Pressable>
                    )}
                </View>
              )}
            </View>
          )}
        </View>

        {/* SHARE CONTENT */}
        <Pressable
          onPress={openShare}
          onLongPress={() => {
            if (canBulkSelect) {
              onLongPress?.();
            }
          }}
          className="active:opacity-90"
        >
          {/* SHARE TEXT */}
          {share.share_text && (
            <Text className="text-gray-800 dark:text-gray-200 mb-4">
              {share.share_text}
            </Text>
          )}

          {/* ORIGINAL POST */}
          <View className="border border-gray-300 dark:border-gray-700 p-3 rounded-2xl overflow-hidden">
            {share.post && (
              <PostCard
                post={share.post}
                hideCommunityName={false}
                isEmbedded={true}
                canEdit={false}
                canDelete={false}
                canRepost={false}
                showPinnedLabel={false}
                showManageButtons={false}
                handlePostAction={
                  handlePostAction
                }
                hideStarButton={true}
                showJoinButton={false}
                shouldHideStar={true}
                isShareContext={true}
                shareId={share.id}
                shareOwnerId={
                  share.user.id
                }
              />
            )}
          </View>
        </Pressable>
      </View>

      {/* REPORT MODAL */}
      <Modal
        visible={reportOpen}
        transparent
        animationType="fade"
        onRequestClose={() =>
          setReportOpen(false)
        }
      >
        <Pressable
          className="flex-1 bg-black/50 items-center justify-center px-4"
          onPress={() =>
            setReportOpen(false)
          }
        >
          <Pressable
            onPress={(event) =>
              event.stopPropagation()
            }
            className="w-full max-w-md rounded-xl bg-white dark:bg-gray-900 p-5"
          >
            {/* HEADER */}
            <View className="flex-row items-center justify-between mb-4">
              <Text className="text-lg font-semibold text-gray-900 dark:text-gray-100">
                Report post
              </Text>

              <Pressable
                onPress={() =>
                  setReportOpen(false)
                }
                className="p-1"
              >
                <X
                  size={21}
                  color="#6b7280"
                />
              </Pressable>
            </View>

            {/* REASON */}
            <Text className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              Reason
            </Text>

            <View className="mb-4">
              {[
                {
                  value: "spam",
                  label: "Spam",
                },
                {
                  value: "harassment",
                  label: "Harassment",
                },
                {
                  value: "hate",
                  label: "Hate speech",
                },
                {
                  value: "violence",
                  label: "Violence",
                },
                {
                  value: "nudity",
                  label:
                    "Nudity or sexual content",
                },
                {
                  value: "misinformation",
                  label:
                    "False information",
                },
                {
                  value: "other",
                  label: "Other",
                },
              ].map((reason) => {
                const selected =
                  reportReason ===
                  reason.value;

                return (
                  <Pressable
                    key={reason.value}
                    onPress={() =>
                      setReportReason(
                        reason.value
                      )
                    }
                    className={`flex-row items-center px-3 py-3 mb-2 rounded-lg border ${
                      selected
                        ? "border-indigo-600 bg-indigo-50 dark:bg-indigo-950"
                        : "border-gray-300 dark:border-gray-700"
                    }`}
                  >
                    <View
                      className={`w-4 h-4 rounded-full border-2 mr-3 items-center justify-center ${
                        selected
                          ? "border-indigo-600"
                          : "border-gray-400"
                      }`}
                    >
                      {selected && (
                        <View className="w-2 h-2 rounded-full bg-indigo-600" />
                      )}
                    </View>

                    <Text className="text-gray-800 dark:text-gray-200">
                      {reason.label}
                    </Text>
                  </Pressable>
                );
              })}
            </View>

            {/* DETAILS */}
            <Text className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              Additional details
            </Text>

            <TextInput
              value={reportDetails}
              onChangeText={setReportDetails}
              placeholder="Tell us more..."
              placeholderTextColor="#9ca3af"
              multiline
              textAlignVertical="top"
              className="w-full min-h-[100px] rounded-lg border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 px-3 py-3"
            />

            {/* BUTTONS */}
            <View className="flex-row justify-end mt-5">
              <Pressable
                onPress={() => {
                  setReportOpen(false);
                  setReportReason("");
                  setReportDetails("");
                }}
                className="px-4 py-3 rounded-lg bg-gray-200 dark:bg-gray-700 mr-2 active:bg-gray-300 dark:active:bg-gray-600"
              >
                <Text className="text-gray-800 dark:text-gray-200">
                  Cancel
                </Text>
              </Pressable>

              <Pressable
                onPress={handleReport}
                className="px-4 py-3 rounded-lg bg-red-600 active:bg-red-700"
              >
                <Text className="text-white font-semibold">
                  Submit report
                </Text>
              </Pressable>
            </View>
          </Pressable>
        </Pressable>
      </Modal>
    </>
  );
}