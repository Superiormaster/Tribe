import { useEffect, useState } from "react";
import {
  ActivityIndicator,
  Modal,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
} from "react-native";

import {
  Bell,
  Flag,
  LifeBuoy,
  MessageSquareWarning,
  Moon,
  Shield,
  X,
} from "lucide-react-native";

import SettingsItem from "@/components/settings/SettingsItem";
import SettingsCard from "@/components/settings/SettingsCard";
import { useAccountSwitcher } from "@/components/AccountSwitcherContext";

import {
  getAccounts,
  getActiveAccount,
} from "@/utils/accounts";

import {
  getNotificationPreferences,
  updateNotificationPreferences,
} from "@/utils/notifications/notificationPreferences";

import type {
  NotificationPreferences,
} from "@/utils/notifications/notificationTypes";

export default function SettingsPage() {
  console.log("SETTINGS PAGE MOUNTED");

  const { openSwitcher } = useAccountSwitcher();

  const [currentAccount, setCurrentAccount] =
    useState<any>(null);

  const [
    notificationPreferences,
    setNotificationPreferences,
  ] = useState<NotificationPreferences | null>(null);

  const [quietHoursModal, setQuietHoursModal] =
    useState(false);

  const [quietHoursStart, setQuietHoursStart] =
    useState("22:00");

  const [quietHoursEnd, setQuietHoursEnd] =
    useState("07:00");

  const [savingQuietHours, setSavingQuietHours] =
    useState(false);

  // -----------------------------------------
  // ACCOUNT
  // -----------------------------------------
  
  useEffect(() => {
    let mounted = true;
  
    const loadAccount = async () => {
      try {
        const [accounts, activeEmail] = await Promise.all([
          getAccounts(),
          getActiveAccount(),
        ]);
  
        if (!mounted) return;
  
        const active =
          accounts.find(
            (account) => account.email === activeEmail
          ) || accounts[0] || null;
  
        setCurrentAccount(active);
  
        console.log("[SETTINGS] Active account:", active);
      } catch (error) {
        console.error(
          "[SETTINGS] Failed to load account:",
          error
        );
  
        if (mounted) {
          setCurrentAccount(null);
        }
      }
    };
  
    loadAccount();
  
    return () => {
      mounted = false;
    };
  }, []);

  // -----------------------------------------
  // NOTIFICATION PREFERENCES
  // -----------------------------------------

  useEffect(() => {
    console.log("Loading notification preferences...");
  
    let mounted = true;
  
    getNotificationPreferences()
      .then((data) => {
        console.log("Notification preferences:", data);
  
        if (!mounted) return;
  
        setNotificationPreferences(data);
  
        setQuietHoursStart(
          data.quiet_hours_start || "22:00"
        );
  
        setQuietHoursEnd(
          data.quiet_hours_end || "07:00"
        );
      })
      .catch((error) => {
        console.error(
          "Failed to load notification preferences:",
          error
        );
      });
  
    return () => {
      mounted = false;
    };
  }, []);

  // -----------------------------------------
  // NOTIFICATIONS TOGGLE
  // -----------------------------------------

  const handleNotificationsToggle = async (
    value: boolean
  ) => {
    if (!notificationPreferences) return;

    const previous =
      notificationPreferences;

    setNotificationPreferences({
      ...previous,
      push_enabled: value,
    });

    try {
      const updated =
        await updateNotificationPreferences({
          push_enabled: value,
        });

      setNotificationPreferences(updated);
    } catch (error) {
      console.error(
        "Failed to update notification preference:",
        error
      );

      setNotificationPreferences(previous);
    }
  };

  // -----------------------------------------
  // QUIET HOURS TOGGLE
  // -----------------------------------------

  const handleQuietHoursToggle = async (
    value: boolean
  ) => {
    if (!notificationPreferences) return;

    const previous =
      notificationPreferences;

    setNotificationPreferences({
      ...previous,
      quiet_hours_enabled: value,
    });

    try {
      const updated =
        await updateNotificationPreferences({
          quiet_hours_enabled: value,
        });

      setNotificationPreferences(updated);

      if (value) {
        setQuietHoursStart(
          updated.quiet_hours_start ||
            "22:00"
        );

        setQuietHoursEnd(
          updated.quiet_hours_end ||
            "07:00"
        );

        setQuietHoursModal(true);
      }
    } catch (error) {
      console.error(
        "Failed to update quiet hours:",
        error
      );

      setNotificationPreferences(previous);
    }
  };

  // -----------------------------------------
  // SAVE QUIET HOURS
  // -----------------------------------------

  const saveQuietHours = async () => {
    if (!notificationPreferences) return;

    setSavingQuietHours(true);

    try {
      const updated =
        await updateNotificationPreferences({
          quiet_hours_start:
            quietHoursStart,

          quiet_hours_end:
            quietHoursEnd,
        });

      setNotificationPreferences(updated);
      setQuietHoursModal(false);
    } catch (error) {
      console.error(
        "Failed to save quiet hours:",
        error
      );
    } finally {
      setSavingQuietHours(false);
    }
  };

  // -----------------------------------------
  // FORMAT TIME
  // -----------------------------------------

  const formatTime = (time: string) => {
    if (!time) return "";

    const [hours, minutes] =
      time.split(":").map(Number);

    const date = new Date();

    date.setHours(hours);
    date.setMinutes(minutes);

    return date.toLocaleTimeString([], {
      hour: "numeric",
      minute: "2-digit",
    });
  };

  // -----------------------------------------
  // TIME INPUT
  // -----------------------------------------

  const normalizeTime = (value: string) => {
    const cleaned = value.replace(
      /[^0-9:]/g,
      ""
    );

    if (cleaned.length === 2 && !cleaned.includes(":")) {
      return `${cleaned}:`;
    }

    if (cleaned.length > 5) {
      return cleaned.slice(0, 5);
    }

    return cleaned;
  };

  return (
    <View className="flex-1 bg-white dark:bg-gray-900">
      <ScrollView
        className="flex-1"
        contentContainerStyle={{
          paddingTop: 20,
          paddingBottom: 40,
        }}
        showsVerticalScrollIndicator={false}
      >
        {/* HEADER */}

        <View className="border-b border-gray-200 bg-white px-4 py-4 dark:border-gray-800 dark:bg-gray-900">
          <Text className="text-2xl font-bold text-gray-700 dark:text-gray-300">
            Settings & Privacy
          </Text>
        </View>

        <View className="space-y-8 p-4">
          {/* ACCOUNT */}

          <View>
            <Text className="text-2xl font-bold text-gray-700 dark:text-gray-300">
              Account
            </Text>

            <Text className="mt-1 text-gray-500">
              Update your info to keep your
              account secure.
            </Text>

            <View className="my-4">
              <SettingsCard
                avatar={currentAccount?.avatar}
                title={
                  currentAccount?.username ||
                  "Current Account"
                }
                description={
                  currentAccount?.email
                }
                buttonText="Switch Account"
                onClick={openSwitcher}
              />
            </View>
          </View>

          {/* PREFERENCES */}

          <View>
            <Text className="text-2xl font-bold text-gray-700 dark:text-gray-300">
              Preferences
            </Text>

            <Text className="mt-1 text-gray-500">
              Customise your experience on Tribe.
            </Text>

            <View className="mt-4">
              {/* NOTIFICATIONS */}

              <SettingsItem
                icon={
                  <Bell
                    size={21}
                    color="#6b7280"
                  />
                }
                title="Allow Notifications"
                description="Receive push notifications"
                type="toggle"
                value={
                  notificationPreferences
                    ?.push_enabled ?? true
                }
                onToggle={
                  handleNotificationsToggle
                }
              />

              {/* QUIET HOURS */}

              <SettingsItem
                icon={
                  <Moon
                    size={21}
                    color="#6b7280"
                  />
                }
                title="Quiet Hours"
                description={
                  notificationPreferences
                    ?.quiet_hours_enabled
                    ? `${formatTime(
                        quietHoursStart
                      )} – ${formatTime(
                        quietHoursEnd
                      )}`
                    : "Notifications are allowed anytime"
                }
                type="toggle"
                value={
                  notificationPreferences
                    ?.quiet_hours_enabled ?? false
                }
                onToggle={
                  handleQuietHoursToggle
                }
                onClick={() => {
                  if (
                    notificationPreferences
                      ?.quiet_hours_enabled
                  ) {
                    setQuietHoursModal(true);
                  }
                }}
              />

              {/* FEEDBACK */}

              <SettingsItem
                icon={
                  <MessageSquareWarning
                    size={21}
                    color="#6b7280"
                  />
                }
                title="Feedback"
                href="/main/feedback/"
              />

              {/* REPORT */}

              <SettingsItem
                icon={
                  <Flag
                    size={21}
                    color="#6b7280"
                  />
                }
                title="Report"
                href="/main/settings/report/"
              />

              {/* SUPPORT */}

              <SettingsItem
                icon={
                  <LifeBuoy
                    size={21}
                    color="#6b7280"
                  />
                }
                title="Support"
                href="/main/settings/support/"
              />

              {/* PRIVACY */}

              <SettingsItem
                icon={
                  <Shield
                    size={21}
                    color="#6b7280"
                  />
                }
                title="Privacy"
                href="/main/privacy/"
              />
            </View>
          </View>
        </View>
      </ScrollView>

      {/* QUIET HOURS MODAL */}

      <Modal
        visible={quietHoursModal}
        transparent
        animationType="slide"
        onRequestClose={() =>
          setQuietHoursModal(false)
        }
      >
        <View className="flex-1 justify-end bg-black/50">
          <View className="rounded-t-3xl bg-white p-6 dark:bg-gray-900">
            {/* MODAL HEADER */}

            <View className="mb-6 flex-row items-center justify-between">
              <View className="flex-1 pr-4">
                <Text className="text-xl font-bold text-gray-900 dark:text-white">
                  Quiet Hours
                </Text>

                <Text className="mt-1 text-sm text-gray-500">
                  Choose when Tribe should pause
                  notifications.
                </Text>
              </View>

              <Pressable
                onPress={() =>
                  setQuietHoursModal(false)
                }
                className="rounded-full p-2 active:bg-gray-100 dark:active:bg-gray-800"
              >
                <X
                  size={20}
                  color="#6b7280"
                />
              </Pressable>
            </View>

            {/* START */}

            <View>
              <Text className="mb-2 text-sm font-medium text-gray-700 dark:text-gray-300">
                From
              </Text>

              <TextInput
                value={quietHoursStart}
                onChangeText={(value) =>
                  setQuietHoursStart(
                    normalizeTime(value)
                  )
                }
                placeholder="22:00"
                placeholderTextColor="#9ca3af"
                keyboardType="numbers-and-punctuation"
                maxLength={5}
                className="rounded-xl border border-gray-200 bg-gray-50 px-4 py-3 text-lg text-gray-900 dark:border-gray-700 dark:bg-gray-800 dark:text-white"
              />
            </View>

            {/* END */}

            <View className="mt-4">
              <Text className="mb-2 text-sm font-medium text-gray-700 dark:text-gray-300">
                Until
              </Text>

              <TextInput
                value={quietHoursEnd}
                onChangeText={(value) =>
                  setQuietHoursEnd(
                    normalizeTime(value)
                  )
                }
                placeholder="07:00"
                placeholderTextColor="#9ca3af"
                keyboardType="numbers-and-punctuation"
                maxLength={5}
                className="rounded-xl border border-gray-200 bg-gray-50 px-4 py-3 text-lg text-gray-900 dark:border-gray-700 dark:bg-gray-800 dark:text-white"
              />
            </View>

            <Text className="mt-2 text-xs text-gray-400">
              Use 24-hour format, for example 22:00
              or 07:00.
            </Text>

            {/* ACTIONS */}

            <View className="mt-6 flex-row gap-3">
              <Pressable
                onPress={() =>
                  setQuietHoursModal(false)
                }
                className="flex-1 rounded-xl border border-gray-200 px-4 py-3 active:bg-gray-50 dark:border-gray-700 dark:active:bg-gray-800"
              >
                <Text className="text-center font-semibold text-gray-700 dark:text-gray-300">
                  Cancel
                </Text>
              </Pressable>

              <Pressable
                disabled={savingQuietHours}
                onPress={saveQuietHours}
                className="flex-1 rounded-xl bg-indigo-600 px-4 py-3 active:opacity-80 disabled:opacity-50"
              >
                {savingQuietHours ? (
                  <View className="flex-row items-center justify-center">
                    <ActivityIndicator
                      size="small"
                      color="#ffffff"
                    />

                    <Text className="ml-2 font-semibold text-white">
                      Saving...
                    </Text>
                  </View>
                ) : (
                  <Text className="text-center font-semibold text-white">
                    Save
                  </Text>
                )}
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}