import React, { useState } from "react";
import {
  Alert,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
} from "react-native";
import { Picker } from "@react-native-picker/picker";

import { apiRequest } from "@/utils/api";

export default function SupportForm() {
  const [loading, setLoading] = useState(false);

  const [form, setForm] = useState({
    category: "community",
    subject: "",
    message: "",
  });

  async function submit() {
    if (!form.subject.trim()) {
      Alert.alert(
        "Missing subject",
        "Enter a subject."
      );
      return;
    }

    if (!form.message.trim()) {
      Alert.alert(
        "Missing request",
        "Enter your request."
      );
      return;
    }

    try {
      setLoading(true);

      await apiRequest(
        "api/feedback/support/",
        {
          method: "POST",
          data: form,
        }
      );

      Alert.alert(
        "Request submitted",
        "Your support request has been submitted."
      );

      setForm({
        category: "community",
        subject: "",
        message: "",
      });
    } catch (error) {
      console.error(
        "Support request failed:",
        error
      );

      Alert.alert(
        "Unable to submit",
        "Unable to submit your request. Please try again."
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <ScrollView
      className="flex-1"
      contentContainerClassName="p-4 pb-8"
      keyboardShouldPersistTaps="handled"
    >
      <View className="
        rounded-xl
        border
        border-gray-200
        dark:border-gray-700
        p-4
      ">
        <Text className="
          text-lg
          font-semibold
          text-gray-900
          dark:text-white
          mb-4
        ">
          New Support Request
        </Text>

        {/* Before you submit */}
        <View className="
          rounded-xl
          border
          border-blue-200
          dark:border-blue-800
          bg-blue-50
          dark:bg-blue-950/40
          p-4
          mb-4
        ">
          <Text className="
            font-semibold
            text-blue-700
            dark:text-blue-300
          ">
            Before you submit
          </Text>

          <View className="mt-2 gap-2">
            <Text className="
              text-sm
              text-gray-700
              dark:text-gray-300
            ">
              • Choose the category that best matches
              your request.
            </Text>

            <Text className="
              text-sm
              text-gray-700
              dark:text-gray-300
            ">
              • Use a clear subject so we can identify
              your issue quickly.
            </Text>

            <Text className="
              text-sm
              text-gray-700
              dark:text-gray-300
            ">
              • Provide as much detail as possible,
              including usernames or community names
              if relevant.
            </Text>

            <Text className="
              text-sm
              text-gray-700
              dark:text-gray-300
            ">
              • Support is for account and community
              requests, not feature suggestions or
              reports.
            </Text>

            <Text className="
              text-sm
              text-gray-700
              dark:text-gray-300
            ">
              • We'll review your request and update
              its status in My Requests.
            </Text>
          </View>
        </View>

        {/* Category */}
        <View className="
          rounded-lg
          border
          border-gray-300
          dark:border-gray-700
          bg-white
          dark:bg-gray-900
          overflow-hidden
          mb-4
        ">
          <Picker
            selectedValue={form.category}
            onValueChange={(value) =>
              setForm({
                ...form,
                category: value,
              })
            }
            dropdownIconColor="#6b7280"
          >
            <Picker.Item
              label="Community"
              value="community"
            />

            <Picker.Item
              label="Community Media Change"
              value="media_change"
            />

            <Picker.Item
              label="Account"
              value="account"
            />

            <Picker.Item
              label="Other"
              value="other"
            />

            {/*
            <Picker.Item
              label="Community Ownership Transfer"
              value="ownership_transfer"
            />

            <Picker.Item
              label="Verification"
              value="verification"
            />

            <Picker.Item
              label="Billing"
              value="billing"
            />
            */}
          </Picker>
        </View>

        {/* Media change warning */}
        {form.category === "media_change" && (
          <View className="
            rounded-lg
            border
            border-amber-300
            dark:border-amber-700
            bg-amber-50
            dark:bg-amber-900/20
            p-3
            mb-4
          ">
            <Text className="
              font-semibold
              text-amber-700
              dark:text-amber-300
            ">
              ⚠️ Community Media Restoration
            </Text>

            <Text className="
              mt-2
              text-sm
              leading-5
              text-gray-700
              dark:text-gray-300
            ">
              Use this option only if you want to
              restore your community's previous media
              type (for example, change Videos back to
              Reels).
            </Text>

            <Text className="
              mt-2
              text-sm
              leading-5
              text-gray-700
              dark:text-gray-300
            ">
              Each request is reviewed individually and
              approval is not guaranteed.
            </Text>

            <Text className="
              mt-2
              text-sm
              leading-5
              text-gray-700
              dark:text-gray-300
            ">
              Please include your community name and
              explain why you want the media type
              restored.
            </Text>
          </View>
        )}

        {/* Subject */}
        <TextInput
          value={form.subject}
          onChangeText={(subject) =>
            setForm({
              ...form,
              subject,
            })
          }
          placeholder="Subject"
          placeholderTextColor="#9ca3af"
          editable={!loading}
          className="
            w-full
            rounded-lg
            border
            border-gray-300
            dark:border-gray-700
            bg-white
            dark:bg-gray-900
            text-gray-900
            dark:text-white
            p-3
            mb-4
          "
        />

        {/* Message */}
        <TextInput
          value={form.message}
          onChangeText={(message) =>
            setForm({
              ...form,
              message,
            })
          }
          placeholder="Describe your request..."
          placeholderTextColor="#9ca3af"
          editable={!loading}
          multiline
          textAlignVertical="top"
          className="
            w-full
            min-h-[140px]
            rounded-lg
            border
            border-gray-300
            dark:border-gray-700
            bg-white
            dark:bg-gray-900
            text-gray-900
            dark:text-white
            p-3
            mb-4
          "
        />

        {/* Submit */}
        <Pressable
          onPress={submit}
          disabled={loading}
          className={`
            w-full
            rounded-lg
            p-3
            items-center
            justify-center
            ${
              loading
                ? "bg-indigo-400"
                : "bg-indigo-600"
            }
          `}
        >
          <Text className="
            text-white
            font-semibold
            text-base
          ">
            {loading
              ? "Submitting..."
              : "Submit Request"}
          </Text>
        </Pressable>
      </View>
    </ScrollView>
  );
}