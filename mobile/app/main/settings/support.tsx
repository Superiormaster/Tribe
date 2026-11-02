import SupportForm from "@/components/support/SupportForm";
import MySupportRequests from "@/components/support/MySupportRequests";

export default function SupportPage() {
  return (
    <View className="flex-1 bg-white dark:bg-gray-950">
      <View className="w-full max-w-2xl self-center px-4 pt-20">
        <View className="space-y-6">
          <View>
            <Text className="text-2xl font-bold text-gray-700 dark:text-white">
              Support
            </Text>

            <Text className="mt-1 text-gray-500">
              Contact the Tribe team for account,
              community or special requests.
            </Text>
          </View>

          <SupportForm />

          <MySupportRequests />
        </View>
      </View>
    </View>
  );
}