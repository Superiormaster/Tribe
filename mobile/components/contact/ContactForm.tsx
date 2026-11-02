import React, { useState } from "react";
import {
  ActivityIndicator,
  Text,
  TextInput,
  Pressable,
  View,
} from "react-native";

import {
  Send,
} from "lucide-react-native";

import { apiRequest } from "@/utils/api";

export default function ContactForm() {
  const [form, setForm] = useState({
    name: "",
    email: "",
    subject: "",
    message: "",
  });

  const [loading, setLoading] =
    useState(false);

  const [success, setSuccess] =
    useState("");

  const [error, setError] =
    useState("");

  const handleChange = (
    field: keyof typeof form,
    value: string
  ) => {
    setForm((prev) => ({
      ...prev,
      [field]: value,
    }));
  };

  const handleSubmit = async () => {
    setSuccess("");
    setError("");

    if (
      !form.name.trim() ||
      !form.email.trim() ||
      !form.subject.trim() ||
      !form.message.trim()
    ) {
      setError(
        "Please fill in all fields."
      );
      return;
    }

    setLoading(true);

    try {
      await apiRequest(
        "api/feedback/support/contact/",
        {
          method: "POST",
          data: form,
        }
      );

      setSuccess(
        "Your message has been sent successfully. We'll get back to you soon."
      );

      setForm({
        name: "",
        email: "",
        subject: "",
        message: "",
      });
    } catch (err: any) {
      setError(
        err?.message ||
          "Unable to send your message. Please try again."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <View className="gap-5">
      {success ? (
        <View className="rounded-xl border border-green-200 bg-green-50 p-4 dark:border-green-700 dark:bg-green-900/20">
          <Text className="text-sm text-green-700 dark:text-green-300">
            {success}
          </Text>
        </View>
      ) : null}

      {error ? (
        <View className="rounded-xl border border-red-200 bg-red-50 p-4 dark:border-red-700 dark:bg-red-900/20">
          <Text className="text-sm text-red-700 dark:text-red-300">
            {error}
          </Text>
        </View>
      ) : null}

      {/* Full Name */}
      <View>
        <Text className="mb-2 text-sm font-medium text-gray-700 dark:text-gray-300">
          Full Name
        </Text>

        <TextInput
          value={form.name}
          onChangeText={(value) =>
            handleChange("name", value)
          }
          placeholder="John Doe"
          placeholderTextColor="#9ca3af"
          autoCapitalize="words"
          className="w-full rounded-2xl border border-gray-300 bg-white px-4 py-3 text-gray-900 dark:border-gray-700 dark:bg-gray-900 dark:text-white"
        />
      </View>

      {/* Email */}
      <View>
        <Text className="mb-2 text-sm font-medium text-gray-700 dark:text-gray-300">
          Email Address
        </Text>

        <TextInput
          value={form.email}
          onChangeText={(value) =>
            handleChange("email", value)
          }
          placeholder="john@example.com"
          placeholderTextColor="#9ca3af"
          keyboardType="email-address"
          autoCapitalize="none"
          autoCorrect={false}
          className="w-full rounded-2xl border border-gray-300 bg-white px-4 py-3 text-gray-900 dark:border-gray-700 dark:bg-gray-900 dark:text-white"
        />
      </View>

      {/* Subject */}
      <View>
        <Text className="mb-2 text-sm font-medium text-gray-700 dark:text-gray-300">
          Subject
        </Text>

        <TextInput
          value={form.subject}
          onChangeText={(value) =>
            handleChange("subject", value)
          }
          placeholder="How can we help?"
          placeholderTextColor="#9ca3af"
          className="w-full rounded-2xl border border-gray-300 bg-white px-4 py-3 text-gray-900 dark:border-gray-700 dark:bg-gray-900 dark:text-white"
        />
      </View>

      {/* Message */}
      <View>
        <Text className="mb-2 text-sm font-medium text-gray-700 dark:text-gray-300">
          Message
        </Text>

        <TextInput
          value={form.message}
          onChangeText={(value) =>
            handleChange("message", value)
          }
          placeholder="Tell us more about your question..."
          placeholderTextColor="#9ca3af"
          multiline
          numberOfLines={6}
          textAlignVertical="top"
          className="min-h-[150px] w-full rounded-2xl border border-gray-300 bg-white px-4 py-3 text-gray-900 dark:border-gray-700 dark:bg-gray-900 dark:text-white"
        />
      </View>

      {/* Submit */}
      <Pressable
        onPress={handleSubmit}
        disabled={loading}
        className={`w-full flex-row items-center justify-center gap-2 rounded-full bg-indigo-600 px-6 py-3 ${
          loading ? "opacity-70" : ""
        }`}
      >
        {loading ? (
          <>
            <ActivityIndicator
              size="small"
              color="#ffffff"
            />

            <Text className="font-semibold text-white">
              Sending...
            </Text>
          </>
        ) : (
          <>
            <Send
              size={20}
              color="#ffffff"
            />

            <Text className="font-semibold text-white">
              Send Message
            </Text>
          </>
        )}
      </Pressable>
    </View>
  );
}