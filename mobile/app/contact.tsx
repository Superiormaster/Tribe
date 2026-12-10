import React, { useRef } from "react";
import ContactForm from "@/components/contact/ContactForm";
import ContactFAQ from "@/components/contact/ContactFAQ";
import ContactCTA from "@/components/contact/ContactCTA";
import ContactHero from "@/components/contact/ContactHero";

import {
  Shield,
  Users,
  HelpCircle,
} from "lucide-react-native";

import {
  ScrollView,
  Text,
  View,
} from "react-native";

export default function ContactPage() {
  const scrollViewRef = useRef<ScrollView>(null);
  const formPosition = useRef(0);

  const scrollToForm = () => {
    scrollViewRef.current?.scrollTo({
      y: formPosition.current,
      animated: true,
    });
  };

  return (
    <ScrollView
      ref={scrollViewRef}
      className="flex-1 bg-white dark:bg-gray-950"
      showsVerticalScrollIndicator={false}
      contentContainerClassName="pb-16"
    >
      <View className="text-gray-700 dark:text-gray-300">
        <ContactHero onScrollToForm={scrollToForm} />

        {/* Cards */}
        <View className="mx-auto -mt-10 w-full max-w-6xl px-6">
          <View className="gap-5">
            <InfoCard
              icon={<Shield size={28} color="#2563eb" />}
              title="Safe & Secure"
              description="Your information is handled securely and only used to respond to your enquiry."
            />

            <InfoCard
              icon={<Users size={28} color="#9333ea" />}
              title="Community First"
              description="Whether you're a creator, member or business, we're here to help."
            />

            <InfoCard
              icon={<HelpCircle size={28} color="#0891b2" />}
              title="Quick Replies"
              description="Most enquiries receive a response within 24–48 hours."
            />
          </View>
        </View>

        {/* Contact Form */}
        <View
          onLayout={(event) => {
            formPosition.current = event.nativeEvent.layout.y;
          }}
          className="mx-auto w-full max-w-6xl px-6 py-16"
        >
          <View className="gap-10">
            <View>
              <Text className="text-3xl font-bold text-gray-900 dark:text-white">
                Send Us a Message
              </Text>

              <Text className="mt-3 text-base leading-6 text-gray-500 dark:text-gray-400">
                Fill out the form and we'll review your message as soon as
                possible.
              </Text>

              <View
                className="mt-8 rounded-3xl border border-gray-200 bg-white p-6 shadow-sm dark:border-gray-800 dark:bg-gray-900"
              >
                <ContactForm />
              </View>
            </View>

            <View>
              <ContactFAQ />
            </View>

            <View>
              <ContactCTA />
            </View>
          </View>
        </View>
      </View>
    </ScrollView>
  );
}

function InfoCard({
  icon,
  title,
  description,
}: {
  icon: React.ReactNode;
  title: string;
  description: string;
}) {
  return (
    <View className="rounded-3xl border border-gray-200 bg-white p-6 shadow-sm dark:border-gray-800 dark:bg-gray-900">
      <View className="mb-4">{icon}</View>

      <Text className="font-semibold text-gray-900 dark:text-white">
        {title}
      </Text>

      <Text className="mt-2 text-sm leading-6 text-gray-500 dark:text-gray-400">
        {description}
      </Text>
    </View>
  );
}