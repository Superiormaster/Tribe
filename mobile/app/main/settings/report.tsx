import { useState } from "react";
import {
  Alert,
  Pressable,
  Text,
  TextInput,
  View,
} from "react-native";

import { apiRequest } from "@/utils/api";

import {
  Bug,
  ShieldAlert,
  AlertTriangle,
  MessageSquareWarning,
} from "lucide-react-native";

export default function ReportPage() {
  const [reportType, setReportType] =
    useState("");

  const [message, setMessage] =
    useState("");

  const submitReport = async () => {
    if (!message.trim()) return;

    try {
      await apiRequest(
        "api/feedback/problem-reports/",
        {
          method: "POST",
          data: {
            report_type: reportType,
            message,
          },
        }
      );

      Alert.alert(
        "Success",
        "Report submitted"
      );

      setMessage("");
      setReportType("");
    } catch (err) {
      console.error(err);

      Alert.alert(
        "Error",
        "Failed to submit report"
      );
    }
  };

  const reportOptions = [
    {
      value: "bug",
      label: "Bug Report",
      Icon: Bug,
    },
    {
      value: "abuse",
      label: "Abuse / Harassment",
      Icon: ShieldAlert,
    },
    {
      value: "content",
      label: "Inappropriate Content",
      Icon: AlertTriangle,
    },
    {
      value: "other",
      label: "Other Issue",
      Icon: MessageSquareWarning,
    },
  ];

  return (
    <View className="flex-1 bg-white dark:bg-gray-950">
      <View className="w-full max-w-2xl self-center px-4 pt-20">
        <Text className="text-2xl font-bold text-gray-700 dark:text-gray-400">
          Report a Problem
        </Text>

        <Text className="mb-6 mt-2 text-gray-600 dark:text-gray-500">
          Help us improve Tribe by reporting bugs,
          abuse, or other issues.
        </Text>

        <View>
          {reportOptions.map(
            ({
              value,
              label,
              Icon,
            }) => {
              const selected =
                reportType === value;

              return (
                <Pressable
                  key={value}
                  onPress={() =>
                    setReportType(value)
                  }
                  className={`mb-3 w-full rounded-xl border p-4 active:opacity-80 ${
                    selected
                      ? "border-indigo-600 bg-indigo-50 dark:bg-indigo-950"
                      : "border-gray-300 dark:border-gray-700"
                  }`}
                >
                  <View className="flex-row items-center">
                    <Icon
                      size={22}
                      color={
                        selected
                          ? "#4f46e5"
                          : "#6b7280"
                      }
                    />

                    <Text
                      className={`ml-3 text-base ${
                        selected
                          ? "font-medium text-indigo-700 dark:text-indigo-300"
                          : "text-gray-600 dark:text-gray-300"
                      }`}
                    >
                      {label}
                    </Text>
                  </View>
                </Pressable>
              );
            }
          )}
        </View>

        <TextInput
          value={message}
          onChangeText={setMessage}
          placeholder="Describe the issue..."
          placeholderTextColor="#9ca3af"
          multiline
          textAlignVertical="top"
          className="mt-2 h-40 w-full rounded-xl border border-indigo-600 bg-gray-300 p-4 text-gray-600 dark:bg-gray-900 dark:text-gray-300"
        />

        <Pressable
          onPress={submitReport}
          disabled={!message.trim()}
          className="mt-5 w-full rounded-xl bg-indigo-600 py-3 active:opacity-80 disabled:opacity-50"
        >
          <Text className="text-center font-medium text-white">
            Submit Report
          </Text>
        </Pressable>
      </View>
    </View>
  );
}