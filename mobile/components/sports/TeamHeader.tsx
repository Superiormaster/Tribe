// src/components/sports/TeamHeader.tsx

import {
  ArrowLeft,
  CalendarDays,
  Globe2,
  Shield,
  Trophy,
} from "lucide-react-native";
import {
  Image,
  Pressable,
  ScrollView,
  Text,
  View,
} from "react-native";

import type { TeamDetails } from "@/utils/sports/types/sports";
import { useNavigation } from "@/utils/useNavigation";

interface TeamHeaderProps {
  team: TeamDetails;
  backHref?: string;
  showBackButton?: boolean;
  className?: string;
}

export default function TeamHeader({
  team,
  backHref = "/sports/teams",
  showBackButton = true,
  className = "",
}: TeamHeaderProps) {
  const navigation = useNavigation();

  const handleBack = () => {
    navigation.push(backHref);
  };

  const handleCompetition = () => {
    if (!team.competition) return;

    navigation.push(
      `/sports/competitions/${team.competition.id}`
    );
  };

  return (
    <View
      className={[
        "relative overflow-hidden rounded-3xl border border-gray-200 bg-white",
        "dark:border-gray-800 dark:bg-gray-900",
        className,
      ].join(" ")}
    >
      {/* Decorative background */}
      <View
        pointerEvents="none"
        className="absolute -right-24 -top-24 h-64 w-64 rounded-full bg-indigo-600/10"
      />

      <View
        pointerEvents="none"
        className="absolute -bottom-32 -left-20 h-64 w-64 rounded-full bg-gray-200/50 dark:bg-gray-800/50"
      />

      <View className="relative px-5 py-6">
        {/* Back button */}
        {showBackButton && (
          <Pressable
            onPress={handleBack}
            className="mb-6 flex-row items-center gap-2 self-start active:opacity-70"
          >
            <ArrowLeft
              size={16}
              color="#6B7280"
            />

            <Text className="text-sm font-semibold text-gray-500 dark:text-gray-400">
              Teams
            </Text>
          </Pressable>
        )}

        {/* Team content */}
        <View className="gap-6">
          {/* Team logo */}
          <View className="h-24 w-24 shrink-0 items-center justify-center overflow-hidden rounded-2xl border border-gray-200 bg-gray-50 p-4 shadow-sm dark:border-gray-700 dark:bg-gray-800">
            {team.logo ? (
              <Image
                source={{ uri: team.logo }}
                accessibilityLabel={team.name}
                resizeMode="contain"
                className="h-full w-full"
              />
            ) : (
              <Shield
                size={40}
                color="#6366F1"
              />
            )}
          </View>

          {/* Team information */}
          <View className="min-w-0 flex-1">
            {/* Badges */}
            <View className="flex-row flex-wrap items-center gap-2">
              <View className="flex-row items-center gap-1.5 rounded-full bg-indigo-50 px-3 py-1 dark:bg-indigo-950/40">
                <Shield
                  size={14}
                  color="#6366F1"
                />

                <Text className="text-xs font-bold text-indigo-600 dark:text-indigo-400">
                  Team
                </Text>
              </View>

              {team.shortName &&
                team.shortName !== team.name && (
                  <View className="rounded-full bg-gray-100 px-3 py-1 dark:bg-gray-800">
                    <Text className="text-xs font-semibold text-gray-500 dark:text-gray-400">
                      {team.shortName}
                    </Text>
                  </View>
                )}
            </View>

            {/* Team name */}
            <Text className="mt-3 text-2xl font-extrabold tracking-tight text-gray-900 dark:text-white">
              {team.name}
            </Text>

            {/* Country */}
            {team.country && (
              <Text className="mt-1 text-sm font-medium text-gray-500 dark:text-gray-400">
                {team.country}
              </Text>
            )}

            {/* Metadata */}
            <View className="mt-4 flex-row flex-wrap items-center gap-x-5 gap-y-3">
              {team.country && (
                <View className="flex-row items-center gap-2">
                  <Globe2
                    size={16}
                    color="#6366F1"
                  />

                  <Text className="text-sm text-gray-500 dark:text-gray-400">
                    {team.country}
                  </Text>
                </View>
              )}

              {team.founded && (
                <View className="flex-row items-center gap-2">
                  <CalendarDays
                    size={16}
                    color="#6366F1"
                  />

                  <Text className="text-sm text-gray-500 dark:text-gray-400">
                    Founded {team.founded}
                  </Text>
                </View>
              )}

              {team.competition && (
                <Pressable
                  onPress={handleCompetition}
                  className="flex-row items-center gap-2 active:opacity-70"
                >
                  <Trophy
                    size={16}
                    color="#6366F1"
                  />

                  <Text
                    numberOfLines={1}
                    className="max-w-[220px] text-sm text-gray-500 dark:text-gray-400"
                  >
                    {team.competition.name}
                  </Text>
                </Pressable>
              )}
            </View>
          </View>
        </View>
      </View>

      <TeamNavigation teamId={team.id} />
    </View>
  );
}

function TeamNavigation({
  teamId,
}: {
  teamId: string | number;
}) {
  const navigation = useNavigation();

  const links = [
    {
      label: "Overview",
      href: `/sports/teams/${teamId}`,
    },
    {
      label: "Matches",
      href: `/sports/teams/${teamId}/matches`,
    },
    {
      label: "Results",
      href: `/sports/teams/${teamId}/results`,
    },
    {
      label: "Squad",
      href: `/sports/teams/${teamId}/squad`,
    },
    {
      label: "Stats",
      href: `/sports/teams/${teamId}/stats`,
    },
  ];

  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      className="border-t border-gray-200 dark:border-gray-800"
      contentContainerClassName="px-2"
    >
      {links.map((link) => (
        <Pressable
          key={link.href}
          onPress={() =>
            navigation.push(link.href)
          }
          className="border-b-2 border-transparent px-4 py-4 active:border-indigo-600 active:bg-gray-50 dark:active:border-indigo-400 dark:active:bg-gray-800"
        >
          <Text className="whitespace-nowrap text-sm font-semibold text-gray-500 dark:text-gray-400">
            {link.label}
          </Text>
        </Pressable>
      ))}
    </ScrollView>
  );
}