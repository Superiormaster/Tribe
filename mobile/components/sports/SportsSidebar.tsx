// src/components/sports/SportsSidebar.tsx

import type { ReactNode } from "react";

import {
  Text,
  View,
} from "react-native";

import { usePathname } from "expo-router";

import AppLink from "@/components/AppLink";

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

import type { LucideIcon } from "lucide-react-native";

interface SportsSidebarProps {
  className?: string;
}

interface NavigationItem {
  label: string;
  href: string;
  icon: LucideIcon;
}

const MAIN_NAV: NavigationItem[] = [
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

const DISCOVER_NAV: NavigationItem[] = [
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
    <View className={`w-full ${className}`}>
      <View className="gap-5">
        {/* Search */}
        <View className="rounded-2xl border border-gray-200 bg-white p-3 dark:border-gray-800 dark:bg-gray-900">
          <AppLink
            href="/sports/search"
            className="h-10 flex-row items-center gap-2 rounded-xl bg-gray-50 px-3 dark:bg-gray-800"
          >
            <Search
              size={16}
              color="#6B7280"
            />

            <Text className="text-sm font-medium text-gray-500 dark:text-gray-400">
              Search sports
            </Text>
          </AppLink>
        </View>

        {/* Main Navigation */}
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

        {/* Join Tribe CTA */}
        <View className="overflow-hidden rounded-2xl bg-indigo-600 p-5">
          <View className="mb-3 h-10 w-10 items-center justify-center rounded-xl bg-white/15">
            <Trophy
              size={20}
              color="#FFFFFF"
            />
          </View>

          <Text className="text-sm font-extrabold text-white">
            Join Tribe
          </Text>

          <Text className="mt-1.5 text-xs leading-5 text-indigo-100">
            Follow your favourite teams, discuss matches and connect with other fans.
          </Text>

          <AppLink
            href="/main/login"
            className="mt-4 flex-row items-center justify-between rounded-xl bg-white px-3 py-2.5"
          >
            <Text className="text-xs font-bold text-indigo-600">
              Join now
            </Text>

            <ChevronRight
              size={16}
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
  children: ReactNode;
}) {
  return (
    <View>
      <Text className="mb-2 px-3 text-[10px] font-extrabold uppercase tracking-wider text-gray-400 dark:text-gray-500">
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
  icon: LucideIcon;
  active: boolean;
}) {
  return (
    <AppLink
      href={href}
      className={`flex-row items-center gap-3 rounded-xl px-3 py-2.5 ${
        active
          ? "bg-indigo-50 dark:bg-indigo-950/30"
          : "bg-transparent"
      }`}
    >
      <Icon
        size={16}
        color={active ? "#4F46E5" : "#6B7280"}
        strokeWidth={active ? 2.5 : 2}
      />

      <Text
        numberOfLines={1}
        className={`min-w-0 flex-1 text-sm font-semibold ${
          active
            ? "text-indigo-600 dark:text-indigo-400"
            : "text-gray-600 dark:text-gray-400"
        }`}
      >
        {label}
      </Text>

      <ChevronRight
        size={14}
        color={active ? "#4F46E5" : "#9CA3AF"}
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