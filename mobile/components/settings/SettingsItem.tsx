import React, { useState } from "react";
import { Pressable, Text, View } from "react-native";
import { ChevronRight } from "lucide-react-native";
import AppLink from "@/components/AppLink";

interface SettingsItemProps {
  icon: React.ReactNode;
  title: string;
  description?: string;
  href?: string;

  // NEW
  type?: "link" | "toggle";
  value?: boolean;
  onClick?: () => void;
  onToggle?: (val: boolean) => void;
}

export default function SettingsItem({
  icon,
  title,
  description,
  href,
  type = "link",
  value = false,
  onToggle,
  onClick,
}: SettingsItemProps) {
  const [checked, setChecked] = useState(value);

  const handleToggle = () => {
    const newVal = !checked;
    setChecked(newVal);
    onToggle?.(newVal);
  };

  const content = (
    <Pressable
      onPress={type === "link" ? onClick : undefined}
      className="flex-row items-center justify-between py-4"
    >
      <View className="flex-1 flex-row items-center gap-4">
        <View className="items-center justify-center">
          {icon}
        </View>

        <View className="flex-1">
          <Text className="text-[16px] font-semibold text-gray-600 dark:text-gray-300">
            {title}
          </Text>

          {description && (
            <Text className="text-sm text-gray-700 dark:text-gray-400">
              {description}
            </Text>
          )}
        </View>
      </View>

      {/* RIGHT SIDE */}
      {type === "link" ? (
        <ChevronRight
          size={18}
          color="#374151"
        />
      ) : (
        <Pressable
          onPress={handleToggle}
          className={`h-6 w-11 rounded-full p-1 ${
            checked ? "bg-green-500" : "bg-gray-400"
          }`}
        >
          <View
            className={`h-4 w-4 rounded-full bg-white shadow-md ${
              checked ? "ml-5" : "ml-0"
            }`}
          />
        </Pressable>
      )}
    </Pressable>
  );

  if (href) {
    return <AppLink href={href}>{content}</AppLink>;
  }

  return content;
}