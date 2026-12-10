import React, {
  useCallback,
  useEffect,
  useState,
  useContext,
} from "react";

import {
  Alert,
  Image,
  Pressable,
  ScrollView,
  Text,
  View,
} from "react-native";
import { normalizeImageUri } from "@/utils/normalizeImageUri";

import { useNavigation } from "@/utils/useNavigation";
import { apiRequest } from "@/utils/api";
import { UserContext } from "@/components/UserContext";
import { useShareSheet } from "@/components/share/ShareContext";

import {
  ArrowLeft,
  Bell,
  BellOff,
  CalendarDays,
  ChevronRight,
  Crown,
  Globe,
  LogOut,
  Share2,
  Shield,
  Users,
} from "lucide-react-native";

type CommunityPerson = {
  id: number;
  username: string;
  avatar?: string | null;
  role?: string | null;
};

type CommunityData = {
  id: number;
  name: string;
  description?: string | null;
  rules?: string | null;

  cover_image_url?: string | null;
  intro_video_url?: string | null;

  website?: string | null;

  members_count?: number;

  owner?: CommunityPerson | null;
  admins?: CommunityPerson[];
  moderators?: CommunityPerson[];

  my_role?: string | null;
  joined?: boolean;

  permissions?: {
    allow_reels?: boolean;
    allow_videos?: boolean;
  };

  is_muted?: boolean;
};

type Props = {
  communityId: number;
};

