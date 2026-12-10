import {
  useEffect,
  useState,
  useContext,
} from "react";

import {
  ActivityIndicator,
  Image,
  Pressable,
  ScrollView,
  Text,
  View,
} from "react-native";

import {
  Bell,
  Ban,
  Unlock,
  Heart,
  MessageCircle,
  Reply,
  Star,
  CheckCircle,
  XCircle,
  ShieldCheck,
  Bookmark,
  Share2,
  Repeat2,
  UserPlus,
  UserCheck,
  Users,
  Check,
} from "lucide-react-native";

import { apiRequest } from "@/utils/api";

import {
  getNotificationPageOpened,
  setNotificationPageOpened,
} from "@/lib/notificationdb";

import { NotificationContext } from "@/components/NotificationContext";

import { useNavigation } from "@/utils/useNavigation";

export default function NotificationsPage() {
  const { push } = useNavigation();

  const {
    count,
    setCount,
    refreshNotificationCount,
  } = useContext(NotificationContext);

  const [notifications, setNotifications] =
    useState<any[]>([]);

  const [page, setPage] =
    useState(1);

  const [hasNext, setHasNext] =
    useState(true);

  const [loading, setLoading] =
    useState(false);

  const [markingAll, setMarkingAll] =
    useState(false);

  const [loadingId, setLoadingId] =
    useState<number | null>(null);

  const notificationIcons = {
    like: Heart,
    comment_like: Heart,
    comment: MessageCircle,
    reply: Reply,
    star: Star,
    bookmark: Bookmark,
    share: Share2,
    repost: Repeat2,

    connection_request: UserPlus,
    connection_accept: UserCheck,

    invite: UserPlus,
    invite_accept: UserCheck,

    join_request: Users,
    join_approved: CheckCircle,
    join_rejected: XCircle,

    community_ban: Ban,
    community_unban: Unlock,

    moderator_added: ShieldCheck,
    admin_added: ShieldCheck,
  };

  const notificationIconColors = {
    like: "#ef4444",
    comment_like: "#ef4444",
    comment: "#3b82f6",
    reply: "#3b82f6",
    star: "#eab308",
    bookmark: "#f59e0b",
    share: "#22c55e",
    repost: "#a855f7",

    connection_request: "#3b82f6",
    connection_accept: "#22c55e",

    invite: "#3b82f6",
    invite_accept: "#22c55e",

    join_request: "#3b82f6",
    join_approved: "#22c55e",
    join_rejected: "#ef4444",

    community_ban: "#ef4444",
    community_unban: "#22c55e",

    moderator_added: "#6366f1",
    admin_added: "#6366f1",

    unknown: "#6b7280",
  };

  const loadNotifications = async (
    pageNumber: number,
    append = false,
  ) => {
    setLoading(true);

    try {
      const data = await apiRequest(
        `api/notifications/?page=${pageNumber}`,
      );

      const results =
        data.results ?? [];
      console.log("notification", results)

      setNotifications((prev) =>
        append
          ? [...prev, ...results]
          : results,
      );

      setHasNext(
        Boolean(data.has_next),
      );

      setPage(pageNumber + 1);
    } catch (error) {
      console.error(
        "[Notifications] Failed to load notifications:",
        error,
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    let cancelled = false;

    const initialize = async () => {
      try {
        setLoading(true);

        const data = await apiRequest(
          "api/notifications/?page=1",
        );

        if (cancelled) return;

        const results =
          data.results ?? [];

        setNotifications(results);

        setHasNext(
          Boolean(data.has_next),
        );

        setPage(2);

        const opened =
          await getNotificationPageOpened();

        if (cancelled) return;

        if (opened) {
          // SECOND VISIT
          await apiRequest(
            "api/notifications/read-all/",
            {
              method: "POST",
            },
          );

          if (cancelled) return;

          setNotifications((prev) =>
            prev.map((n) => ({
              ...n,
              read: true,
            })),
          );

          setCount(0);

          await setNotificationPageOpened(
            false,
          );
        } else {
          // FIRST VISIT
          await setNotificationPageOpened(
            true,
          );
        }
      } catch (error) {
        console.error(
          "[Notifications] Initialization failed:",
          error,
        );
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    };

    initialize();

    return () => {
      cancelled = true;
    };
  }, [setCount]);

  const markAllAsRead = async () => {
    if (markingAll) return;

    setMarkingAll(true);

    try {
      await apiRequest(
        "api/notifications/read-all/",
        {
          method: "POST",
        },
      );

      setNotifications((prev) =>
        prev.map((notification) => ({
          ...notification,
          read: true,
        })),
      );

      setCount(0);
    } catch (error) {
      console.error(
        "[Notifications] Failed to mark all as read:",
        error,
      );
    } finally {
      setMarkingAll(false);
    }
  };

  const markAsRead = async (
    notification: any,
  ) => {
    if (notification.read) return;

    setNotifications((prev) =>
      prev.map((n) =>
        n.id === notification.id
          ? {
              ...n,
              read: true,
            }
          : n,
      ),
    );

    setCount((current) =>
      Math.max(current - 1, 0),
    );

    try {
      await apiRequest(
        `api/notifications/${notification.id}/read/`,
        {
          method: "POST",
        },
      );
    } catch (error) {
      console.error(
        "[Notifications] Failed to mark notification as read:",
        error,
      );

      setNotifications((prev) =>
        prev.map((n) =>
          n.id === notification.id
            ? {
                ...n,
                read: false,
              }
            : n,
        ),
      );

      setCount(
        (current) => current + 1,
      );
    }
  };

  const openNotification = async (
    notification: any,
  ) => {
    if (loadingId === notification.id) {
      return;
    }

    setLoadingId(notification.id);

    await markAsRead(notification);

    try {
      if (
        notification.type === "invite" &&
        notification.community
      ) {
        push(
          `/main/community/${notification.community}/invitation`,
        );

        return;
      }

      if (notification.post) {
        if (
          notification.post_content_type ===
          "short_video"
        ) {
          push(
            `/main/reels/${notification.post}`,
          );
        } else {
          push(
            `/main/home/${notification.post}`,
          );
        }

        return;
      }

      if (notification.community) {
        push(
          `/main/community/${notification.community}`,
        );

        return;
      }

      const actor =
        notification.actors?.[0];

      if (actor?.username) {
        push(
          `/main/profile/${actor.username}`,
        );
      }
    } finally {
      setLoadingId(null);
    }
  };

  return (
    <View className="flex-1 bg-gray-50 dark:bg-gray-900">
      <ScrollView
        className="flex-1"
        contentContainerStyle={{
          paddingHorizontal: 16,
          paddingTop: 60,
          paddingBottom: 40,
        }}
        showsVerticalScrollIndicator={false}
      >
        <View className="w-full max-w-2xl self-center">
          {/* HEADER */}

          <View className="mb-6 flex-row items-center justify-between">
            <View className="relative flex-row items-center gap-2">
              <Bell
                size={25}
                color="#4b5563"
              />

              <Text className="text-2xl font-bold text-gray-700 dark:text-gray-200">
                Notifications
              </Text>

              {count > 0 && (
                <View className="absolute -right-5 -top-2 min-w-[18px] items-center rounded-full bg-red-500 px-1">
                  <Text className="text-[10px] font-semibold text-white">
                    {count}
                  </Text>
                </View>
              )}
            </View>

            {notifications.some(
              (notification) =>
                !notification.read,
            ) && (
              <Pressable
                onPress={markAllAsRead}
                disabled={markingAll}
                className="h-9 w-10 items-center justify-center rounded-lg bg-indigo-600 active:bg-indigo-700 disabled:opacity-50"
              >
                {markingAll ? (
                  <ActivityIndicator
                    size="small"
                    color="#ffffff"
                  />
                ) : (
                  <Check
                    size={16}
                    color="#ffffff"
                  />
                )}
              </Pressable>
            )}
          </View>

          {/* NOTIFICATIONS */}

          {notifications.length === 0 &&
          !loading ? (
            <View className="items-center py-16">
              <Bell
                size={40}
                color="#9ca3af"
              />

              <Text className="mt-3 text-gray-500 dark:text-gray-400">
                No notifications yet.
              </Text>
            </View>
          ) : (
            <View className="gap-2">
              {notifications.map((n) => {
                const actors =
                  n.actors || [];

                const mainActor =
                  actors[0];

                const Icon =
                  notificationIcons[
                    n.type as keyof typeof notificationIcons
                  ] ?? Bell;

                const iconColor =
                  notificationIconColors[
                    n.type as keyof typeof notificationIconColors
                  ] ??
                  notificationIconColors.unknown;

                const isLoading =
                  loadingId === n.id;

                return (
                  <Pressable
                    key={n.id}
                    onPress={() =>
                      openNotification(
                        n,
                      )
                    }
                    disabled={isLoading}
                    className={`mb-0 flex-row items-center gap-3 rounded-xl px-2 py-4 active:opacity-90 ${
                      !n.read
                        ? "bg-indigo-300 dark:bg-indigo-600"
                        : "bg-white dark:bg-gray-900"
                    }`}
                  >
                    {/* AVATAR */}

                    <View className="relative shrink-0">
                      {mainActor?.avatar ? (
                        <Image
                          source={{
                            uri: mainActor.avatar,
                          }}
                          className="h-10 w-10 rounded-full"
                          resizeMode="cover"
                          accessibilityLabel={
                            mainActor.username ||
                            "User"
                          }
                        />
                      ) : (
                        <View className="h-10 w-10 items-center justify-center rounded-full bg-gray-400">
                          <Text className="text-xs font-semibold text-white">
                            {mainActor?.username
                              ?.slice(
                                0,
                                2,
                              )
                              .toUpperCase() ||
                              "??"}
                          </Text>
                        </View>
                      )}

                      {/* NOTIFICATION TYPE */}

                      <View
                        className={`absolute -bottom-1 -right-1 h-6 w-6 items-center justify-center rounded-full border-2 ${
                          !n.read
                            ? "border-indigo-500 bg-indigo-500"
                            : "border-white bg-white dark:border-gray-900 dark:bg-gray-900"
                        }`}
                      >
                        <Icon
                          size={14}
                          strokeWidth={
                            2.5
                          }
                          color={
                            iconColor
                          }
                        />
                      </View>
                    </View>

                    {/* CONTENT */}

                    <View className="min-w-0 flex-1">
                      <Text
                        className={`text-sm ${
                          !n.read
                            ? "font-semibold text-gray-800 dark:text-white"
                            : "text-gray-700 dark:text-gray-200"
                        }`}
                      >
                        {n.message}
                      </Text>

                      <Text
                        className={`mt-1 text-xs ${
                          !n.read
                            ? "text-gray-600 dark:text-white/70"
                            : "text-gray-400"
                        }`}
                      >
                        {new Date(
                          n.created_at,
                        ).toLocaleString()}
                      </Text>
                    </View>

                    {/* LOADING INDICATOR */}

                    {isLoading && (
                      <ActivityIndicator
                        size="small"
                        color="#6366f1"
                      />
                    )}
                  </Pressable>
                );
              })}
            </View>
          )}

          {/* LOAD MORE */}

          {hasNext && (
            <Pressable
              onPress={() =>
                loadNotifications(
                  page,
                  true,
                )
              }
              disabled={loading}
              className="mt-4 w-full items-center justify-center rounded-lg bg-indigo-600 py-2 active:bg-indigo-700 disabled:opacity-50"
            >
              {loading ? (
                <View className="flex-row items-center gap-2">
                  <ActivityIndicator
                    size="small"
                    color="#ffffff"
                  />

                  <Text className="text-white">
                    Loading...
                  </Text>
                </View>
              ) : (
                <Text className="font-medium text-white">
                  Load more
                </Text>
              )}
            </Pressable>
          )}

          {loading &&
            notifications.length ===
              0 && (
              <View className="mt-5 items-center">
                <ActivityIndicator
                  size="small"
                  color="#4f46e5"
                />
              </View>
            )}
        </View>
      </ScrollView>
    </View>
  );
}