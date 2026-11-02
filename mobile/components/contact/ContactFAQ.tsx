import React, { useState } from "react";
import {
  Pressable,
  Text,
  View,
} from "react-native";
import { ChevronDown } from "lucide-react-native";

const faqs = [
  {
    question:
      "Do I need a Tribe account to contact you?",
    answer:
      "No. Anyone can send us a message using the contact form. If you already have an account, we recommend using the Support page to track your requests.",
  },
  {
    question:
      "How long does it take to receive a reply?",
    answer:
      "Our team typically responds within 24–48 hours, although response times may be longer during busy periods.",
  },
  {
    question:
      "Where can I report issues after creating an account?",
    answer:
      "After signing in, visit the Support page to create support requests, monitor their status, and receive replies from our team.",
  },
  {
    question:
      "I already have an account.",
    answer:
      "Please sign in and use the Support page to create and track your support requests.",
  },
];

export default function ContactFAQ() {
  const [open, setOpen] =
    useState<number | null>(0);

  return (
    <View className="px-2 py-4">
      <View className="mx-auto w-full max-w-4xl">
        {/* Header */}
        <View className="items-center">
          <Text className="text-center text-3xl font-bold text-gray-900 dark:text-white">
            Frequently Asked Questions
          </Text>

          <Text className="mt-3 text-center text-gray-500 dark:text-gray-400">
            Find answers to some of the most common
            questions about contacting the Tribe team.
          </Text>
        </View>

        {/* FAQs */}
        <View className="mt-10 gap-4">
          {faqs.map((faq, index) => {
            const isOpen =
              open === index;

            return (
              <View
                key={faq.question}
                className="overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm dark:border-zinc-800 dark:bg-gray-900"
              >
                {/* Question */}
                <Pressable
                  onPress={() =>
                    setOpen(
                      isOpen
                        ? null
                        : index
                    )
                  }
                  className="flex-row items-center justify-between px-6 py-5"
                >
                  <Text className="mr-4 flex-1 font-semibold text-gray-900 dark:text-white">
                    {faq.question}
                  </Text>

                  <View
                    className={
                      isOpen
                        ? "rotate-180"
                        : ""
                    }
                  >
                    <ChevronDown
                      size={20}
                      color={
                        isOpen
                          ? "#4f46e5"
                          : "#6b7280"
                      }
                    />
                  </View>
                </Pressable>

                {/* Answer */}
                {isOpen && (
                  <View className="border-t border-gray-200 px-6 py-5 dark:border-zinc-800">
                    <Text className="leading-6 text-gray-600 dark:text-gray-400">
                      {faq.answer}
                    </Text>
                  </View>
                )}
              </View>
            );
          })}
        </View>
      </View>
    </View>
  );
}