// src/components/sports/SportsMobileNav.tsx

import React from "react";
import AppLink from "@/components/AppLink";
import { usePathname } from "expo-router";
import {
  CalendarDays,
  ChevronRight,
  Home,
  Radio,
  Trophy,
  Users,
} from "lucide-react-native";
import {
  ScrollView,
  Text,
  View,
} from "react-native";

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
];

export default function SportsMobileNav({
  className = "",
}: SportsMobileNavProps) {
  const pathname = usePathname();

  return (
    <View
      className={[
        "z-40 w-full border-b border-gray-200 bg-white dark:border-gray-800 dark:bg-gray-950",
        className,
      ].join(" ")}
    >
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerClassName="px-3"
      >
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;

          const active = isActive(
            pathname,
            item.href
          );

          return (
            <AppLink
              key={item.href}
              href={item.href}
              className={[
                "relative min-w-[76px] shrink-0 items-center justify-center px-3 py-3",
                active
                  ? "text-indigo-600 dark:text-indigo-400"
                  : "text-gray-500 dark:text-gray-400",
              ].join(" ")}
            >
              <View className="items-center gap-1">
                <Icon
                  size={20}
                  color={
                    active
                      ? "#4F46E5"
                      : "#6B7280"
                  }
                  strokeWidth={
                    active ? 2.5 : 2
                  }
                />

                <Text
                  className={[
                    "text-[10px] font-semibold",
                    active
                      ? "font-bold text-indigo-600 dark:text-indigo-400"
                      : "text-gray-500 dark:text-gray-400",
                  ].join(" ")}
                >
                  {item.label}
                </Text>
              </View>

              {active && (
                <View className="absolute bottom-0 left-1/2 h-0.5 w-8 -translate-x-1/2 rounded-full bg-indigo-600 dark:bg-indigo-400" />
              )}
            </AppLink>
          );
        })}

        {/* More */}
        <AppLink
          href="/sports/more"
          className={[
            "min-w-[76px] shrink-0 items-center justify-center px-3 py-3",
            pathname.startsWith("/sports/more")
              ? "text-indigo-600 dark:text-indigo-400"
              : "text-gray-500 dark:text-gray-400",
          ].join(" ")}
        >
          <View className="items-center gap-1">
            <ChevronRight
              size={20}
              color={
                pathname.startsWith(
                  "/sports/more"
                )
                  ? "#4F46E5"
                  : "#6B7280"
              }
            />

            <Text
              className={[
                "text-[10px] font-semibold",
                pathname.startsWith(
                  "/sports/more"
                )
                  ? "text-indigo-600 dark:text-indigo-400"
                  : "text-gray-500 dark:text-gray-400",
              ].join(" ")}
            >
              More
            </Text>
          </View>
        </AppLink>
      </ScrollView>
    </View>
  );
}

function isActive(
  pathname: string | null,
  href: string
) {
  if (!pathname) return false;

  if (href === "/sports") {
    return pathname === "/sports";
  }

  return (
    pathname === href ||
    pathname.startsWith(`${href}/`)
  );
}