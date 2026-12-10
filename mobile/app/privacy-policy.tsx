// PrivacyPolicyPage.tsx

import React from "react";
import {
  ScrollView,
  Text,
  View,
} from "react-native";

export default function PrivacyPolicyPage() {
  return (
    <ScrollView
      className="flex-1 bg-white dark:bg-gray-900"
      contentContainerClassName="px-5 py-5"
      showsVerticalScrollIndicator={false}
    >
      <View className="w-full max-w-4xl self-center">
        {/* Header */}
        <View className="mt-12 mb-10">
          <Text className="text-4xl font-bold text-gray-900 dark:text-white">
            Privacy Policy
          </Text>

          <Text className="mt-2 text-sm text-gray-500 dark:text-gray-400">
            Last updated:{" "}
            <Text className="font-medium">
              August 2026
            </Text>
          </Text>
        </View>

        <View className="gap-8">
          <View>
            <Text className="text-sm leading-7 text-gray-700 dark:text-gray-300">
              Welcome to <Text className="font-bold">Tribe</Text>. We respect
              your privacy and are committed to protecting your personal
              information. This Privacy Policy explains what information we
              collect, how we use it, and the choices you have when using our
              platform.
            </Text>
          </View>

          <View>
            <Text className="mb-3 text-xl font-semibold text-gray-900 dark:text-white">
              1. Information We Collect
            </Text>

            <Text className="text-sm leading-7 text-gray-700 dark:text-gray-300">
              We may collect information you provide directly when creating an
              account or using Tribe, including:
            </Text>

            <View className="mt-3 gap-2 pl-6">
              <BulletItem text="Username and display name" />
              <BulletItem text="Email address" />
              <BulletItem text="Profile photo and bio" />
              <BulletItem text="Posts, comments, reactions, and messages" />
              <BulletItem text="Communities you create or join" />
              <BulletItem text="Media you upload such as images, videos, GIFs, and voice messages" />
            </View>

            <Text className="mt-4 text-sm leading-7 text-gray-700 dark:text-gray-300">
              We also collect technical information such as your device type,
              browser, IP address, approximate location, and usage statistics
              to help improve the platform.
            </Text>
          </View>

          <View>
            <Text className="mb-3 text-xl font-semibold text-gray-900 dark:text-white">
              2. How We Use Your Information
            </Text>

            <Text className="text-sm leading-7 text-gray-700 dark:text-gray-300">
              Your information is used to:
            </Text>

            <View className="mt-3 gap-2 pl-6">
              <BulletItem text="Create and manage your account." />
              <BulletItem text="Provide messaging, communities, and social features." />
              <BulletItem text="Personalize your experience." />
              <BulletItem text="Improve platform performance and reliability." />
              <BulletItem text="Detect spam, fraud, abuse, and security threats." />
              <BulletItem text="Respond to support requests." />
            </View>
          </View>

          <View>
            <Text className="mb-3 text-xl font-semibold text-gray-900 dark:text-white">
              3. Data Sharing
            </Text>

            <Text className="text-sm leading-7 text-gray-700 dark:text-gray-300">
              We do not sell your personal information.
            </Text>

            <Text className="mt-3 text-sm leading-7 text-gray-700 dark:text-gray-300">
              We may share information only with trusted service providers that
              help us operate Tribe, such as cloud hosting, media storage,
              email delivery, and security services. These providers only
              receive the information necessary to perform their services.
            </Text>

            <Text className="mt-3 text-sm leading-7 text-gray-700 dark:text-gray-300">
              We may also disclose information if required by law or to protect
              the safety, rights, and security of our users and platform.
            </Text>
          </View>

          <View>
            <Text className="mb-3 text-xl font-semibold text-gray-900 dark:text-white">
              4. Cookies and Local Storage
            </Text>

            <Text className="text-sm leading-7 text-gray-700 dark:text-gray-300">
              Tribe uses cookies and similar technologies, including local
              storage, to keep you signed in, remember your preferences,
              improve performance, and enhance your experience.
            </Text>
          </View>

          <View>
            <Text className="mb-3 text-xl font-semibold text-gray-900 dark:text-white">
              5. Data Security
            </Text>

            <Text className="text-sm leading-7 text-gray-700 dark:text-gray-300">
              We use reasonable administrative, technical, and organizational
              measures to protect your information from unauthorized access,
              loss, misuse, or disclosure. However, no online service can
              guarantee absolute security.
            </Text>
          </View>

          <View>
            <Text className="mb-3 text-xl font-semibold text-gray-900 dark:text-white">
              6. Your Rights
            </Text>

            <Text className="text-sm leading-7 text-gray-700 dark:text-gray-300">
              You can update your profile information, manage your account
              settings, or request account deletion where available. Depending
              on your location, you may also have additional privacy rights
              under applicable laws.
            </Text>
          </View>

          <View>
            <Text className="mb-3 text-xl font-semibold text-gray-900 dark:text-white">
              7. Children's Privacy
            </Text>

            <Text className="text-sm leading-7 text-gray-700 dark:text-gray-300">
              Tribe is not intended for children under the age required by
              applicable law. We do not knowingly collect personal information
              from children. If we become aware that such information has been
              collected, we will take appropriate steps to remove it.
            </Text>
          </View>

          <View>
            <Text className="mb-3 text-xl font-semibold text-gray-900 dark:text-white">
              8. Third-Party Services
            </Text>

            <Text className="text-sm leading-7 text-gray-700 dark:text-gray-300">
              Tribe may rely on trusted third-party providers for services such
              as cloud hosting, media storage, authentication, email delivery,
              analytics, and content delivery. These providers process data
              only as necessary to support the platform.
            </Text>
          </View>

          <View>
            <Text className="mb-3 text-xl font-semibold text-gray-900 dark:text-white">
              9. Changes to This Privacy Policy
            </Text>

            <Text className="text-sm leading-7 text-gray-700 dark:text-gray-300">
              We may update this Privacy Policy from time to time as Tribe
              evolves or legal requirements change. Any updates will be posted
              on this page, and the "Last updated" date will be revised
              accordingly.
            </Text>
          </View>

          <View>
            <Text className="mb-3 text-xl font-semibold text-gray-900 dark:text-white">
              10. Contact Us
            </Text>

            <Text className="text-sm leading-7 text-gray-700 dark:text-gray-300">
              If you have questions, concerns, or requests regarding this
              Privacy Policy or your personal information, please contact the
              Tribe support team through the app or our official support email.
            </Text>
          </View>
        </View>
      </View>
    </ScrollView>
  );
}

function BulletItem({
  text,
}: {
  text: string;
}) {
  return (
    <View className="flex-row items-start">
      <Text className="mr-3 text-sm leading-7 text-gray-700 dark:text-gray-300">
        {"•"}
      </Text>

      <Text className="flex-1 text-sm leading-7 text-gray-700 dark:text-gray-300">
        {text}
      </Text>
    </View>
  );
}