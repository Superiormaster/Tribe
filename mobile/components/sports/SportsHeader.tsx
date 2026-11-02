// src/components/sports/SportsHeader.tsx

import React, { useState } from "react";
import AppLink from "@/components/AppLink";
import { usePathname } from "expo-router";
import { useNavigation } from "@/utils/useNavigation";
import {
  Image,
  Pressable,
  ScrollView,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { tribe2 } from "@/assets";
import SportsMobileNav from "@/components/sports/SportsMobileNav";

import {
  CalendarDays,
  Home,
  Menu,
  Radio,
  Search,
  Trophy,
  Users,
  X,
} from "lucide-react-native";

import SportsSidebar from "@/components/sports/SportsSidebar";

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

  const [menuOpen, setMenuOpen] = useState(false);

  return (
    <>
      <View
        className={[
          "w-full border-b border-gray-200 bg-white dark:border-gray-800 dark:bg-gray-950",
          className,
        ].join(" ")}
      >
        <View className="px-4">

          {/* Top section */}
          <View className="relative min-h-[150px] items-center justify-center py-5">
          
            {/* Menu button */}
            <Pressable
              onPress={() => setMenuOpen(true)}
              accessibilityRole="button"
              accessibilityLabel="Open sports menu"
              className="absolute left-0 top-4 h-10 w-10 items-center justify-center rounded-xl border border-gray-200 bg-gray-50 dark:border-gray-800 dark:bg-gray-900"
            >
              <Menu
                size={20}
                color="#4F46E5"
              />
            </Pressable>
          
            {/* Search */}
            {showSearch && (
              <Pressable
                onPress={() => push("/sports/search")}
                accessibilityRole="button"
                accessibilityLabel="Search sports"
                className="absolute right-0 top-4 h-10 w-10 items-center justify-center rounded-xl border border-gray-200 bg-gray-50 dark:border-gray-800 dark:bg-gray-900"
              >
                <Search
                  size={17}
                  color="#6B7280"
                />
              </Pressable>
            )}
          
            {/* Center content */}
            <View className="mt-2 items-center">
          
              {/* Logo */}
              <AppLink
                href="/sports"
                className="h-14 w-14 items-center justify-center overflow-hidden rounded-2xl bg-indigo-600"
              >
                <Image
                  source={tribe2}
                  accessibilityLabel="Tribe Sports"
                  resizeMode="cover"
                  className="h-full w-full"
                />
              </AppLink>
          
              {/* Title */}
              <Text
                numberOfLines={1}
                className="mt-3 text-xl font-extrabold tracking-tight text-gray-900 dark:text-white"
              >
                {title}
              </Text>
          
              {/* Subtitle */}
              <Text
                numberOfLines={2}
                className="mt-1 max-w-[280px] text-center text-xs leading-5 text-gray-500 dark:text-gray-400"
              >
                {subtitle}
              </Text>
          
            </View>
          </View>

          {/* Navigation */}
          {showNavigation && <SportsMobileNav />}
        </View>
      </View>

      {/* Drawer */}
      {menuOpen && (
        <View className="absolute inset-0 z-50 flex-row">
      
          {/* Sidebar drawer — LEFT */}
          <View className="h-full w-[82%] max-w-[340px] bg-gray-50 dark:bg-gray-950">
      
            {/* Drawer header */}
            <View className="flex-row items-center gap-3 border-b border-gray-200 bg-white px-4 py-4 dark:border-gray-800 dark:bg-gray-900">
      
              {/* Close button — LEFT */}
              <Pressable
                onPress={() => setMenuOpen(false)}
                accessibilityRole="button"
                accessibilityLabel="Close sports menu"
                className="h-10 w-10 items-center justify-center rounded-xl bg-gray-100 dark:bg-gray-800"
              >
                <X
                  size={20}
                  color="#6B7280"
                />
              </Pressable>
      
              {/* Title */}
              <View className="flex-1">
                <Text className="text-lg font-extrabold text-gray-900 dark:text-white">
                  Sports
                </Text>
      
                <Text className="mt-0.5 text-xs text-gray-500 dark:text-gray-400">
                  Explore sports
                </Text>
              </View>
      
            </View>
      
            {/* Sidebar */}
            <ScrollView
              showsVerticalScrollIndicator={false}
              contentContainerClassName="p-4 pb-10"
            >
              <SportsSidebar />
            </ScrollView>
      
          </View>
      
          {/* Backdrop — RIGHT */}
          <Pressable
            onPress={() => setMenuOpen(false)}
            className="flex-1 bg-black/40"
          />
      
        </View>
      )}
    </>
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