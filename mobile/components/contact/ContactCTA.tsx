import React from "react";
import {
  Text,
  View,
} from "react-native";
import {
  ArrowRight,
  Users,
} from "lucide-react-native";

import AppLink from "@/components/AppLink";

export default function ContactCTA() {
  return (
    <View className="relative overflow-hidden rounded-3xl py-3">
      {/* Background */}
      <View className="absolute inset-0 bg-indigo-600" />

      {/* Glow Effects */}
      <View className="absolute -left-24 top-0 h-72 w-72 rounded-full bg-white/10" />
      <View className="absolute -right-20 bottom-0 h-80 w-80 rounded-full bg-cyan-300/20" />

      <View className="relative mx-auto w-full max-w-5xl items-center px-6">
        {/* Badge */}
        <View className="flex-row items-center gap-2 rounded-full border border-white/20 bg-white/10 px-4 py-2">
          <Users
            size={18}
            color="#ffffff"
          />

          <Text className="font-medium text-white">
            Join the Community
          </Text>
        </View>

        {/* Heading */}
        <Text className="mt-6 text-center text-4xl font-bold text-white">
          Ready to become part of Tribe?
        </Text>

        {/* Description */}
        <Text className="mx-auto mt-5 max-w-2xl text-center text-lg leading-7 text-blue-100">
          Create your account to discover communities,
          connect with creators, share your ideas, and
          access our dedicated Support Center whenever
          you need assistance.
        </Text>

        {/* Buttons */}
        <View className="mt-10 flex-row flex-wrap items-center justify-center gap-4">
          <AppLink
            href="/auth/register"
            className="flex-row items-center gap-2 rounded-full bg-white px-8 py-4"
          >
            <Text className="font-semibold text-blue-700">
              Create Free Account
            </Text>

            <ArrowRight
              size={18}
              color="#1d4ed8"
            />
          </AppLink>

          <AppLink
            href="/auth/login"
            className="rounded-full border border-white/30 bg-white/10 px-8 py-4"
          >
            <Text className="font-semibold text-white">
              Sign In
            </Text>
          </AppLink>
        </View>
      </View>
    </View>
  );
}