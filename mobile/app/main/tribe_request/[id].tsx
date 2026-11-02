import { useEffect, useState } from "react";
import {
  ScrollView,
  Text,
  View,
} from "react-native";
import { useLocalSearchParams } from "expo-router";

import { apiRequest } from "@/utils/api";
import Skeleton from "@/components/Skeleton";

type TribeRequest = {
  id: number;
  name: string;
  description: string;
  request_reason: string;

  status: "pending" | "approved" | "rejected";

  rejection_reason: string;

  reviewed_at: string | null;

  reviewed_by: {
    id: number;
    username: string;
  } | null;

  created_at: string;
};

export default function TribeRequestDetailsPage() {
  const params =
    useLocalSearchParams<{
      id?: string | string[];
    }>();

  const requestId = Array.isArray(params.id)
    ? params.id[0]
    : params.id;

  const [request, setRequest] =
    useState<TribeRequest | null>(null);

  const [loading, setLoading] =
    useState(true);

  const [error, setError] =
    useState("");

  useEffect(() => {
    if (!requestId) {
      setError(
        "Unable to load this tribe request."
      );
      setLoading(false);
      return;
    }

    fetchRequest();
  }, [requestId]);

  const fetchRequest = async () => {
    if (!requestId) return;

    try {
      setLoading(true);
      setError("");

      const data = await apiRequest(
        `api/tribe-requests/${requestId}/`
      );

      setRequest(data);
    } catch (err) {
      console.error(err);

      setError(
        "Unable to load this tribe request."
      );
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <View className="flex-1 bg-white px-4 pt-8 dark:bg-gray-950">
        <Skeleton />
        <Skeleton />
        <Skeleton />
      </View>
    );
  }

  if (error || !request) {
    return (
      <View className="flex-1 items-center justify-center bg-white px-6 dark:bg-gray-950">
        <Text className="text-center text-red-500">
          {error || "Request not found."}
        </Text>
      </View>
    );
  }

  const statusContainerClass =
    request.status === "approved"
      ? "bg-green-100 dark:bg-green-950"
      : request.status === "rejected"
      ? "bg-red-100 dark:bg-red-950"
      : "bg-yellow-100 dark:bg-yellow-950";

  const statusTextClass =
    request.status === "approved"
      ? "text-green-700 dark:text-green-300"
      : request.status === "rejected"
      ? "text-red-700 dark:text-red-300"
      : "text-yellow-700 dark:text-yellow-300";

  return (
    <View className="flex-1 bg-white dark:bg-gray-950">
      <ScrollView
        className="flex-1"
        contentContainerStyle={{
          paddingHorizontal: 16,
          paddingTop: 64,
          paddingBottom: 40,
        }}
        showsVerticalScrollIndicator={false}
      >
        <View className="w-full max-w-3xl self-center">
          <View className="rounded-3xl bg-white p-6 shadow-sm dark:bg-gray-800">
            <Text className="text-3xl font-bold text-gray-700 dark:text-gray-200">
              Tribe Request
            </Text>

            <Text className="mt-2 text-gray-500">
              Review of your tribe request.
            </Text>

            <View className="mt-8">
              {/* TRIBE NAME */}

              <View className="mb-6">
                <Text className="mb-2 font-semibold text-gray-700 dark:text-gray-200">
                  Tribe Name
                </Text>

                <View className="rounded-xl border border-gray-200 p-4 dark:border-gray-700">
                  <Text className="text-gray-700 dark:text-gray-200">
                    {request.name}
                  </Text>
                </View>
              </View>

              {/* DESCRIPTION */}

              <View className="mb-6">
                <Text className="mb-2 font-semibold text-gray-700 dark:text-gray-200">
                  Description
                </Text>

                <View className="rounded-xl border border-gray-200 p-4 dark:border-gray-700">
                  <Text className="text-gray-700 dark:text-gray-200">
                    {request.description}
                  </Text>
                </View>
              </View>

              {/* REQUEST REASON */}

              <View className="mb-6">
                <Text className="mb-2 font-semibold text-gray-700 dark:text-gray-200">
                  Why you requested this tribe
                </Text>

                <View className="rounded-xl border border-gray-200 p-4 dark:border-gray-700">
                  <Text className="text-gray-700 dark:text-gray-200">
                    {request.request_reason}
                  </Text>
                </View>
              </View>

              {/* STATUS */}

              <View className="mb-6">
                <Text className="mb-2 font-semibold text-gray-700 dark:text-gray-200">
                  Status
                </Text>

                <View
                  className={`self-start rounded-full px-4 py-2 ${statusContainerClass}`}
                >
                  <Text
                    className={`text-sm font-semibold ${statusTextClass}`}
                  >
                    {request.status.toUpperCase()}
                  </Text>
                </View>
              </View>

              {/* REVIEWED BY */}

              {request.reviewed_by && (
                <View className="mb-6">
                  <Text className="mb-2 font-semibold text-gray-700 dark:text-gray-200">
                    Reviewed By
                  </Text>

                  <View className="rounded-xl border border-gray-200 p-4 dark:border-gray-700">
                    <Text className="text-gray-700 dark:text-gray-200">
                      @{request.reviewed_by.username}
                    </Text>
                  </View>
                </View>
              )}

              {/* REVIEWED ON */}

              {request.reviewed_at && (
                <View className="mb-6">
                  <Text className="mb-2 font-semibold text-gray-700 dark:text-gray-200">
                    Reviewed On
                  </Text>

                  <View className="rounded-xl border border-gray-200 p-4 dark:border-gray-700">
                    <Text className="text-gray-700 dark:text-gray-200">
                      {new Date(
                        request.reviewed_at
                      ).toLocaleString()}
                    </Text>
                  </View>
                </View>
              )}

              {/* APPROVED */}

              {request.status === "approved" && (
                <View className="rounded-2xl border border-green-300 bg-green-100 p-5 dark:border-green-700 dark:bg-green-950">
                  <Text className="font-bold text-green-700 dark:text-green-300">
                    🎉 Congratulations!
                  </Text>

                  <Text className="mt-2 text-green-700 dark:text-green-300">
                    Your tribe request has been
                    approved by the Tribe
                    administration team.
                  </Text>
                </View>
              )}

              {/* REJECTED */}

              {request.status === "rejected" && (
                <View className="rounded-2xl border border-red-300 bg-red-100 p-5 dark:border-red-700 dark:bg-red-950">
                  <Text className="font-bold text-red-700 dark:text-red-300">
                    Request Rejected
                  </Text>

                  <Text className="mt-3 text-sm font-semibold text-red-700 dark:text-red-300">
                    Reason for rejection
                  </Text>

                  <Text className="mt-2 text-red-700 dark:text-red-300">
                    {request.rejection_reason}
                  </Text>
                </View>
              )}

              {/* PENDING */}

              {request.status === "pending" && (
                <View className="rounded-2xl border border-yellow-300 bg-yellow-100 p-5 dark:border-yellow-700 dark:bg-yellow-950">
                  <Text className="font-bold text-yellow-700 dark:text-yellow-300">
                    Awaiting Review
                  </Text>

                  <Text className="mt-2 text-yellow-700 dark:text-yellow-300">
                    Your request is currently
                    being reviewed by the Tribe
                    administration team.
                  </Text>
                </View>
              )}
            </View>
          </View>
        </View>
      </ScrollView>
    </View>
  );
}