export default function CommunityInfo({
  communityId,
}: Props) {
  const { user } = useContext(UserContext)!;
  const { back, push } = useNavigation();
  const { showShare } = useShareSheet();

  const [community, setCommunity] =
    useState<CommunityData | null>(null);

  const [loading, setLoading] =
    useState(true);

  const [error, setError] =
    useState<string | null>(null);

  const [isMuted, setIsMuted] =
    useState(false);

  const [showAdmins, setShowAdmins] =
    useState(false);

  const [showModerators, setShowModerators] =
    useState(false);

  const currentUserId =
    Number(user?.id);
  
  const coverImageUri = normalizeImageUri(
    community?.cover_image_url
  );
  
  const ownerAvatarUri = normalizeImageUri(
    community?.owner?.avatar
  );

  const isOwner =
    Number(community?.owner?.id) === currentUserId ||
    community?.my_role === "owner";

  const canManage =
    isOwner ||
    community?.my_role === "admin" ||
    community?.my_role === "moderator";

  // =========================
  // LOAD COMMUNITY INFO
  // =========================

  useEffect(() => {
    let cancelled = false;

    const loadCommunity = async () => {
      try {
        setLoading(true);
        setError(null);

        const data =
          await apiRequest(
            `api/communities/${communityId}/info/`
          );

        if (!cancelled) {
          setCommunity(data);

          // Backend can return this later.
          setIsMuted(
            Boolean(data?.is_muted)
          );
        }
      } catch (err) {
        console.error(
          "[COMMUNITY INFO] Failed to load:",
          err
        );

        if (!cancelled) {
          setError(
            "Unable to load community information."
          );
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    };

    loadCommunity();

    return () => {
      cancelled = true;
    };
  }, [communityId]);

  // =========================
  // LEAVE COMMUNITY
  // =========================

  const handleLeave = async () => {
    if (!community) return;

    Alert.alert(
      "Leave Community",
      `Are you sure you want to leave "${community.name}"?`,
      [
        {
          text: "Cancel",
          style: "cancel",
        },
        {
          text: "Leave",
          style: "destructive",
          onPress: async () => {
            try {
              await apiRequest(
                `api/communities/${communityId}/leave/`,
                {
                  method: "POST",
                }
              );

              push("/main/messages/");
            } catch (err) {
              console.error(
                "[COMMUNITY INFO] Failed to leave community:",
                err
              );

              Alert.alert(
                "Error",
                "Failed to leave community. Please try again."
              );
            }
          },
        },
      ]
    );
  };

  const rules = (community?.rules || "")
    .split("\n")
    .map((rule: string) => rule.trim())
    .filter(Boolean);

  const handleShowAdmins = () => {
    setShowAdmins((prev) => !prev);
  };

  const handleShowModerators = () => {
    setShowModerators((prev) => !prev);
  };

  // =========================
  // MUTE
  // =========================

  const handleMute = async () => {
    try {
      await apiRequest(
        `api/communities/${communityId}/mute/`,
        {
          method: isMuted
            ? "DELETE"
            : "POST",
        }
      );

      setIsMuted((prev) => !prev);
    } catch (err) {
      console.error(
        "[COMMUNITY INFO] Mute failed:",
        err
      );
    }
  };

  // =========================
  // PROFILE
  // =========================

  const openProfile = (
    username?: string | null
  ) => {
    if (!username) return;

    push(
      `/main/profile/${username}`
    );
  };

  // =========================
  // LOADING
  // =========================

  if (loading) {
    return (
      <View className="flex-1 bg-white dark:bg-[#0b141a]">
        {/* HEADER */}
        <View className="h-14 flex-row items-center border-b border-gray-200 px-4 dark:border-gray-800">
          <View className="h-5 w-28 rounded bg-gray-200 dark:bg-gray-800" />
        </View>

        <View>
          {/* COVER */}
          <View className="h-52 bg-gray-200 dark:bg-gray-800" />

          <View className="px-5 pt-5">
            <View className="h-7 w-48 rounded bg-gray-200 dark:bg-gray-800" />

            <View className="mt-3 h-4 w-32 rounded bg-gray-200 dark:bg-gray-800" />

            <View className="mt-5 h-16 w-full rounded bg-gray-200 dark:bg-gray-800" />
          </View>
        </View>
      </View>
    );
  }

  // =========================
  // ERROR
  // =========================

  if (error || !community) {
    return (
      <View className="flex-1 bg-white dark:bg-[#0b141a]">
        <View className="h-14 flex-row items-center border-b border-gray-200 px-4 dark:border-gray-800">
          <Pressable
            onPress={back}
            className="-ml-2 rounded-full p-2"
          >
            <ArrowLeft
              size={22}
              color="#6b7280"
            />
          </Pressable>

          <Text className="ml-2 font-semibold text-gray-900 dark:text-gray-100">
            Community Info
          </Text>
        </View>

        <View className="flex-1 items-center justify-center px-6">
          <Text className="text-center text-gray-500 dark:text-gray-400">
            {error || "Community not found."}
          </Text>

          <Pressable
            onPress={back}
            className="mt-4 rounded-lg bg-gray-200 px-4 py-2 dark:bg-gray-800"
          >
            <Text className="font-medium text-gray-900 dark:text-gray-100">
              Go Back
            </Text>
          </Pressable>
        </View>
      </View>
    );
  }

  return (
    <View className="flex-1 bg-gray-100 dark:bg-[#0b141a]">
      {/* =========================
          HEADER
      ========================= */}

      <View className="z-30 h-14 flex-row items-center border-b border-gray-200 bg-white px-4 dark:border-gray-800 dark:bg-gray-900">
        <Pressable
          onPress={back}
          className="-ml-2 rounded-full p-2"
        >
          <ArrowLeft
            size={22}
            color="#6b7280"
          />
        </Pressable>

        <Text className="ml-2 font-semibold text-gray-900 dark:text-gray-100">
          Community Info
        </Text>
      </View>

      <ScrollView
        className="flex-1"
        showsVerticalScrollIndicator={false}
        contentContainerClassName="pb-10"
      >
        <View className="mx-auto w-full max-w-2xl">
          {/* =========================
              COVER
          ========================= */}

          <View className="h-52 overflow-hidden bg-gray-300 dark:bg-gray-800">
            {coverImageUri ? (
              <Image
                source={{ uri: coverImageUri }}
                resizeMode="cover"
                className="h-full w-full"
              />
            ) : (
              <View className="h-full w-full items-center justify-center">
                <Text className="text-5xl font-bold text-gray-700 dark:text-gray-200">
                  {community.name
                    ?.charAt(0)
                    ?.toUpperCase()}
                </Text>
              </View>
            )}
          </View>

          {/* =========================
              BASIC INFO
          ========================= */}

          <View className="bg-white px-5 py-5 dark:bg-gray-900">
            <View className="flex-row items-start justify-between gap-4">
              <View className="min-w-0 flex-1">
                <Text className="text-2xl font-bold text-gray-900 dark:text-gray-100">
                  {community.name}
                </Text>

                <View className="mt-2 flex-row items-center gap-2">
                  <Users
                    size={16}
                    color="#6b7280"
                  />

                  <Text className="text-sm text-gray-500">
                    {community.members_count ?? 0} members
                  </Text>
                </View>
              </View>

              {/* SHARE
              <Pressable
                onPress={() => showShare(community)}
                className="shrink-0 rounded-full bg-gray-100 p-2.5 dark:bg-gray-800"
              >
                <Share2
                  size={19}
                  color="#6b7280"
                />
              </Pressable>
              */}
            </View>

            {community.description && (
              <Text className="mt-4 text-sm leading-6 text-gray-600 dark:text-gray-400">
                {community.description}
              </Text>
            )}

            {community.website && (
              <Pressable
                onPress={() => {
                  // Keep website visible here.
                  // External linking can be handled
                  // with Linking if needed.
                }}
                className="mt-4 flex-row items-center gap-2"
              >
                <Globe
                  size={17}
                  color="#2563eb"
                />

                <Text
                  numberOfLines={3}
                  className="flex-1 text-sm text-blue-600 dark:text-blue-400"
                >
                  {community.website}
                </Text>
              </Pressable>
            )}
          </View>

          {/* =========================
              RULES
          ========================= */}

          {rules.length > 0 && (
            <View className="mt-2 bg-white dark:bg-gray-900">
              <View className="px-5 py-4">
                <Text className="font-semibold text-gray-900 dark:text-gray-100">
                  Community Rules
                </Text>

                <View className="mt-3 gap-3">
                  {rules.map(
                    (
                      rule: string,
                      index: number
                    ) => (
                      <View
                        key={index}
                        className="flex-row gap-3"
                      >
                        <Text className="shrink-0 font-semibold text-gray-900 dark:text-gray-100">
                          {index + 1}.
                        </Text>

                        <Text className="flex-1 text-sm leading-6 text-gray-900 dark:text-gray-100">
                          {rule}
                        </Text>
                      </View>
                    )
                  )}
                </View>
              </View>
            </View>
          )}

          {/* =========================
              OWNER
          ========================= */}

          {community.owner && (
            <View className="mt-2 bg-white dark:bg-gray-900">
              <View className="px-5 py-4">
                <Text className="text-sm font-semibold text-gray-500">
                  Owner
                </Text>
              </View>

              <Pressable
                onPress={() =>
                  openProfile(
                    community.owner?.username
                  )
                }
                className="w-full flex-row items-center gap-3 px-5 py-3"
              >
                <View className="h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-full bg-gray-300 dark:bg-gray-700">
                  {ownerAvatarUri ? (
                    <Image
                      source={{ uri: ownerAvatarUri }}
                      resizeMode="cover"
                      className="h-full w-full"
                    />
                  ) : (
                    <Text className="font-semibold text-gray-900 dark:text-gray-100">
                      {community.owner.username
                        ?.charAt(0)
                        ?.toUpperCase()}
                    </Text>
                  )}
                </View>

                <View className="min-w-0 flex-1">
                  <Text
                    numberOfLines={1}
                    className="font-medium text-gray-900 dark:text-gray-100"
                  >
                    @{community.owner.username}
                  </Text>

                  <Text className="text-xs text-gray-500">
                    Community owner
                  </Text>
                </View>

                <Crown
                  size={18}
                  color="#eab308"
                />
              </Pressable>
            </View>
          )}

          {/* =========================
              ADMINS
          ========================= */}

          <View className="mt-2 bg-white dark:bg-gray-900">
            <Pressable
              onPress={handleShowAdmins}
              className="w-full flex-row items-center gap-3 px-5 py-4"
            >
              <Shield
                size={20}
                color="#6b7280"
              />

              <View className="flex-1">
                <Text className="font-medium text-gray-900 dark:text-gray-100">
                  Admins
                </Text>

                <Text className="text-xs text-gray-500">
                  {community.admins?.length || 0} community
                  administrator
                  {(community.admins?.length || 0) !==
                  1
                    ? "s"
                    : ""}
                </Text>
              </View>

              <View
                className={
                  showAdmins
                    ? "rotate-90"
                    : ""
                }
              >
                <ChevronRight
                  size={19}
                  color="#6b7280"
                />
              </View>
            </Pressable>

            {showAdmins && (
              <View className="border-t border-gray-100 dark:border-gray-800">
                {!community.admins?.length ? (
                  <View className="px-5 py-6">
                    <Text className="text-center text-sm text-gray-500">
                      No administrators found.
                    </Text>
                  </View>
                ) : (
                  community.admins.map(
                    (admin) => {
                    const adminAvatarUri = normalizeImageUri(
                      admin?.avatar
                    );

                    return (
                      <Pressable
                        key={admin.id}
                        onPress={() =>
                          openProfile(
                            admin.username
                          )
                        }
                        className="w-full flex-row items-center gap-3 px-5 py-3"
                      >
                        <View className="h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-full bg-gray-300 dark:bg-gray-700">
                          {adminAvatarUri ? (
                            <Image
                              source={{ uri: adminAvatarUri }}
                              resizeMode="cover"
                              className="h-full w-full"
                            />
                          ) : (
                            <Text className="font-medium text-gray-900 dark:text-gray-100">
                              {admin.username
                                ?.charAt(0)
                                ?.toUpperCase()}
                            </Text>
                          )}
                        </View>

                        <View className="min-w-0 flex-1">
                          <Text
                            numberOfLines={1}
                            className="font-medium text-gray-900 dark:text-gray-100"
                          >
                            @{admin.username}
                          </Text>

                          <Text className="text-xs text-gray-500">
                            Administrator
                          </Text>
                        </View>
                      </Pressable>
                    );
                  })
                )}
              </View>
            )}
          </View>

          {/* =========================
              MODERATORS
          ========================= */}

          <View className="mt-2 bg-white dark:bg-gray-900">
            <Pressable
              onPress={handleShowModerators}
              className="w-full flex-row items-center gap-3 px-5 py-4"
            >
              <Shield
                size={20}
                color="#6b7280"
              />

              <View className="flex-1">
                <Text className="font-medium text-gray-900 dark:text-gray-100">
                  Moderators
                </Text>

                <Text className="text-xs text-gray-500">
                  {community.moderators?.length || 0} community
                  moderator
                  {(community.moderators?.length || 0) !==
                  1
                    ? "s"
                    : ""}
                </Text>
              </View>

              <View
                className={
                  showModerators
                    ? "rotate-90"
                    : ""
                }
              >
                <ChevronRight
                  size={19}
                  color="#6b7280"
                />
              </View>
            </Pressable>

            {showModerators && (
              <View className="border-t border-gray-100 dark:border-gray-800">
                {!community.moderators?.length ? (
                  <View className="px-5 py-6">
                    <Text className="text-center text-sm text-gray-500">
                      No moderators found.
                    </Text>
                  </View>
                ) : (
                  community.moderators.map(
                    (moderator) => {
                      const moderatorAvatarUri = normalizeImageUri(
                        moderator?.avatar
                      );

                    return (
                      <Pressable
                        key={moderator.id}
                        onPress={() =>
                          openProfile(
                            moderator.username
                          )
                        }
                        className="w-full flex-row items-center gap-3 px-5 py-3"
                      >
                        <View className="h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-full bg-gray-300 dark:bg-gray-700">
                          {moderatorAvatarUri ? (
                            <Image
                              source={{ uri: moderatorAvatarUri }}
                              resizeMode="cover"
                              className="h-full w-full"
                            />
                          ) : (
                            <Text className="font-medium text-gray-900 dark:text-gray-100">
                              {moderator.username
                                ?.charAt(0)
                                ?.toUpperCase()}
                            </Text>
                          )}
                        </View>

                        <View className="min-w-0 flex-1">
                          <Text
                            numberOfLines={1}
                            className="font-medium text-gray-900 dark:text-gray-100"
                          >
                            @{moderator.username}
                          </Text>

                          <Text className="text-xs text-gray-500">
                            Moderator
                          </Text>
                        </View>
                      </Pressable>
                    );
                  })
                )}
              </View>
            )}
          </View>

          {/* =========================
              ACTIONS
          ========================= */}

          <View className="mt-2 bg-white dark:bg-gray-900">
            {/* MUTE
            {!isOwner && (
              <Pressable
                onPress={handleMute}
                className="w-full flex-row items-center gap-3 px-5 py-4"
              >
                {isMuted ? (
                  <Bell
                    size={20}
                    color="#6b7280"
                  />
                ) : (
                  <BellOff
                    size={20}
                    color="#6b7280"
                  />
                )}

                <Text className="text-gray-900 dark:text-gray-100">
                  {isMuted
                    ? "Unmute notifications"
                    : "Mute notifications"}
                </Text>
              </Pressable>
            )}
            */}

            {/* MANAGE */}

            {canManage && (
              <Pressable
                onPress={() =>
                  push(
                    `/main/community/${communityId}/settings`
                  )
                }
                className="w-full flex-row items-center gap-3 px-5 py-4"
              >
                <Shield
                  size={20}
                  color="#6b7280"
                />

                <Text className="flex-1 text-gray-900 dark:text-gray-100">
                  Manage Community
                </Text>

                <ChevronRight
                  size={19}
                  color="#6b7280"
                />
              </Pressable>
            )}

            {/* LEAVE */}

            {!isOwner && (
              <Pressable
                onPress={handleLeave}
                className="w-full flex-row items-center gap-3 px-5 py-4"
              >
                <LogOut
                  size={20}
                  color="#dc2626"
                />

                <Text className="text-red-600">
                  Leave Community
                </Text>
              </Pressable>
            )}
          </View>
        </View>
      </ScrollView>
    </View>
  );
}