import React from "react";
import { TextInput, View } from "react-native";
import { Search } from "lucide-react-native";

type Props = {
  value: string;
  onChange: (v: string) => void;
};

export default function SearchInput({
  value,
  onChange,
}: Props) {
  return (
    <View className="mt-6 w-full flex-row items-center rounded-xl bg-gray-200 px-3 dark:bg-gray-800">
      <Search
        size={18}
        color="#6b7280"
      />

      <TextInput
        value={value}
        onChangeText={onChange}
        placeholder="Search users, tribes, communities..."
        placeholderTextColor="#6b7280"
        className="flex-1 bg-transparent p-3 text-gray-800 dark:text-gray-300"
      />
    </View>
  );
}