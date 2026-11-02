import React from "react";
import AppLink from "@/components/AppLink";
import { usePathname } from "expo-router";
import {
  CalendarDays,
  ChevronRight,
  CircleDot,
  Home,
  Newspaper,
  Search,
  Trophy,
  Users,
} from "lucide-react-native";
import { Text, View } from "react-native";

interface SportsSidebarProps {
  className?: string;
}

const MAIN_NAV = [
  {
    label: "Sports Home",
    href: "/sports",
    icon: Home,
  },
  {
    label: "Live Matches",
    href: "/sports/live",
    icon: CircleDot,
  },
  {
    label: "Today's Matches",
    href: "/sports/matches/today",
    icon: CalendarDays,
  },
  {
    label: "Results",
    href: "/sports/results",
    icon: Trophy,
  },
];

const DISCOVER_NAV = [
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
    label: "Players",
    href: "/sports/players",
    icon: Users,
  },
  {
    label: "Sports News",
    href: "/sports/news",
    icon: Newspaper,
  },
];

export default function SportsSidebar({
  className = "",
}: SportsSidebarProps) {
  const pathname = usePathname();

  return (
    <View
      className={[
        "w-full",
        className,
      ].join(" ")}
    >
      <View className="gap-6">

        {/* Search */}
        <View>
          <AppLink
            href="/sports/search"
            className="h-12 flex-row items-center gap-3 rounded-xl border border-gray-200 bg-gray-50 px-4 dark:border-gray-800 dark:bg-gray-900"
          >
            <Search
              size={18}
              color="#4F46E5"
            />

            <Text className="flex-1 text-sm font-semibold text-gray-500 dark:text-gray-400">
              Search sports
            </Text>

            <ChevronRight
              size={16}
              color="#9CA3AF"
            />
          </AppLink>
        </View>

        {/* Sports */}
        <SidebarSection title="Sports">
          {MAIN_NAV.map((item) => (
            <SidebarItem
              key={item.href}
              {...item}
              active={isActive(pathname, item.href)}
            />
          ))}
        </SidebarSection>

        {/* Discover */}
        <SidebarSection title="Discover">
          {DISCOVER_NAV.map((item) => (
            <SidebarItem
              key={item.href}
              {...item}
              active={isActive(pathname, item.href)}
            />
          ))}
        </SidebarSection>

        {/* Join Tribe */}
        <View className="overflow-hidden rounded-2xl bg-indigo-600 p-5">

          <View className="mb-4 h-11 w-11 items-center justify-center rounded-xl bg-white/15">
            <Trophy
              size={21}
              color="#FFFFFF"
            />
          </View>

          <Text className="text-base font-extrabold text-white">
            Join Tribe
          </Text>

          <Text className="mt-1.5 text-xs leading-5 text-indigo-100">
            Follow your favourite teams, discuss matches and connect with
            other fans.
          </Text>

          <AppLink
            href="/main/login"
            className="mt-4 h-11 flex-row items-center justify-between rounded-xl bg-white px-4"
          >
            <Text className="text-sm font-bold text-indigo-600">
              Join now
            </Text>

            <ChevronRight
              size={17}
              color="#4F46E5"
            />
          </AppLink>

        </View>
      </View>
    </View>
  );
}

function SidebarSection({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <View>
      <Text className="mb-2 px-2 text-[10px] font-extrabold uppercase tracking-[1.2px] text-gray-400 dark:text-gray-500">
        {title}
      </Text>

      <View className="gap-1">
        {children}
      </View>
    </View>
  );
}

function SidebarItem({
  label,
  href,
  icon: Icon,
  active,
}: {
  label: string;
  href: string;
  icon: React.ElementType;
  active: boolean;
}) {
  return (
    <AppLink
      href={href}
      className={[
        "min-h-12 flex-row items-center gap-3 rounded-xl px-3.5",
        active
          ? "bg-indigo-50 dark:bg-indigo-950/40"
          : "bg-transparent",
      ].join(" ")}
    >
      <View
        className={[
          "h-9 w-9 items-center justify-center rounded-lg",
          active
            ? "bg-indigo-100 dark:bg-indigo-900/50"
            : "bg-gray-100 dark:bg-gray-800",
        ].join(" ")}
      >
        <Icon
          size={17}
          color={active ? "#4F46E5" : "#6B7280"}
          strokeWidth={active ? 2.5 : 2}
        />
      </View>

      <Text
        numberOfLines={1}
        className={[
          "flex-1 text-sm",
          active
            ? "font-extrabold text-indigo-600 dark:text-indigo-400"
            : "font-semibold text-gray-700 dark:text-gray-300",
        ].join(" ")}
      >
        {label}
      </Text>

      <ChevronRight
        size={15}
        color={active ? "#4F46E5" : "#9CA3AF"}
        strokeWidth={active ? 2.5 : 2}
      />
    </AppLink>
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