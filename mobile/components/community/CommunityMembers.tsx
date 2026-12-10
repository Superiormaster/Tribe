import React, { useEffect, useState } from "react";
import {
  ActivityIndicator,
  Image,
  Pressable,
  Text,
  View,
} from "react-native";

import { apiRequest } from "@/utils/api";
import SearchFilter from "@/components/SearchFilter";
import { normalizeImageUri } from "@/utils/normalizeImageUri";
import AppLink from "@/components/AppLink";

type Props = {
  members: any[];
  isOwner: boolean;
  communityId: string;
};

export default function CommunityMembers({
  members,
  isOwner,
  communityId,
}: Props) {
  const [selectedMember, setSelectedMember] =
    useState<any | null>(null);

  const [search, setSearch] = useState("");
  const [filteredMembers, setFilteredMembers] =
    useState<any[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    setFilteredMembers(members);
  }, [members]);

  // SEARCH MEMBERS
  useEffect(() => {
    const delay = setTimeout(() => {
      fetchMembers();
    }, 300);

    return () => clearTimeout(delay);
  }, [search]);

  const fetchMembers = async () => {
    if (!search.trim()) {
      setFilteredMembers(members);
      return;
    }

    try {
      setLoading(true);

      const data = await apiRequest(
        `api/communities/${communityId}/members/?q=${encodeURIComponent(
          search
        )}`
      );

      setFilteredMembers(data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const action = async (
    url: string,
    user_id: number
  ) => {
    try {
      await apiRequest(
        `api/communities/${communityId}/${url}/`,
        {
          method: "POST",
          data: { user_id },
        }
      );

      setSelectedMember(null);
    } catch (err) {
      console.error(err);
    }
  };

  // Normalize role so "Admin", "ADMIN", etc. all work
  const getRole = (member: any) =>
    String(member?.role || "")
      .toLowerCase()
      .trim();

  return (
    <View className="relative">
      {loading && (
        <View className="flex-row items-center p-3">
          <ActivityIndicator
            size="small"
            color="#6366f1"
          />

          <Text className="ml-2 text-sm text-gray-500">
            Searching members...
          </Text>
        </View>
      )}

      <SearchFilter
        value={search}
        onChange={setSearch}
        placeholder="Search members..."
      />

      {!loading && filteredMembers.length === 0 && (
        <Text className="p-4 text-sm text-gray-500">
          No members found
        </Text>
      )}

      {filteredMembers.map((m) => {
        const role = getRole(m);
        const avatarUri = normalizeImageUri(m?.avatar);

        const isMemberOwner = role === "owner";
        const isMemberAdmin = role === "admin";
        const isMemberModerator = role === "moderator";

        return (
          <View
            key={m.id}
            className="z-10 flex-row items-center justify-between border-b border-gray-200 p-3 dark:border-gray-800"
          >
            {/* MEMBER */}
            <View className="flex-1 flex-row items-center gap-3">
              <AppLink
                href={`/main/profile/${m.username}`}
                prefetch={false}
                className="shrink-0"
              >
                {avatarUri ? (
                  <Image
                    source={{ uri: avatarUri }}
                    className="h-10 w-10 rounded-full border-2 border-gray-400 dark:border-white"
                    resizeMode="cover"
                  />
                ) : (
                  <View className="h-10 w-10 items-center justify-center rounded-full bg-gray-400">
                    <Text className="font-bold text-white">
                      {m.username
                        .slice(0, 2)
                        .toUpperCase()}
                    </Text>
                  </View>
                )}
              </AppLink>

              <View className="flex-1">
                <AppLink
                  href={`/main/profile/${m.username}`}
                  prefetch={false}
                >
                  <Text
                    numberOfLines={1}
                    className="font-bold text-gray-900 dark:text-gray-100"
                  >
                    {m.username}
                  </Text>
                </AppLink>

                <Text className="text-xs text-gray-500">
                  {m.role}
                </Text>
              </View>
            </View>

            {/* NEVER SHOW ACTION BUTTON FOR OWNER */}
            {isOwner && !isMemberOwner && (
              <Pressable
                onPress={() => setSelectedMember(m)}
                className="z-50 p-2"
              >
                <Text className="text-xl text-gray-700 dark:text-gray-200">
                  ⋮
                </Text>
              </Pressable>
            )}
          </View>
        );
      })}

      {/* ACTION MODAL */}
      {isOwner && selectedMember && (
        <View className="absolute bottom-12 right-3 z-[9999] w-52 rounded-xl border border-gray-200 bg-white p-2 shadow-2xl dark:border-gray-700 dark:bg-gray-900">
          <View className="gap-2">
            <Text className="text-sm text-gray-500">
              Actions for{" "}
              <Text className="font-bold">
                {selectedMember.username}
              </Text>
            </Text>

            {(() => {
              const role = String(
                selectedMember?.role || ""
              )
                .toLowerCase()
                .trim();

              const isSelectedOwner =
                role === "owner";

              const isSelectedAdmin =
                role === "admin";

              const isSelectedModerator =
                role === "moderator";

              // Never manage the owner
              if (isSelectedOwner) {
                return (
                  <Pressable
                    onPress={() =>
                      setSelectedMember(null)
                    }
                    className="w-full rounded bg-gray-300 p-2"
                  >
                    <Text className="text-center text-black">
                      Close
                    </Text>
                  </Pressable>
                );
              }

              return (
                <>
                  {/* MEMBER */}
                  {!isSelectedAdmin &&
                    !isSelectedModerator && (
                      <Pressable
                        onPress={() =>
                          action(
                            "add_moderator",
                            selectedMember.id
                          )
                        }
                        className="rounded bg-blue-500 px-2 py-1"
                      >
                        <Text className="text-center text-xs text-white">
                          Make Moderator
                        </Text>
                      </Pressable>
                    )}

                  {/* MODERATOR */}
                  {isSelectedModerator && (
                    <>
                      <Pressable
                        onPress={() =>
                          action(
                            "remove_moderator",
                            selectedMember.id
                          )
                        }
                        className="rounded bg-red-500 px-2 py-1"
                      >
                        <Text className="text-center text-xs text-white">
                          Remove Moderator
                        </Text>
                      </Pressable>

                      <Pressable
                        onPress={() =>
                          action(
                            "add_admin",
                            selectedMember.id
                          )
                        }
                        className="rounded bg-indigo-500 px-2 py-1"
                      >
                        <Text className="text-center text-xs text-white">
                          Make Admin
                        </Text>
                      </Pressable>
                    </>
                  )}

                  {/* NORMAL MEMBER → ADMIN */}
                  {!isSelectedAdmin &&
                    !isSelectedModerator && (
                      <Pressable
                        onPress={() =>
                          action(
                            "add_admin",
                            selectedMember.id
                          )
                        }
                        className="rounded bg-indigo-500 px-2 py-1"
                      >
                        <Text className="text-center text-xs text-white">
                          Make Admin
                        </Text>
                      </Pressable>
                    )}

                  {/* ADMIN */}
                  {isSelectedAdmin && (
                    <Pressable
                      onPress={() =>
                        action(
                          "remove_admin",
                          selectedMember.id
                        )
                      }
                      className="rounded bg-yellow-500 px-2 py-1"
                    >
                      <Text className="text-center text-xs text-black">
                        Remove Admin
                      </Text>
                    </Pressable>
                  )}

                  {/* BAN */}
                  <Pressable
                    onPress={() =>
                      action(
                        "ban",
                        selectedMember.id
                      )
                    }
                    className="rounded bg-red-500 px-2 py-1"
                  >
                    <Text className="text-center text-xs text-white">
                      Ban
                    </Text>
                  </Pressable>

                  {/* RESTORE BAN */}
                  <Pressable
                    onPress={() =>
                      action(
                        "unban",
                        selectedMember.id
                      )
                    }
                    className="rounded bg-red-500 px-2 py-1"
                  >
                    <Text className="text-center text-xs text-white">
                      Restore ban
                    </Text>
                  </Pressable>

                  {/* CLOSE */}
                  <Pressable
                    onPress={() =>
                      setSelectedMember(null)
                    }
                    className="w-full rounded bg-gray-300 p-2"
                  >
                    <Text className="text-center text-black">
                      Close
                    </Text>
                  </Pressable>
                </>
              );
            })()}
          </View>
        </View>
      )}
    </View>
  );
}