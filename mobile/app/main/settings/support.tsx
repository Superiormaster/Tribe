import {
  ScrollView,
  Text,
  View,
} from "react-native";

import SupportForm from "@/components/support/SupportForm";
import MySupportRequests from "@/components/support/MySupportRequests";

export default function SupportPage() {
  return (
    <ScrollView
      className="flex-1 mb-10 bg-white dark:bg-gray-900"
      contentContainerClassName="px-4 pt-8 pb-10"
      keyboardShouldPersistTaps="handled"
      showsVerticalScrollIndicator={false}
    >
      <View className="w-full max-w-2xl self-center">
        <View className="mb-6">
          <Text className="text-2xl font-bold text-gray-700 dark:text-white">
            Support
          </Text>

          <Text className="mt-1 text-gray-500">
            Contact the Tribe team for account,
            community or special requests.
          </Text>
        </View>

        <SupportForm />

        <View className="mt-6">
          <MySupportRequests />
        </View>
      </View>
    </ScrollView>
  );
}