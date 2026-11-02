import React, {
  Dispatch,
  SetStateAction,
} from "react";
import {
  Pressable,
  Text,
  View,
} from "react-native";

import PostCard from "@/components/PostCard";
import ReelCard from "@/components/ReelCard";
import ShareCard from "@/components/share/SharePostCard";

type PendingItem = {
  type: "post" | "share";
  id: number;
};

type Props = {
  pendingPosts: any[];
  selectMode: boolean;
  selectedPosts: PendingItem[];
  toggleSelect: (item: PendingItem) => void;
  setActionType: (
    type: "approve" | "reject"
  ) => void;
  setSelectMode: Dispatch<SetStateAction<boolean>>;
  canModerate: boolean;
  handleModeration: (
    action: "approve" | "reject",
    items: PendingItem[]
  ) => void;
  currentUser: any;
  starredUserIds: Set<number>;
};

export default function CommunityPending({
  pendingPosts,
  selectMode,
  selectedPosts,
  toggleSelect,
  setActionType,
  setSelectMode,
  canModerate,
  handleModeration,
  currentUser,
  starredUserIds,
}: Props) {
  const isSelected = (
    type: "post" | "share",
    id: number
  ) => {
    return selectedPosts.some(
      (item) =>
        item.type === type &&
        Number(item.id) === Number(id)
    );
  };

  const getItemKey = (item: any): PendingItem => ({
    type: item.type === "share" ? "share" : "post",
    id: Number(item.id),
  });

  const selectAll = () => {
    if (selectedPosts.length === pendingPosts.length) {
      setSelectMode(false);

      selectedPosts.forEach((item) =>
        toggleSelect(item)
      );

      return;
    }

    setSelectMode(true);

    pendingPosts.forEach((item) => {
      const selection = getItemKey(item);

      if (
        !isSelected(
          selection.type,
          selection.id
        )
      ) {
        toggleSelect(selection);
      }
    });
  };

  const clearSelection = () => {
    selectedPosts.forEach((item) =>
      toggleSelect(item)
    );

    setSelectMode(false);
  };

  const handleAction = (
    action: "approve" | "reject"
  ) => {
    if (!selectedPosts.length) {
      return;
    }

    handleModeration(
      action,
      selectedPosts
    );
  };

  return (
    <View className="w-full max-w-3xl self-center">
      {/* MODERATION HEADER */}
      {canModerate && (
        <View className="z-30 mb-4 flex-row items-center justify-between gap-3 border-b border-gray-200 bg-gray-200 px-3 py-3 dark:border-gray-800 dark:bg-gray-950">
          <View>
            <Text className="font-semibold text-gray-900 dark:text-gray-100">
              Pending posts
            </Text>

            <Text className="text-xs text-gray-500">
              {pendingPosts.length} pending
            </Text>
          </View>

          <View className="flex-row items-center gap-2">
            {selectMode && (
              <Pressable
                onPress={selectAll}
                className="rounded-lg bg-gray-100 px-3 py-2 dark:bg-gray-800"
              >
                <Text className="text-sm font-medium text-gray-800 dark:text-gray-200">
                  {selectedPosts.length ===
                  pendingPosts.length
                    ? "Clear all"
                    : "Select all"}
                </Text>
              </Pressable>
            )}

            <Pressable
              onPress={() => {
                if (selectMode) {
                  clearSelection();
                } else {
                  setSelectMode(true);
                }
              }}
              className="rounded-lg bg-blue-600 px-4 py-2"
            >
              <Text className="text-sm font-semibold text-white">
                {selectMode ? "Cancel" : "Select"}
              </Text>
            </Pressable>
          </View>
        </View>
      )}

      {/* EMPTY */}
      {pendingPosts.length === 0 && (
        <View className="py-20">
          <Text className="text-center text-gray-500">
            No pending posts.
          </Text>
        </View>
      )}

      {/* PENDING POSTS */}
      <View>
        {pendingPosts.map((item) => {
          const selection = getItemKey(item);

          const selected = isSelected(
            selection.type,
            selection.id
          );

          const handleSelect = () => {
            if (!selectMode) {
              return;
            }

            toggleSelect(selection);
          };

          return (
            <View
              key={`${selection.type}-${selection.id}`}
              className={`relative mb-16 w-full overflow-hidden rounded-xl ${
                selectMode && selected
                  ? "border-2 border-blue-500"
                  : ""
              }`}
            >
              {/* SELECTION BUTTON */}
              {selectMode && (
                <Pressable
                  accessibilityLabel={
                    selected
                      ? "Deselect item"
                      : "Select item"
                  }
                  onPress={() =>
                    toggleSelect(selection)
                  }
                  className="absolute right-3 top-3 z-20 h-9 w-9 items-center justify-center rounded-full border-2 border-gray-400 bg-white shadow-md dark:bg-gray-900"
                >
                  {selected ? (
                    <View className="h-6 w-6 items-center justify-center rounded-full bg-blue-600">
                      <Text className="text-sm text-white">
                        ✓
                      </Text>
                    </View>
                  ) : (
                    <View className="h-6 w-6 rounded-full bg-transparent" />
                  )}
                </Pressable>
              )}

              {/* SHARE */}
              {item.type === "share" ? (
                <Pressable
                  disabled={!selectMode}
                  onPress={handleSelect}
                >
                  <ShareCard
                    share={item}
                    currentUser={currentUser}
                    hideStarButton
                    starredUserIds={starredUserIds}
                    onSelect={() =>
                      toggleSelect(selection)
                    }
                    onLongPress={() => {
                      setSelectMode(true);
                      toggleSelect(selection);
                    }}
                    setSelectMode={setSelectMode}
                  />
                </Pressable>
              ) : item.content_type ===
                "short_video" ? (
                /* REEL */
                <Pressable
                  disabled={!selectMode}
                  onPress={handleSelect}
                >
                  <ReelCard
                    post={item}
                    hideCommunityName
                    showManageButtons={canModerate}
                    isPending
                    canBulkSelect={selectMode}
                    isSelected={selected}
                    showPinnedLabel={false}
                    onSelect={() =>
                      toggleSelect(selection)
                    }
                    onLongPress={() => {
                      setSelectMode(true);
                      toggleSelect(selection);
                    }}
                    setSelectMode={
                      setSelectMode
                    }
                  />
                </Pressable>
              ) : (
                /* POST */
                <Pressable
                  disabled={!selectMode}
                  onPress={handleSelect}
                >
                  <PostCard
                    post={item}
                    hideCommunityName
                    hideStarButton
                    isPending
                    showManageButtons={
                      canModerate
                    }
                    canBulkSelect={
                      selectMode
                    }
                    isSelected={selected}
                    onSelect={() =>
                      toggleSelect(selection)
                    }
                    onLongPress={() => {
                      setSelectMode(true);
                      toggleSelect(selection);
                    }}
                    setSelectMode={
                      setSelectMode
                    }
                    canDelete={canModerate}
                    canEdit={canModerate}
                    canRepost={false}
                    onApprove={(id) =>
                      handleModeration(
                        "approve",
                        [
                          {
                            type: "post",
                            id,
                          },
                        ]
                      )
                    }
                    onReject={(id) =>
                      handleModeration(
                        "reject",
                        [
                          {
                            type: "post",
                            id,
                          },
                        ]
                      )
                    }
                  />
                </Pressable>
              )}
            </View>
          );
        })}
      </View>

      {/* BULK ACTION BAR */}
      {selectMode &&
        canModerate &&
        selectedPosts.length > 0 && (
          <View className="absolute bottom-0 left-0 right-0 z-50 border-t border-gray-200 bg-white px-4 py-3 shadow-xl dark:border-gray-800 dark:bg-gray-950">
            <View className="mx-auto w-full max-w-3xl flex-row items-center justify-between gap-3">
              <View>
                <Text className="font-semibold text-gray-900 dark:text-white">
                  {selectedPosts.length} selected
                </Text>

                <Pressable
                  onPress={clearSelection}
                >
                  <Text className="text-xs text-gray-500">
                    Clear selection
                  </Text>
                </Pressable>
              </View>

              <View className="flex-row gap-2">
                <Pressable
                  onPress={() =>
                    handleAction("reject")
                  }
                  className="rounded-lg bg-red-600 px-4 py-2"
                >
                  <Text className="text-sm font-semibold text-white">
                    Reject
                  </Text>
                </Pressable>

                <Pressable
                  onPress={() =>
                    handleAction("approve")
                  }
                  className="rounded-lg bg-green-600 px-4 py-2"
                >
                  <Text className="text-sm font-semibold text-white">
                    Approve
                  </Text>
                </Pressable>
              </View>
            </View>
          </View>
        )}
    </View>
  );
}