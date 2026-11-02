import { useState } from "react";
import {
  Alert,
  Modal,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
} from "react-native";

interface ReelReportModalProps {
  open: boolean;
  onClose: () => void;
  onSubmit: (
    reason: string,
    details: string
  ) => Promise<void> | void;
}

const reasons = [
  { label: "Spam", value: "spam" },
  { label: "Harassment", value: "harassment" },
  { label: "Hate Speech", value: "hate_speech" },
  { label: "Violence", value: "violence" },
  { label: "Nudity", value: "nudity" },
  { label: "Misinformation", value: "misinformation" },
  { label: "Copyright", value: "copyright" },
  { label: "Other", value: "other" },
];

export default function ReelReportModal({
  open,
  onClose,
  onSubmit,
}: ReelReportModalProps) {
  const [reason, setReason] = useState("");
  const [details, setDetails] = useState("");
  const [loading, setLoading] = useState(false);
  const [reasonOpen, setReasonOpen] = useState(false);

  const submit = async () => {
    if (!reason) {
      Alert.alert("Report Post", "Please select a reason");
      return;
    }

    try {
      setLoading(true);

      await onSubmit(reason, details);

      setReason("");
      setDetails("");
      setReasonOpen(false);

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
      onRequestClose={onClose}
    >
      <View className="flex-1 items-center justify-center bg-black/50 px-5">
        <View className="w-full max-w-md rounded-xl bg-gray-200 p-5 dark:bg-gray-900">
          <Text className="mb-4 text-lg font-bold text-gray-800 dark:text-gray-100">
            Report Post
          </Text>

          {/* Reason selector */}
          <Pressable
            onPress={() => !loading && setReasonOpen((prev) => !prev)}
            disabled={loading}
            className="mb-3 min-h-[48px] justify-center rounded-md border border-gray-300 bg-gray-100 px-3 dark:border-gray-700 dark:bg-gray-800"
          >
            <Text
              className={
                reason
                  ? "text-gray-800 dark:text-gray-100"
                  : "text-gray-500 dark:text-gray-400"
              }
            >
              {reason
                ? reasons.find((item) => item.value === reason)?.label
                : "Select reason"}
            </Text>
          </Pressable>

          {reasonOpen && (
            <View className="mb-3 overflow-hidden rounded-md border border-gray-300 bg-gray-100 dark:border-gray-700 dark:bg-gray-800">
              <ScrollView
                nestedScrollEnabled
                keyboardShouldPersistTaps="handled"
                style={{ maxHeight: 240 }}
              >
                {reasons.map((item) => (
                  <Pressable
                    key={item.value}
                    onPress={() => {
                      setReason(item.value);
                      setReasonOpen(false);
                    }}
                    className="border-b border-gray-200 px-3 py-3 active:bg-gray-200 dark:border-gray-700 dark:active:bg-gray-700"
                  >
                    <Text className="text-gray-800 dark:text-gray-100">
                      {item.label}
                    </Text>
                  </Pressable>
                ))}
              </ScrollView>
            </View>
          )}

          {/* Details */}
          <TextInput
            value={details}
            onChangeText={setDetails}
            placeholder="Additional details (optional)"
            placeholderTextColor="#9ca3af"
            multiline
            numberOfLines={4}
            textAlignVertical="top"
            editable={!loading}
            className="min-h-[100px] rounded-md border border-gray-300 bg-gray-100 p-3 text-gray-800 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-100"
          />

          {/* Actions */}
          <View className="mt-4 flex-row justify-end gap-3">
            <Pressable
              onPress={onClose}
              disabled={loading}
              className="rounded-md bg-gray-300 px-4 py-3 dark:bg-gray-700"
            >
              <Text className="font-medium text-gray-800 dark:text-gray-100">
                Cancel
              </Text>
            </Pressable>

            <Pressable
              onPress={submit}
              disabled={loading}
              className={`rounded-md bg-red-600 px-4 py-3 ${
                loading ? "opacity-60" : ""
              }`}
            >
              <Text className="font-medium text-white">
                {loading ? "Submitting..." : "Submit"}
              </Text>
            </Pressable>
          </View>
        </View>
      </View>
    </Modal>
  );
}