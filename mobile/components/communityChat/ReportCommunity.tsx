import React, { useState } from "react";
import {
  Alert,
  Modal,
  Pressable,
  Text,
  TextInput,
  View,
} from "react-native";
import { Picker } from "@react-native-picker/picker";

interface ReportCommunityProps {
  open: boolean;
  communityName?: string;
  onClose: () => void;
  onSubmit: (
    reason: string,
    details: string
  ) => Promise<void> | void;
}

export default function ReportCommunity({
  open,
  communityName,
  onClose,
  onSubmit,
}: ReportCommunityProps) {
  const [reason, setReason] = useState("");
  const [details, setDetails] = useState("");
  const [loading, setLoading] = useState(false);

  if (!open) return null;

  const submit = async () => {
    if (!reason) {
      Alert.alert("Report Community", "Please select a reason");
      return;
    }

    try {
      setLoading(true);

      await onSubmit(reason, details);

      setReason("");
      setDetails("");

      onClose();
    } finally {
      setLoading(false);
    }
  };

  return (
    <Modal
      visible={open}
      transparent
      animationType="fade"
      onRequestClose={loading ? undefined : onClose}
    >
      <View className="flex-1 items-center justify-center bg-black/50 px-5">
        <View className="w-full max-w-md rounded-xl bg-gray-200 p-5 dark:bg-gray-900">
          {/* Title */}
          <Text className="mb-2 text-lg font-bold text-gray-800 dark:text-gray-100">
            Report Community
          </Text>

          {/* Description */}
          <Text className="mb-4 text-sm text-gray-600 dark:text-gray-400">
            Report{" "}
            <Text className="font-semibold text-gray-800 dark:text-gray-200">
              {communityName || "this community"}
            </Text>{" "}
            to Tribe for review.
          </Text>

          {/* Reason */}
          <View className="mb-3 overflow-hidden rounded-md border border-gray-300 bg-gray-100 dark:border-gray-700 dark:bg-gray-800">
            <Picker
              selectedValue={reason}
              onValueChange={(value) => setReason(value)}
              enabled={!loading}
              style={{
                color: "#374151",
              }}
              dropdownIconColor="#6b7280"
            >
              <Picker.Item
                label="Select reason"
                value=""
              />
              <Picker.Item
                label="Spam"
                value="spam"
              />
              <Picker.Item
                label="Harassment"
                value="harassment"
              />
              <Picker.Item
                label="Hate Speech"
                value="hate_speech"
              />
              <Picker.Item
                label="Violence"
                value="violence"
              />
              <Picker.Item
                label="Nudity"
                value="nudity"
              />
              <Picker.Item
                label="Misinformation"
                value="misinformation"
              />
              <Picker.Item
                label="Copyright"
                value="copyright"
              />
              <Picker.Item
                label="Illegal Content"
                value="illegal_content"
              />
              <Picker.Item
                label="Other"
                value="other"
              />
            </Picker>
          </View>

          {/* Details */}
          <TextInput
            value={details}
            onChangeText={setDetails}
            editable={!loading}
            placeholder="Additional details (optional)"
            placeholderTextColor="#9ca3af"
            multiline
            numberOfLines={4}
            textAlignVertical="top"
            className="min-h-[100px] w-full rounded-md border border-gray-300 bg-gray-100 p-3 text-gray-800 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-100"
          />

          {/* Notice */}
          <Text className="mt-2 text-xs text-gray-500 dark:text-gray-400">
            Reports are reviewed by Tribe. Community owners do not
            receive control over platform reports.
          </Text>

          {/* Actions */}
          <View className="mt-4 flex-row justify-end gap-3">
            <Pressable
              onPress={onClose}
              disabled={loading}
              className={`rounded-md bg-gray-300 px-4 py-2 dark:bg-gray-700 ${
                loading ? "opacity-50" : ""
              }`}
            >
              <Text className="text-gray-700 dark:text-gray-100">
                Cancel
              </Text>
            </Pressable>

            <Pressable
              onPress={submit}
              disabled={loading}
              className={`rounded-md bg-red-600 px-4 py-2 ${
                loading ? "opacity-50" : ""
              }`}
            >
              <Text className="font-medium text-white">
                {loading
                  ? "Submitting..."
                  : "Submit Report"}
              </Text>
            </Pressable>
          </View>
        </View>
      </View>
    </Modal>
  );
}