// src/components/sports/SportsMobileNav.tsx

import { usePathname } from "expo-router";

import {
  ScrollView,
  Text,
  View,
} from "react-native";

import AppLink from "@/components/AppLink";

import {
  CalendarDays,
  ChevronRight,
  Home,
  Radio,
  Trophy,
  Target,
  Users,
} from "lucide-react-native";

interface SportsMobileNavProps {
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
  {
    label: "Football Challenges",
    href: "/challenges/football",
    icon: Target,
  },
];

export default function SportsMobileNav({
  className = "",
}: SportsMobileNavProps) {
  const pathname = usePathname();

  return (
    <View
      className={`z-40 border-b border-gray-200 bg-white dark:border-gray-800 dark:bg-gray-950 ${className}`}
    >
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={{
          alignItems: "center",
          paddingHorizontal: 12,
        }}
      >
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const active = isActive(pathname, item.href);

          return (
            <AppLink
              key={item.href}
              href={item.href}
              className={`relative min-w-[76px] flex-col items-center justify-center gap-1 px-3 py-3 ${
                active
                  ? "text-indigo-600 dark:text-indigo-400"
                  : "text-gray-500 dark:text-gray-400"
              }`}
            >
              <Icon
                size={20}
                color={active ? "#4F46E5" : "#6B7280"}
                strokeWidth={active ? 2.5 : 2}
              />

              <Text
                className={`text-[10px] font-semibold ${
                  active
                    ? "font-bold text-indigo-600 dark:text-indigo-400"
                    : "text-gray-500 dark:text-gray-400"
                }`}
              >
                {item.label}
              </Text>

              {active && (
                <View className="absolute bottom-0 left-1/2 h-0.5 w-8 -translate-x-1/2 rounded-full bg-indigo-600 dark:bg-indigo-400" />
              )}
            </AppLink>
          );
        })}

        {/* More */}
        <AppLink
          href="/sports/more"
          className={`min-w-[76px] flex-col items-center justify-center gap-1 px-3 py-3 ${
            pathname.startsWith("/sports/more")
              ? "text-indigo-600 dark:text-indigo-400"
              : "text-gray-500 dark:text-gray-400"
          }`}
        >
          <ChevronRight
            size={20}
            color={
              pathname.startsWith("/sports/more")
                ? "#4F46E5"
                : "#6B7280"
            }
          />

          <Text
            className={`text-[10px] font-semibold ${
              pathname.startsWith("/sports/more")
                ? "text-indigo-600 dark:text-indigo-400"
                : "text-gray-500 dark:text-gray-400"
            }`}
          >
            More
          </Text>
        </AppLink>
      </ScrollView>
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