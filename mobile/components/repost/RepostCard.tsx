import React, { useState, useEffect } from "react";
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
  Repeat,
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

type RepostCardProps = {
  repost: any;
  handlePostAction?: (action: string, post: any) => void;
  currentUser: any;
  hideStarButton?: boolean;
  starredUserIds?: Set<number>;
  shouldHideStar?: boolean;
  canModerateReposts?: boolean;
  context?: CardContext;
  canReport?: boolean;
};

export default function RepostCard({
  repost,
  handlePostAction,
  currentUser,
  context = "feed",
  hideStarButton = false,
  starredUserIds = new Set(),
  shouldHideStar = false,
  canReport,
  canModerateReposts = false,
}: RepostCardProps) {
  const [isStarred, setIsStarred] = useState(false);
  const isSearch = context === "search";

  const currentUserId = Number(currentUser?.id);
  const { push } = useNavigation();
  const repostUserId = Number(repost.user.id);
  const repostAvatarUri = normalizeImageUri(
    repost?.user?.avatar
  );

  const isOwnProfile = currentUserId === repostUserId;

  const hideStar =
    hideStarButton ||
    shouldHideStar ||
    isOwnProfile;

  const [menuOpen, setMenuOpen] = useState(false);

  const [reportOpen, setReportOpen] = useState(false);
  const [reportReason, setReportReason] = useState("");
  const [reportDetails, setReportDetails] = useState("");

  const handleReport = async () => {
    if (!reportReason) {
      Alert.alert("Report", "Please select a reason");
      return;
    }

    try {
      const res = await apiRequest(
        `api/post/${repost.post.id}/report/`,
        {
          method: "POST",
          data: {
            reason: reportReason,
            details: reportDetails,
          },
        }
      );

      Alert.alert("Report submitted", "Thank you for your report.");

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

  const handleStar = async (userId: number) => {
    if (userId === currentUser?.id) {
      console.warn("Cannot star yourself");
      return;
    }

    const previous = isStarred;
    setIsStarred(!previous);

    try {
      const starred = await starCreator(userId);
      setIsStarred(starred);
    } catch (err: any) {
      if (err?.data?.error === "You cannot star yourself") {
        console.warn("Self-star blocked");
        return;
      }

      setIsStarred(previous);
    }
  };

  useEffect(() => {
    if (!repost?.user?.id) return;

    setIsStarred(
      starredUserIds.has(repost.user.id)
    );
  }, [starredUserIds, repost?.user?.id]);

  const handleDeleteRepost = () => {
    handlePostAction?.(
      "delete_repost",
      repost.id
    );
  };

  const isRepostOwner =
    currentUserId === repostUserId;

  const canDeleteRepost =
    isRepostOwner ||
    canModerateReposts;

  const fetchReposts = async (page = 1) => {
    const res = await apiRequest(
      `api/post/reposts/?page=${page}`
    );

    return res.results;
  };

  const openProfile = () => {
    push(
      `/main/profile/${repost.user.username}`
    );
  };

  const openRepost = () => {
    push(`/main/reposts/${repost.id}`);
  };

  return (
    <>
      <View className="bg-white dark:bg-gray-900 border-b-4 my-4 border-gray-600 p-2">
        {/* REPOST HEADER */}
        <View className="flex-row items-center mb-2">
          {/* AVATAR */}
          <Pressable
            onPress={openProfile}
            className="mr-2"
          >
            {repostAvatarUri ? (
              <Image
                source={{ uri: repostAvatarUri }}
                accessibilityLabel={
                  repost.user.username || "User avatar"
                }
                className="w-10 h-10 rounded-full border-2 border-gray-400 dark:border-white"
                resizeMode="cover"
              />
            ) : (
              <View className="w-10 h-10 rounded-full bg-gray-400 items-center justify-center border-2 border-gray-400 dark:border-white">
                <Text className="text-white font-bold">
                  {repost.user.username
                    .slice(0, 2)
                    .toUpperCase()}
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
              {repost.user.username}
            </Text>
          </Pressable>

          {/* STAR BUTTON */}
          {!hideStar &&
            (!isStarred ? (
              <Pressable
                onPress={(e) => {
                  e.stopPropagation();

                  if (!repost?.user?.id) return;

                  handleStar(
                    repost.user.id
                  );
                }}
                className="px-2 py-1 bg-indigo-600 rounded-md mr-2 active:bg-indigo-700"
              >
                <Text className="text-xs text-white font-medium">
                  Star
                </Text>
              </Pressable>
            ) : (
              <View className="px-2 py-1 rounded-md mr-2">
                <Text className="text-xs text-white">
                  ⭐
                </Text>
              </View>
            ))}

          <Text className="text-gray-500">
            reposted
          </Text>

          {/* TIME */}
          <View className="flex-1 flex-row items-center ml-2">
            <AlarmClock
              size={15}
              color="#6b7280"
            />

            <Text className="text-gray-500 text-sm ml-1">
              {timeAgo(repost.created_at)}
            </Text>
          </View>

          {/* MENU */}
          {canDeleteRepost && (
            <View className="relative">
              <Pressable
                onPress={(e) => {
                  e.stopPropagation();
                  setMenuOpen(
                    (previous) => !previous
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
                <View className="absolute right-0 top-9 w-40 bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-700 rounded-lg shadow-lg z-50 overflow-hidden">
                  {/* DELETE */}
                  <Pressable
                    onPress={(e) => {
                      e.stopPropagation();

                      handleDeleteRepost();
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

                  {/* REPORT */}
                  {canReport &&
                    !isRepostOwner && (
                      <Pressable
                        onPress={(e) => {
                          e.stopPropagation();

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

        {/* REPOST CONTENT */}
        <Pressable
          onPress={openRepost}
          className="active:opacity-90"
        >
          {/* QUOTE TEXT */}
          {repost.repost_type === "quote" &&
            repost.quote_text && (
              <Text className="text-gray-800 dark:text-gray-200 mb-3">
                {repost.quote_text}
              </Text>
            )}

          {/* ORIGINAL POST */}
          <View className="border border-gray-300 dark:border-gray-700 p-2 rounded-2xl overflow-hidden">
            {repost.post && (
              <PostCard
                post={repost.post}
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
                isRepostContext={true}
                repostId={repost.id}
                repostOwnerId={
                  repost.user.id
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
        <View className="flex-1 bg-black/50 items-center justify-center px-5">
          <View className="w-full max-w-md bg-white dark:bg-gray-900 rounded-2xl p-5">
            {/* HEADER */}
            <View className="flex-row items-center justify-between mb-4">
              <Text className="text-lg font-bold text-gray-900 dark:text-white">
                Report Repost
              </Text>

              <Pressable
                onPress={() =>
                  setReportOpen(false)
                }
                className="p-1"
              >
                <X
                  size={22}
                  color="#6b7280"
                />
              </Pressable>
            </View>

            {/* REASONS */}
            <Text className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              Select a reason
            </Text>

            <View className="mb-4">
              {[
                "Spam",
                "Harassment",
                "Hate speech",
                "Violence",
                "Misinformation",
                "Other",
              ].map((reason) => {
                const selected =
                  reportReason === reason;

                return (
                  <Pressable
                    key={reason}
                    onPress={() =>
                      setReportReason(reason)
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
                      {reason}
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
              placeholder="Tell us more about this report..."
              placeholderTextColor="#9ca3af"
              multiline
              textAlignVertical="top"
              className="border border-gray-300 dark:border-gray-700 rounded-xl px-3 py-3 text-gray-900 dark:text-white min-h-[100px] mb-4"
            />

            {/* ACTIONS */}
            <View className="flex-row justify-end">
              <Pressable
                onPress={() => {
                  setReportOpen(false);
                  setReportReason("");
                  setReportDetails("");
                }}
                className="px-4 py-3 rounded-lg mr-2 active:bg-gray-100 dark:active:bg-gray-800"
              >
                <Text className="text-gray-700 dark:text-gray-300">
                  Cancel
                </Text>
              </Pressable>

              <Pressable
                onPress={handleReport}
                className="px-5 py-3 bg-indigo-600 rounded-lg active:bg-indigo-700"
              >
                <Text className="text-white font-semibold">
                  Submit Report
                </Text>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>
    </>
  );
}