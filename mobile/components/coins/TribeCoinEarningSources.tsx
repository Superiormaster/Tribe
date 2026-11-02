import {
  Eye,
  Flame,
  Gift,
  Heart,
  MessageCircle,
  Repeat2,
  Trophy,
  Users,
  UsersRound,
} from "lucide-react-native";

import {
  Pressable,
  Text,
  View,
} from "react-native";

interface TribeCoinEarningSourcesProps {
  onSelect?: (source: string) => void;
}

type EarningSource = {
  id: string;
  title: string;
  description: string;
  icon: React.ReactNode;
};

export default function TribeCoinEarningSources({
  onSelect,
}: TribeCoinEarningSourcesProps) {
  const sources: EarningSource[] = [
    {
      id: "engagement",
      title: "Creator engagement",
      description:
        "Earn through genuine engagement your content receives.",
      icon: (
        <Heart
          size={19}
          color="#818CF8"
        />
      ),
    },
    {
      id: "qualified-views",
      title: "Qualified views",
      description:
        "Meaningful viewing activity can contribute to your rewards.",
      icon: (
        <Eye
          size={19}
          color="#818CF8"
        />
      ),
    },
    {
      id: "comments",
      title: "Conversations",
      description:
        "Build valuable discussions around your content.",
      icon: (
        <MessageCircle
          size={19}
          color="#818CF8"
        />
      ),
    },
    {
      id: "reposts",
      title: "Reposts",
      description:
        "Content that people genuinely share can contribute to rewards.",
      icon: (
        <Repeat2
          size={19}
          color="#818CF8"
        />
      ),
    },
    {
      id: "stars",
      title: "Stars",
      description:
        "Support from people who choose to Star your creator profile.",
      icon: (
        <Gift
          size={19}
          color="#818CF8"
        />
      ),
    },
    {
      id: "streaks",
      title: "Creator streaks",
      description:
        "Consistent, meaningful participation can unlock additional opportunities.",
      icon: (
        <Flame
          size={19}
          color="#818CF8"
        />
      ),
    },
    {
      id: "communities",
      title: "Community creation",
      description:
        "Build and contribute to communities that add value to Tribe.",
      icon: (
        <UsersRound
          size={19}
          color="#818CF8"
        />
      ),
    },
    {
      id: "referrals",
      title: "Referrals",
      description:
        "Bring genuine new members into the Tribe ecosystem.",
      icon: (
        <Users
          size={19}
          color="#818CF8"
        />
      ),
    },
    {
      id: "challenges",
      title: "Challenges",
      description:
        "Participate in eligible Tribe challenges and competitions.",
      icon: (
        <Trophy
          size={19}
          color="#818CF8"
        />
      ),
    },
  ];

  return (
    <View className="mt-5">
      <View className="mb-4">
        <Text className="text-sm font-semibold text-white">
          Earn TRBC
        </Text>

        <Text className="mt-1 text-xs leading-5 text-white/35">
          Your contribution to Tribe's reward
          system determines your share of
          available creator rewards. There are no
          guaranteed coins per like, view or
          comment.
        </Text>
      </View>

      <View className="gap-3">
        {sources.map((source) => (
          <Pressable
            key={source.id}
            onPress={() =>
              onSelect?.(source.id)
            }
            className="flex-row items-start gap-3 rounded-xl border border-white/[0.07] bg-[#111111] p-4 active:bg-white/[0.04]"
          >
            <View className="h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-indigo-500/10">
              {source.icon}
            </View>

            <View className="min-w-0 flex-1">
              <Text className="text-xs font-semibold text-white/80">
                {source.title}
              </Text>

              <Text className="mt-1 text-[11px] leading-5 text-white/30">
                {source.description}
              </Text>
            </View>
          </Pressable>
        ))}
      </View>
    </View>
  );
}