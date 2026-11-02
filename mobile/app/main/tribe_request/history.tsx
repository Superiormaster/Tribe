import { useEffect, useState } from "react";
import {
  Alert,
  ActivityIndicator,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
} from "react-native";

import {
  Search,
  MoreVertical,
  Trash2,
} from "lucide-react-native";

import { apiRequest } from "@/utils/api";
import AppLink from "@/components/AppLink";

type TribeRequest = {
  id: number;
  name: string;
  status: "pending" | "approved" | "rejected";
  created_at: string;
};

export default function TribeRequestHistoryPage() {
  const [requests, setRequests] =
    useState<TribeRequest[]>([]);

  const [next, setNext] =
    useState<string | null>(null);

  const [loading, setLoading] =
    useState(true);

  const [search, setSearch] =
    useState("");

  const [status, setStatus] =
    useState("all");

  const [menu, setMenu] =
    useState<number | null>(null);

  useEffect(() => {
    loadRequests();
  }, [search, status]);

  const loadRequests = async (
    url?: string
  ) => {
    try {
      setLoading(true);

      const endpoint =
        url ??
        `api/tribe-requests/?search=${encodeURIComponent(
          search
        )}&status=${status}`;

      const data =
        await apiRequest(endpoint);

      if (url) {
        setRequests((prev) => [
          ...prev,
          ...data.results,
        ]);
      } else {
        setRequests(data.results);
      }

      setNext(data.next);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const deleteRequest = async (
    id: number
  ) => {
    Alert.alert(
      "Delete request",
      "Delete this request?",
      [
        {
          text: "Cancel",
          style: "cancel",
        },
        {
          text: "Delete",
          style: "destructive",
          onPress: async () => {
            try {
              await apiRequest(
                `api/tribe-requests/${id}/delete/`,
                {
                  method: "DELETE",
                }
              );

              setRequests((prev) =>
                prev.filter(
                  (r) => r.id !== id
                )
              );

              setMenu(null);
            } catch (err) {
              console.error(err);

              Alert.alert(
                "Error",
                "Unable to delete this request."
              );
            }
          },
        },
      ]
    );
  };

  const getStatusColor = (
    requestStatus: TribeRequest["status"]
  ) => {
    if (requestStatus === "approved") {
      return "text-green-600";
    }

    if (requestStatus === "rejected") {
      return "text-red-600";
    }

    return "text-yellow-600";
  };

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
          {/* HEADER */}

          <Text className="text-3xl font-bold text-gray-700 dark:text-gray-200">
            My Tribe Requests
          </Text>

          <Text className="mt-2 text-gray-500">
            Track all tribe requests you've
            submitted.
          </Text>

          {/* SEARCH + STATUS */}

          <View className="mt-6">
            <View className="flex-row gap-3">
              <View className="relative flex-1">
                <Search
                  size={18}
                  color="#9ca3af"
                  style={{
                    position: "absolute",
                    left: 12,
                    top: 14,
                    zIndex: 1,
                  }}
                />

                <TextInput
                  value={search}
                  onChangeText={setSearch}
                  placeholder="Search tribe..."
                  placeholderTextColor="#9ca3af"
                  className="w-full rounded-xl border border-gray-300 bg-transparent py-3 pl-10 pr-4 text-gray-700 dark:border-gray-700 dark:text-gray-200"
                />
              </View>

              <StatusSelector
                value={status}
                onChange={setStatus}
              />
            </View>
          </View>

          {/* REQUESTS */}

          <View className="mt-8">
            {!loading &&
              requests.length === 0 && (
                <View className="items-center py-12">
                  <Text className="text-gray-500">
                    No tribe requests found.
                  </Text>
                </View>
              )}

            {requests.map((request) => (
              <View
                key={request.id}
                className="relative mb-3 flex-row items-center rounded-2xl border border-gray-200 bg-white p-4 dark:border-gray-700 dark:bg-gray-800"
              >
                <AppLink
                  href={`/main/tribe_request/${request.id}`}
                  className="flex-1"
                >
                  <Text className="font-semibold text-gray-700 dark:text-gray-200">
                    {request.name}
                  </Text>

                  <Text
                    className={`mt-2 text-sm font-medium ${getStatusColor(
                      request.status
                    )}`}
                  >
                    {request.status.toUpperCase()}
                  </Text>
                </AppLink>

                {/* MENU */}

                <View className="relative">
                  <Pressable
                    onPress={() =>
                      setMenu(
                        menu === request.id
                          ? null
                          : request.id
                      )
                    }
                    className="rounded-full p-2 active:bg-gray-100 dark:active:bg-gray-700"
                  >
                    <MoreVertical
                      size={20}
                      color="#6b7280"
                    />
                  </Pressable>

                  {menu === request.id && (
                    <View className="absolute right-0 top-10 z-50 w-40 overflow-hidden rounded-xl border border-gray-200 bg-white shadow-lg dark:border-gray-700 dark:bg-zinc-900">
                      <Pressable
                        onPress={() =>
                          deleteRequest(
                            request.id
                          )
                        }
                        className="flex-row items-center px-4 py-3 active:bg-red-50 dark:active:bg-red-950"
                      >
                        <Trash2
                          size={16}
                          color="#dc2626"
                        />

                        <Text className="ml-2 text-red-600">
                          Delete
                        </Text>
                      </Pressable>
                    </View>
                  )}
                </View>
              </View>
            ))}
          </View>

          {/* LOADING */}

          {loading && (
            <View className="items-center py-6">
              <ActivityIndicator
                size="small"
                color="#4f46e5"
              />
            </View>
          )}

          {/* LOAD MORE */}

          {!loading && next && (
            <Pressable
              onPress={() =>
                loadRequests(next)
              }
              className="mt-3 items-center rounded-xl bg-indigo-600 py-3 active:opacity-80"
            >
              <Text className="font-semibold text-white">
                Load More
              </Text>
            </Pressable>
          )}
        </View>
      </ScrollView>
    </View>
  );
}

function StatusSelector({
  value,
  onChange,
}: {
  value: string;
  onChange: (value: string) => void;
}) {
  const [open, setOpen] =
    useState(false);

  const options = [
    {
      label: "All",
      value: "all",
    },
    {
      label: "Pending",
      value: "pending",
    },
    {
      label: "Approved",
      value: "approved",
    },
    {
      label: "Rejected",
      value: "rejected",
    },
  ];

  const selected =
    options.find(
      (option) =>
        option.value === value
    ) ?? options[0];

  return (
    <View className="relative">
      <Pressable
        onPress={() =>
          setOpen((prev) => !prev)
        }
        className="min-w-[100px] rounded-xl border border-gray-300 px-4 py-3 dark:border-gray-700"
      >
        <Text className="text-gray-700 dark:text-gray-200">
          {selected.label}
        </Text>
      </Pressable>

      {open && (
        <View className="absolute right-0 top-12 z-50 w-32 overflow-hidden rounded-xl border border-gray-200 bg-white shadow-lg dark:border-gray-700 dark:bg-zinc-900">
          {options.map((option) => (
            <Pressable
              key={option.value}
              onPress={() => {
                onChange(option.value);
                setOpen(false);
              }}
              className="px-4 py-3 active:bg-gray-100 dark:active:bg-gray-800"
            >
              <Text
                className={
                  option.value === value
                    ? "font-semibold text-indigo-600"
                    : "text-gray-700 dark:text-gray-200"
                }
              >
                {option.label}
              </Text>
            </Pressable>
          ))}
        </View>
      )}
    </View>
  );
}