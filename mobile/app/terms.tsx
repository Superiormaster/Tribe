// TermsPage.tsx

import React from "react";
import {
  ScrollView,
  Text,
  View,
} from "react-native";

export default function TermsPage() {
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
            Terms & Conditions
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
              Welcome to <Text className="font-bold">Tribe</Text>. These Terms
              & Conditions govern your access to and use of the Tribe platform.
              By creating an account or using our services, you agree to be
              bound by these terms. If you do not agree, please do not use
              Tribe.
            </Text>
          </View>

          <View>
            <Text className="mb-3 text-xl font-semibold text-gray-900 dark:text-white">
              1. Eligibility
            </Text>

            <Text className="text-sm leading-7 text-gray-700 dark:text-gray-300">
              You must meet the minimum age required by applicable law to use
              Tribe. By using the platform, you confirm that you have the legal
              capacity to accept these Terms.
            </Text>
          </View>

          <View>
            <Text className="mb-3 text-xl font-semibold text-gray-900 dark:text-white">
              2. Your Account
            </Text>

            <Text className="text-sm leading-7 text-gray-700 dark:text-gray-300">
              You are responsible for maintaining the security of your account,
              password, and any activity that occurs under your account. Please
              notify us immediately if you believe your account has been
              accessed without authorization.
            </Text>
          </View>

          <View>
            <Text className="mb-3 text-xl font-semibold text-gray-900 dark:text-white">
              3. User Content
            </Text>

            <Text className="text-sm leading-7 text-gray-700 dark:text-gray-300">
              You retain ownership of the content you post on Tribe. By
              uploading content, you grant Tribe a limited license to display,
              store, and distribute that content solely for operating and
              improving the platform.
            </Text>

            <Text className="mt-3 text-sm leading-7 text-gray-700 dark:text-gray-300">
              You are solely responsible for the content you publish and must
              ensure it does not violate any laws or the rights of others.
            </Text>
          </View>

          <View>
            <Text className="mb-3 text-xl font-semibold text-gray-900 dark:text-white">
              4. Acceptable Use
            </Text>

            <Text className="text-sm leading-7 text-gray-700 dark:text-gray-300">
              You agree not to:
            </Text>

            <View className="mt-3 gap-2 pl-6">
              <BulletItem text="Post illegal or harmful content." />
              <BulletItem text="Harass, threaten, or abuse other users." />
              <BulletItem text="Share spam, scams, or misleading information." />
              <BulletItem text="Upload malicious software or harmful code." />
              <BulletItem text="Impersonate another person or organization." />
              <BulletItem text="Attempt to gain unauthorized access to Tribe's systems." />
            </View>
          </View>

          <View>
            <Text className="mb-3 text-xl font-semibold text-gray-900 dark:text-white">
              5. Communities and Messages
            </Text>

            <Text className="text-sm leading-7 text-gray-700 dark:text-gray-300">
              Tribe provides communities, private messaging, and other social
              features. Users are responsible for their interactions and should
              communicate respectfully. We may moderate or remove content that
              violates these Terms or our community guidelines.
            </Text>
          </View>

          <View>
            <Text className="mb-3 text-xl font-semibold text-gray-900 dark:text-white">
              6. Intellectual Property
            </Text>

            <Text className="text-sm leading-7 text-gray-700 dark:text-gray-300">
              The Tribe platform, including its design, branding, software, and
              original content, is protected by intellectual property laws.
              Unless otherwise permitted, you may not copy, modify, or
              distribute any part of the platform without permission.
            </Text>
          </View>

          <View>
            <Text className="mb-3 text-xl font-semibold text-gray-900 dark:text-white">
              7. Account Suspension and Termination
            </Text>

            <Text className="text-sm leading-7 text-gray-700 dark:text-gray-300">
              We reserve the right to suspend or permanently terminate accounts
              that violate these Terms, engage in abusive behavior, or threaten
              the safety and security of the platform or its users.
            </Text>
          </View>

          <View>
            <Text className="mb-3 text-xl font-semibold text-gray-900 dark:text-white">
              8. Disclaimer
            </Text>

            <Text className="text-sm leading-7 text-gray-700 dark:text-gray-300">
              Tribe is provided on an "as is" and "as available" basis. While
              we strive to provide a reliable service, we cannot guarantee that
              the platform will always be uninterrupted, secure, or error-free.
            </Text>
          </View>

          <View>
            <Text className="mb-3 text-xl font-semibold text-gray-900 dark:text-white">
              9. Limitation of Liability
            </Text>

            <Text className="text-sm leading-7 text-gray-700 dark:text-gray-300">
              To the fullest extent permitted by law, Tribe and its operators
              shall not be liable for indirect, incidental, or consequential
              damages arising from your use of the platform.
            </Text>
          </View>

          <View>
            <Text className="mb-3 text-xl font-semibold text-gray-900 dark:text-white">
              10. Changes to These Terms
            </Text>

            <Text className="text-sm leading-7 text-gray-700 dark:text-gray-300">
              We may update these Terms & Conditions from time to time. When we
              do, we will update the "Last updated" date on this page.
              Continued use of Tribe after changes become effective constitutes
              acceptance of the revised Terms.
            </Text>
          </View>

          <View>
            <Text className="mb-3 text-xl font-semibold text-gray-900 dark:text-white">
              11. Contact Us
            </Text>

            <Text className="text-sm leading-7 text-gray-700 dark:text-gray-300">
              If you have any questions about these Terms & Conditions, please
              contact the Tribe support team through the app or our official
              support email.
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