import {
  useEffect,
  useState,
} from "react";

import {
  ActivityIndicator,
  Image,
  Pressable,
  ScrollView,
  Text,
  View,
} from "react-native";

import { useLocalSearchParams } from "expo-router";

import AppLink from "@/components/AppLink";

import { apiRequest } from "@/utils/api";

import Skeleton from "@/components/Skeleton";

export default function JoinRequestsPage() {
  const params =
    useLocalSearchParams<{
      id?: string | string[];
    }>();

  const id = Array.isArray(params.id)
    ? params.id[0]
    : params.id;

  const [requests, setRequests] =
    useState<any[]>([]);

  const [loading, setLoading] =
    useState(true);

  const [nextUrl, setNextUrl] =
    useState<string | null>(null);

  const [actionLoading, setActionLoading] =
    useState<number | null>(null);

  // =========================
  // INITIAL LOAD
  // =========================

  useEffect(() => {
    if (!id) return;

    fetchRequests();
  }, [id]);

  // =========================
  // FETCH REQUESTS
  // =========================

  const fetchRequests = async (
    url?: string
  ) => {
    if (!id && !url) return;

    try {
      const data = await apiRequest(
        url ||
          `api/communities/${id}/join_requests/`
      );

      if (url) {
        setRequests((prev) => [
          ...prev,
          ...(data.results || []),
        ]);
      } else {
        setRequests(
          data.results || []
        );
      }

      setNextUrl(
        data.next || null
      );
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  // =========================
  // APPROVE
  // =========================

  const handleApprove = async (
    requestId: number
  ) => {
    if (!id || actionLoading) return;

    try {
      setActionLoading(requestId);

      await apiRequest(
        `api/communities/${id}/approve_request/`,
        {
          method: "POST",
          data: {
            request_id: requestId,
          },
        }
      );

      setRequests((prev) =>
        prev.filter(
          (request) =>
            request.id !== requestId
        )
      );
    } catch (err) {
      console.error(err);
    } finally {
      setActionLoading(null);
    }
  };

  // =========================
  // REJECT
  // =========================

  const handleReject = async (
    requestId: number
  ) => {
    if (!id || actionLoading) return;

    try {
      setActionLoading(requestId);

      await apiRequest(
        `api/communities/${id}/reject_request/`,
        {
          method: "POST",
          data: {
            request_id: requestId,
          },
        }
      );

      setRequests((prev) =>
        prev.filter(
          (request) =>
            request.id !== requestId
        )
      );
    } catch (err) {
      console.error(err);
    } finally {
      setActionLoading(null);
    }
  };

  // =========================
  // LOADING
  // =========================

  if (loading) {
    return (
      <View className="flex-1 bg-gray-50 dark:bg-gray-950">
        <Skeleton />
      </View>
    );
  }

  return (
    <View className="flex-1 bg-gray-50 dark:bg-gray-950">
      <ScrollView
        className="flex-1"
        contentContainerStyle={{
          paddingHorizontal: 12,
          paddingTop: 20,
          paddingBottom: 40,
        }}
        showsVerticalScrollIndicator={false}
      >
        {/* HEADER */}

        <Text className="mb-4 text-2xl font-bold text-gray-700 dark:text-white">
          Join Requests
        </Text>

        {/* REQUESTS */}

        {requests.map((request) => {
          const isProcessing =
            actionLoading ===
            request.id;

          return (
            <View
              key={request.id}
              className="mb-4 flex-row items-center justify-between rounded-2xl border border-gray-200 bg-white p-4 dark:border-gray-700 dark:bg-gray-900"
            >
              {/* USER */}

              <View className="mr-3 flex-1 flex-row items-center">
                <AppLink
                  href={`/main/profile/${request.user.username}`}
                >
                  {request.user.avatar ? (
                    <Image
                      source={{
                        uri: request
                          .user.avatar,
                      }}
                      className="h-12 w-12 rounded-full"
                      resizeMode="cover"
                    />
                  ) : (
                    <View className="h-12 w-12 rounded-full bg-gray-400" />
                  )}
                </AppLink>

                <View className="ml-3 flex-1">
                  <Text
                    className="font-semibold text-gray-700 dark:text-white"
                    numberOfLines={1}
                    ellipsizeMode="tail"
                  >
                    {
                      request.user
                        .username
                    }
                  </Text>

                  <Text className="mt-1 text-sm text-gray-500 dark:text-gray-400">
                    Requested to join
                  </Text>
                </View>
              </View>

              {/* ACTIONS */}

              <View className="w-[90px]">
                <Pressable
                  disabled={
                    isProcessing
                  }
                  onPress={() =>
                    handleApprove(
                      request.id
                    )
                  }
                  className={[
                    "mb-2 items-center rounded-full bg-green-600 px-2 py-2",
                    isProcessing
                      ? "opacity-50"
                      : "active:opacity-80",
                  ].join(" ")}
                >
                  {isProcessing ? (
                    <ActivityIndicator
                      size="small"
                      color="#ffffff"
                    />
                  ) : (
                    <Text className="text-sm font-medium text-white">
                      Approve
                    </Text>
                  )}
                </Pressable>

                <Pressable
                  disabled={
                    isProcessing
                  }
                  onPress={() =>
                    handleReject(
                      request.id
                    )
                  }
                  className={[
                    "items-center rounded-full bg-red-600 px-2 py-2",
                    isProcessing
                      ? "opacity-50"
                      : "active:opacity-80",
                  ].join(" ")}
                >
                  <Text className="text-sm font-medium text-white">
                    Reject
                  </Text>
                </Pressable>
              </View>
            </View>
          );
        })}

        {/* LOAD MORE */}

        {nextUrl && (
          <Pressable
            disabled={loading}
            onPress={() =>
              fetchRequests(
                nextUrl
              )
            }
            className="mt-2 w-full items-center rounded-xl bg-indigo-600 p-3 active:opacity-80"
          >
            <Text className="font-semibold text-white">
              Load More
            </Text>
          </Pressable>
        )}

        {/* EMPTY */}

        {!requests.length && (
          <View className="items-center py-10">
            <Text className="text-center text-gray-500 dark:text-gray-400">
              No join requests
            </Text>
          </View>
        )}
      </ScrollView>
    </View>
  );
}