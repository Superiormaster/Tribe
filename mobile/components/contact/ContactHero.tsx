import React from "react";
import {
  Pressable,
  Text,
  View,
} from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { useRouter } from "expo-router";
import {
  MessageCircle,
  ArrowDown,
} from "lucide-react-native";

import AppLink from "@/components/AppLink";

export default function ContactHero() {
  const router = useRouter();

  const scrollToForm = () => {
    router.push("/contact#contact-form");
  };

  return (
    <View className="relative overflow-hidden">
      {/* Background */}
      <LinearGradient
        colors={[
          "#2563eb",
          "#3b82f6",
          "#9333ea",
        ]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        className="absolute inset-0"
      />

      {/* Glow */}
      <View className="absolute -left-20 -top-32 h-80 w-80 rounded-full bg-white/10" />
      <View className="absolute bottom-0 right-0 h-72 w-72 rounded-full bg-cyan-300/20" />

      {/* Grid */}
      <View className="absolute inset-0 opacity-10">
        <View className="h-full w-full flex-row flex-wrap">
          {Array.from({ length: 120 }).map((_, index) => (
            <View
              key={index}
              className="h-10 w-10 border-b border-r border-white"
            />
          ))}
        </View>
      </View>

      {/* Content */}
      <View className="relative min-h-[70vh] items-center justify-center px-6 py-24">
        {/* Badge */}
        <View className="mb-6 flex-row items-center gap-2 rounded-full border border-white/20 bg-white/10 px-4 py-2">
          <MessageCircle
            size={18}
            color="#ffffff"
          />

          <Text className="text-sm font-medium text-white">
            We'd love to hear from you
          </Text>
        </View>

        {/* Heading */}
        <Text className="max-w-3xl text-center text-4xl font-bold leading-tight text-white">
          Contact{" "}
          <Text className="text-cyan-200">
            Tribe
          </Text>
        </Text>

        {/* Description */}
        <Text className="mt-6 max-w-2xl text-center text-lg leading-7 text-blue-100">
          Have a question before joining?
          Need help with registration, want to
          partner with us, or simply have feedback?
          We'd be happy to hear from you.
        </Text>

        {/* CTA */}
        <View className="mt-10 flex-row flex-wrap items-center justify-center gap-4">
          <Pressable
            onPress={scrollToForm}
            className="rounded-full bg-white px-8 py-3"
          >
            <Text className="font-semibold text-blue-700">
              Contact Us
            </Text>
          </Pressable>

          <AppLink
            href="/auth/register"
            className="rounded-full border border-white/30 bg-white/10 px-8 py-3"
          >
            <Text className="font-semibold text-white">
              Join Tribe
            </Text>
          </AppLink>
        </View>

        {/* Scroll Indicator */}
        <Pressable
          onPress={scrollToForm}
          className="absolute bottom-8 items-center"
        >
          <Text className="mb-2 text-sm text-blue-100">
            Scroll
          </Text>

          <ArrowDown
            size={20}
            color="#dbeafe"
          />
        </Pressable>
      </View>
    </View>
  );
}