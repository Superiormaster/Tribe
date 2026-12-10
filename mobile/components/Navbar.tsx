import {
useContext,
useState,
} from "react";

import {
Image,
Pressable,
Text,
View,
StatusBar,
} from "react-native";
import { normalizeImageUri } from "@/utils/normalizeImageUri";

import {
Bell,
Home,
Menu,
MessageSquare,
X,
} from "lucide-react-native";

import { usePathname } from "expo-router";
import { useColorScheme } from "nativewind";

import AppLink from "@/components/AppLink";
import { tribe2 } from "@/assets";

import { useNetwork } from "@/components/networkConnection/NetworkContext";
import { UserContext } from "@/components/UserContext";
import { NotificationContext } from "@/components/NotificationContext";
import Sidebar from "./Sidebar";
import { apiRequest } from "@/utils/api";

export default function Navbar() {
const pathname = usePathname();

const [menuOpen, setMenuOpen] = useState(false);

const { colorScheme } = useColorScheme();

const isDark = colorScheme === "dark";

const iconColor = isDark ? "#FFFFFF" : "#374151";
const mutedColor = isDark ? "#D1D5DB" : "#6B7280";

const { user } = useContext(UserContext) || {};

const { count, setCount } =
useContext(NotificationContext) || {};

const { latency } = useNetwork();

const profileActive = pathname.startsWith("/main/profile");

const navItems = [
{
name: "Home",
path: "/main/home",
icon: Home,
},
{
name: "Notification",
path: "/main/notification",
icon: Bell,
},
{
name: "Messages",
path: "/main/messages",
icon: MessageSquare,
},
];

const mobileNavItems = [
{
name: "Notification",
path: "/main/notification",
icon: Bell,
},
];

const handleNotificationPress = async () => {
setCount?.(0);

try {
  await apiRequest(
    "api/notifications/read-all/",
    {
      method: "POST",
    }
  );
} catch (error) {
  console.error(error);
}

};

const renderNotificationBadge = () => {
const unreadCount = Number(count || 0);

if (unreadCount <= 0) return null;

return (
  <View className="absolute -right-1 -top-1 z-10 min-w-[18px] h-[18px] items-center justify-center rounded-full border-2 border-white bg-red-500 px-1 dark:border-gray-900">
    <Text className="text-[9px] font-bold text-white">
      {unreadCount > 9 ? "9+" : unreadCount}
    </Text>
  </View>
);

};

const renderProfile = (
  size: number,
  showLabel = true
) => {
  if (!user) {
    return (
      <View
        className={`items-center justify-center rounded-full bg-gray-200 dark:bg-gray-700 ${
          size === 40 ? "h-10 w-10" : "h-6 w-6"
        }`}
      />
    );
  }

  const avatarUri = normalizeImageUri(user.avatar);

  const initials =
    user.email?.slice(0, 2).toUpperCase() || "??";

  return (
    <View className="items-center">
      <View
        className={`overflow-hidden rounded-full border-2 ${
          profileActive
            ? "border-indigo-600"
            : "border-gray-400 dark:border-white"
        }`}
        style={{
          width: size,
          height: size,
        }}
      >
        {avatarUri ? (
          <Image
            source={{ uri: avatarUri }}
            className="h-full w-full"
            resizeMode="cover"
          />
        ) : (
          <View className="h-full w-full items-center justify-center bg-gray-400">
            <Text className="text-xs font-semibold text-white">
              {initials}
            </Text>
          </View>
        )}
      </View>

      {showLabel && (
        <Text
          className={`mt-1 text-xs ${
            profileActive
              ? "text-indigo-600"
              : "text-gray-500 dark:text-gray-400"
          }`}
        >
          Profile
        </Text>
      )}
    </View>
  );
};

return (
<>
<StatusBar
barStyle={isDark ? "light-content" : "dark-content"}
backgroundColor={isDark ? "#111827" : "#FFFFFF"}
/>

  {/* NAVBAR */}

  <View
    className="absolute left-0 right-0 top-0 z-40 h-20 flex-row items-center justify-between border-b border-gray-200 mt-10 bg-white px-3 shadow-md dark:border-gray-800 dark:bg-gray-900"
    style={{
      paddingTop: 4,
    }}
  >
    {/* MENU BUTTON */}

    <Pressable
      onPress={() => setMenuOpen(true)}
      className="h-11 w-11 items-center justify-center rounded-xl active:bg-gray-100 dark:active:bg-gray-800"
      hitSlop={8}
    >
      <Menu
        size={26}
        color={iconColor}
        strokeWidth={2.2}
      />
    </Pressable>

    {/* LOGO */}

    <View className="h-14 w-24 items-center justify-center">
      <Image
        source={tribe2}
        style={{
          width: 96,
          height: 56,
        }}
        resizeMode="contain"
      />
    </View>

    {/* DESKTOP NAVIGATION */}

    <View className="hidden flex-row items-center gap-3">
      {navItems.map(
        ({ name, path, icon: Icon }) => {
          const active = pathname === path;

          return (
            <AppLink
              key={name}
              href={path}
              className="relative items-center rounded-lg p-2"
              onPress={
                name === "Notification"
                  ? handleNotificationPress
                  : undefined
              }
            >
              <Icon
                size={22}
                color={
                  active ? "#4f46e5" : mutedColor
                }
              />

              {name === "Notification" &&
                renderNotificationBadge()}

              <Text
                className={`mt-1 text-[10px] ${
                  active
                    ? "text-indigo-600"
                    : "text-gray-500 dark:text-gray-300"
                }`}
              >
                {name}
              </Text>
            </AppLink>
          );
        }
      )}

      {user ? (
        <AppLink
          href={`/main/profile/${user.username}`}
          className="items-center"
        >
          {renderProfile(24, true)}
        </AppLink>
      ) : (
        renderProfile(24, false)
      )}

      <View className="rounded-lg bg-green-50 px-3 py-2 dark:bg-green-900/20">
        <Text className="text-sm text-gray-700 dark:text-gray-200">
          🟢 {Math.round(latency ?? 0)} ms
        </Text>
      </View>
    </View>

    {/* MOBILE NAVIGATION */}

    <View className="flex-row items-center gap-3">
      {mobileNavItems.map(
        ({ name, path, icon: Icon }) => {
          const active = pathname === path;

          return (
            <AppLink
              key={name}
              href={path}
              onPress={handleNotificationPress}
              className="relative h-11 w-11 items-center justify-center rounded-full bg-gray-100 shadow-sm dark:bg-gray-800"
            >
              <Icon
                size={23}
                color={
                  active ? "#4f46e5" : iconColor
                }
                strokeWidth={2}
              />

              {renderNotificationBadge()}
            </AppLink>
          );
        }
      )}

      {/* PROFILE */}

      {user ? (
        <AppLink
          href={`/main/profile/${user.username}`}
        >
          {renderProfile(40, false)}
        </AppLink>
      ) : (
        renderProfile(40, false)
      )}
    </View>
  </View>

  {/* SIDEBAR DRAWER */}

  {menuOpen && (
    <View className="absolute inset-0 z-50 flex-1">

      {/* BACKDROP */}

      <Pressable
        onPress={() => setMenuOpen(false)}
        className="absolute inset-0 bg-black/50"
      />

      {/* DRAWER */}

      <View className="absolute bottom-0 left-0 top-0 w-[288px] bg-white shadow-xl dark:bg-gray-900">

        {/* CLOSE BUTTON */}

        <View className="absolute right-2 top-3 z-20">
          <Pressable
            onPress={() => setMenuOpen(false)}
            className="rounded-full bg-gray-100 p-2 dark:bg-gray-800"
          >
            <X
              size={23}
              color={iconColor}
            />
          </Pressable>
        </View>

        <Sidebar
          closeMenu={() => setMenuOpen(false)}
        />

      </View>
    </View>
  )}
</>

);
}