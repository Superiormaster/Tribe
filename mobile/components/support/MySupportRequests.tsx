import React, {
  useEffect,
  useState,
} from "react";
import {
  Alert,
  Pressable,
  Text,
  View,
} from "react-native";
import {
  Trash2,
} from "lucide-react-native";

import { apiRequest } from "@/utils/api";
import Skeleton from "@/components/Skeleton";
import { timeAgo } from "@/utils/timeAgo";

type SupportRequest = {
  id: number;
  subject: string;
  status: string;
  category: string;
  message: string;
  created_at: string;
};

export default function MySupportRequests() {
  const [loading, setLoading] =
    useState(true);

  const [requests, setRequests] =
    useState<SupportRequest[]>([]);

  useEffect(() => {
    load();
  }, []);

  async function load() {
    try {
      const data = await apiRequest(
        "api/feedback/support/my/"
      );

      setRequests(
        Array.isArray(data) ? data : []
      );
    } catch (error) {
      console.error(
        "Failed to load support requests:",
        error
      );
    } finally {
      setLoading(false);
    }
  }

  function deleteRequest(id: number) {
    Alert.alert(
      "Delete support request?",
      "This support request will be permanently deleted.",
      [
        {
          text: "Cancel",
          style: "cancel",
        },
        {
          text: "Delete",
          style: "destructive",
          onPress: () =>
            performDeleteRequest(id),
        },
      ]
    );
  }

  async function performDeleteRequest(
    id: number
  ) {
    try {
      await apiRequest(
        `api/feedback/support/${id}/delete/`,
        {
          method: "DELETE",
        }
      );

      setRequests((prev) =>
        prev.filter(
          (item) => item.id !== id
        )
      );
    } catch (error) {
      console.error(
        "Failed to delete support request:",
        error
      );

      Alert.alert(
        "Unable to delete",
        "The support request could not be deleted. Please try again."
      );
    }
  }

  if (loading) {
    return <Skeleton />;
  }

  return (
    <View className="gap-3 mt-5">
      <Text className="
        text-lg
        font-semibold
        text-gray-900
        dark:text-white
      ">
        My Requests
      </Text>

      {requests.length === 0 && (
        <View className="
          rounded-xl
          border
          border-gray-200
          dark:border-gray-700
          p-5
          items-center
        ">
          <Text className="
            text-gray-500
            dark:text-gray-400
            text-center
          ">
            No support requests yet.
          </Text>
        </View>
      )}

      {requests.map((item) => {
        const canDelete = [
          "resolved",
          "rejected",
          "closed",
        ].includes(item.status);

        return (
          <View
            key={item.id}
            className="
              rounded-xl
              border
              border-gray-200
              dark:border-gray-700
              p-4
              gap-2
            "
          >
            {/* Header */}
            <View className="
              flex-row
              items-start
              justify-between
              gap-3
            ">
              <Text className="
                flex-1
                font-semibold
                text-gray-900
                dark:text-white
              ">
                {item.subject}
              </Text>

              <StatusBadge
                status={item.status}
              />
            </View>

            {/* Category */}
            <Text className="
              text-sm
              text-gray-500
              dark:text-gray-400
            ">
              {item.category}
            </Text>

            {/* Message */}
            <Text className="
              text-gray-700
              dark:text-gray-300
              text-sm
              leading-5
            ">
              {item.message}
            </Text>

            {/* Date */}
            <Text className="
              text-xs
              text-gray-500
              dark:text-gray-400
            ">
              {timeAgo(item.created_at)}
            </Text>

            {/* Delete */}
            {canDelete && (
              <View className="
                flex-row
                justify-end
                mt-1
              ">
                <Pressable
                  onPress={() =>
                    deleteRequest(item.id)
                  }
                  className="
                    flex-row
                    items-center
                    gap-1
                    px-2
                    py-1
                  "
                  android_ripple={{
                    color:
                      "rgba(239, 68, 68, 0.1)",
                  }}
                >
                  <Trash2
                    size={16}
                    color="#ef4444"
                  />

                  <Text className="
                    text-sm
                    text-red-500
                  ">
                    Delete
                  </Text>
                </Pressable>
              </View>
            )}
          </View>
        );
      })}
    </View>
  );
}

function StatusBadge({
  status,
}: {
  status: string;
}) {
  const normalized =
    status?.toLowerCase();

  let className =
    "bg-blue-600";

  if (normalized === "resolved") {
    className = "bg-green-600";
  } else if (
    normalized === "pending"
  ) {
    className = "bg-yellow-500";
  } else if (
    normalized === "rejected"
  ) {
    className = "bg-red-600";
  }

  return (
    <View
      className={`
        ${className}
        rounded-full
        px-2
        py-1
      `}
    >
      <Text className="
        text-white
        text-xs
        font-medium
      ">
        {status}
      </Text>
    </View>
  );
}