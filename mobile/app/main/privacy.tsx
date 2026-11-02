import {
  Eye,
  MapPin,
  BellOff,
  UserX,
  FileText,
  Shield,
  Lock,
} from "lucide-react-native";

import { ScrollView, Text, View } from "react-native";

import SettingsSection from "@/components/settings/SettingsSection";
import SettingsItem from "@/components/settings/SettingsItem";

export default function PrivacyPage() {
  return (
    <View className="flex-1 bg-gray-50 dark:bg-gray-950">
      <ScrollView
        className="flex-1"
        contentContainerStyle={{
          paddingTop: 80,
          paddingBottom: 40,
        }}
        showsVerticalScrollIndicator={false}
      >
        <View className="mx-auto w-full max-w-2xl px-4 py-6">
          {/* Header */}

          <View className="mb-8">
            <Text className="text-3xl font-bold text-gray-700 dark:text-gray-300">
              Privacy
            </Text>

            <Text className="mt-2 text-gray-500 dark:text-gray-400">
              Control who can view your profile, interact with
              you, and manage your personal data.
            </Text>
          </View>

          {/* Profile Privacy */}

          <SettingsSection
            title="Profile"
            description="Manage who can view your profile information."
          >
            <SettingsItem
              icon={<Eye size={20} color="#6b7280" />}
              title="Profile Visibility"
              description="Choose who can view your profile."
              href="/main/profile-visibility/"
            />
          </SettingsSection>

          {/* Interactions */}

          <View className="mt-8">
            <SettingsSection
              title="Interactions"
              description="Manage who can interact with you."
            >
              <SettingsItem
                icon={<BellOff size={20} color="#6b7280" />}
                title="Muted Accounts"
                description="View and manage muted users."
                href="/main/muted/"
              />

              <SettingsItem
                icon={<UserX size={20} color="#6b7280" />}
                title="Blocked Users"
                description="View and manage blocked users."
                href="/main/blocked/"
              />
            </SettingsSection>
          </View>

          {/* Security */}

          <View className="mt-8">
            <SettingsSection
              title="Security"
              description="Protect your account."
            >
              <SettingsItem
                icon={<Lock size={20} color="#6b7280" />}
                title="Password"
                description="Change your password."
                href="/main/settings/password"
              />
            </SettingsSection>
          </View>

          {/* Data & Permissions */}

          <View className="mt-8">
            <SettingsSection
              title="Legal & Data"
              description="Manage your account information and policies."
            >
              <SettingsItem
                icon={<Shield size={20} color="#6b7280" />}
                title="Privacy Policy"
                description="Learn how Tribe handles your data."
                href="/main/privacy-policy/"
              />

              <SettingsItem
                icon={<FileText size={20} color="#6b7280" />}
                title="Terms & Conditions"
                description="Read Tribe's terms of service."
                href="/main/terms/"
              />

              {/*
              <SettingsItem
                icon={<UserX size={20} color="#6b7280" />}
                title="Deactivate Account"
                description="Temporarily disable your account."
                href="/main/deactivate/"
              />
              */}
            </SettingsSection>
          </View>
        </View>
      </ScrollView>
    </View>
  );
}