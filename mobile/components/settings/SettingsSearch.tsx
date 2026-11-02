import React from "react";
import { TextInput, View } from "react-native";
import { Search } from "lucide-react-native";

interface SettingsSearchProps {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
}

export default function SettingsSearch({
  value,
  onChange,
  placeholder = "Search settings",
}: SettingsSearchProps) {
  return (
    <View className="px-4 pb-4">
      <View className="relative justify-center">
        <View className="absolute left-4 z-10">
          <Search
            size={18}
            color="#6b7280"
          />
        </View>

        <TextInput
          value={value}
          onChangeText={onChange}
          placeholder={placeholder}
          placeholderTextColor="#6b7280"
          className="
            w-full
            rounded-full
            bg-gray-100
            py-3
            pl-11
            pr-4
            text-sm
            text-gray-700
            dark:bg-gray-800
            dark:text-gray-300
          "
        />
      </View>
    </View>
  );
}