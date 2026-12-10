// src/components/sports/SportsHeader.tsx

import {
  Image,
  Pressable,
  ScrollView,
  Text,
  View,
} from "react-native";

import { usePathname } from "expo-router";

import AppLink from "@/components/AppLink";
import { useNavigation } from "@/utils/useNavigation";
import { tribe2 } from "@/assets";

import {
  CalendarDays,
  ChevronDown,
  Home,
  Radio,
  Search,
  Trophy,
  Users,
} from "lucide-react-native";

interface SportsHeaderProps {
  title?: string;
  subtitle?: string;
  showSearch?: boolean;
  showNavigation?: boolean;
  className?: string;
}

const NAV_ITEMS = [
  {
    label: "Home",
    href: "/sports",
    icon: Home,
  },
  {
    label: "Live",
    href: "/sports/live",
    icon: Radio,
  },
  {
    label: "Matches",
    href: "/sports/matches",
    icon: CalendarDays,
  },
  {
    label: "Competitions",
    href: "/sports/competitions",
    icon: Trophy,
  },
  {
    label: "Teams",
    href: "/sports/teams",
    icon: Users,
  },
];

export default function SportsHeader({
  title = "Sports",
  subtitle = "Follow matches, results, teams and competitions",
  showSearch = true,
  showNavigation = true,
  className = "",
}: SportsHeaderProps) {
  const pathname = usePathname();
  const { push } = useNavigation();

  return (
    <View
      className={`w-full border-b border-gray-200 bg-white dark:border-gray-800 dark:bg-gray-950 ${className}`}
    >
      <View className="px-4 sm:px-6 lg:px-8">
        {/* Top section */}
        <View className="min-h-[72px] flex-row items-center justify-between gap-4">
          <View className="min-w-0 flex-1 flex-row items-center gap-3">
            {/* Logo */}
            <AppLink
              href="/sports"
              accessibilityLabel="Tribe Sports"
              className="h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-indigo-600"
            >
              <Image
                source={tribe2}
                resizeMode="cover"
                className="h-full w-full"
              />
            </AppLink>

            {/* Title */}
            <View className="min-w-0 flex-1">
              <Text
                className="text-lg font-extrabold text-gray-900 dark:text-white sm:text-xl"
                numberOfLines={1}
              >
                {title}
              </Text>

              <Text
                className="hidden text-xs text-gray-500 dark:text-gray-400 sm:flex"
                numberOfLines={1}
              >
                {subtitle}
              </Text>
            </View>
          </View>

          {/* Search */}
          {showSearch && (
            <Pressable
              onPress={() => push("/sports/search/")}
              accessibilityRole="button"
              accessibilityLabel="Search sports"
              className="h-10 w-10 shrink-0 flex-row items-center justify-center rounded-xl border border-gray-200 bg-gray-50 dark:border-gray-800 dark:bg-gray-900 sm:w-auto sm:gap-2 sm:px-3"
            >
              <Search
                size={16}
                color="#6B7280"
              />

              <Text className="hidden text-xs font-semibold text-gray-600 dark:text-gray-300 sm:flex">
                Search
              </Text>
            </Pressable>
          )}
        </View>

        {/* Navigation */}
        {showNavigation && (
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={{
              alignItems: "center",
              gap: 4,
            }}
          >
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const active = isActive(pathname, item.href);

              return (
                <AppLink
                  key={item.href}
                  href={item.href}
                  className={`relative flex-row items-center gap-2 px-4 py-3 ${
                    active
                      ? "text-indigo-600 dark:text-indigo-400"
                      : "text-gray-500 dark:text-gray-400"
                  }`}
                >
                  <Icon
                    size={16}
                    color={active ? "#4F46E5" : "#6B7280"}
                    strokeWidth={active ? 2.5 : 2}
                  />

                  <Text
                    className={`text-sm font-semibold ${
                      active
                        ? "text-indigo-600 dark:text-indigo-400"
                        : "text-gray-500 dark:text-gray-400"
                    }`}
                  >
                    {item.label}
                  </Text>

                  {active && (
                    <View className="absolute bottom-0 left-3 right-3 h-0.5 rounded-full bg-indigo-600 dark:bg-indigo-400" />
                  )}
                </AppLink>
              );
            })}

            {/* More */}
            <Pressable
              onPress={() => push("/sports/more")}
              accessibilityRole="button"
              className="flex-row items-center gap-1 px-4 py-3"
            >
              <Text className="text-sm font-semibold text-gray-500 dark:text-gray-400">
                More
              </Text>

              <ChevronDown
                size={14}
                color="#6B7280"
              />
            </Pressable>
          </ScrollView>
        )}
      </View>
    </View>
  );
}

function isActive(
  pathname: string,
  href: string
) {
  if (href === "/sports") {
    return pathname === "/sports";
  }

  return (
    pathname === href ||
    pathname.startsWith(`${href}/`)
  );
}