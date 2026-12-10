import {
  Share2,
  UserPlus,
  Coins,
} from "lucide-react-native";
import { View, Text } from "react-native";

const steps = [
  {
    number: "01",
    title: "Invite your friends",
    description:
      "Share your referral code with friends and invite them to join Tribe.",
    icon: Share2,
  },
  {
    number: "02",
    title: "They join Tribe",
    description:
      "Your friends sign up using your referral code and appear in your referral history.",
    icon: UserPlus,
  },
  {
    number: "03",
    title: "Earn TRBC rewards",
    description:
      "Eligible referrals progress through the system, and rewards are recorded when credited.",
    icon: Coins,
  },
];

export default function ReferralHowItWorks() {
  return (
    <View className="mt-8">
      {/* Header */}
      <View className="mb-4">
        <Text className="text-[10px] font-semibold uppercase tracking-widest text-indigo-500">
          Getting started
        </Text>

        <Text className="mt-1 text-lg font-semibold text-gray-900 dark:text-white">
          How referrals work
        </Text>

        <Text className="mt-1 text-xs leading-5 text-gray-500 dark:text-white/40">
          Three simple steps to grow your Tribe.
        </Text>
      </View>

      {/* Steps */}
      <View className="gap-3">
        {steps.map((step) => {
          const Icon = step.icon;

          return (
            <View
              key={step.number}
              className="rounded-2xl border border-gray-200 bg-white p-5 dark:border-white/[0.07] dark:bg-[#111111]"
            >
              {/* Icon and Number */}
              <View className="flex-row items-center justify-between">
                <View className="h-11 w-11 items-center justify-center rounded-xl bg-indigo-500/10">
                  <Icon size={20} color="#6366F1" />
                </View>

                <Text className="text-sm font-semibold text-indigo-500/60">
                  {step.number}
                </Text>
              </View>

              {/* Content */}
              <Text className="mt-4 text-sm font-semibold text-gray-900 dark:text-white">
                {step.title}
              </Text>

              <Text className="mt-2 text-xs leading-5 text-gray-500 dark:text-white/45">
                {step.description}
              </Text>
            </View>
          );
        })}
      </View>
    </View>
  );
}