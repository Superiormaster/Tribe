import React, {
  useEffect,
  useState,
} from "react";
import {
  Image,
  Modal,
  Pressable,
  Text,
  View,
} from "react-native";
import {
  CheckCircle,
} from "lucide-react-native";

import {
  getAccounts,
  type SavedAccount,
  getActiveAccount,
} from "@/utils/accounts";
import { switchAccount } from "@/lib/switchAccount";
import { normalizeImageUri } from "@/utils/normalizeImageUri";

interface AccountSwitcherModalProps {
  open: boolean;
  onClose: () => void;
  onSwitch?: (account: SavedAccount) => void;
}

export default function AccountSwitcherModal({
  open,
  onClose,
  onSwitch,
}: AccountSwitcherModalProps) {
  const [accounts, setAccounts] = useState<SavedAccount[]>([]);
  const [switchingEmail, setSwitchingEmail] = useState<string | null>(null);
  const [activeAccount, setActiveAccount] =
    useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
  
    let cancelled = false;
  
    const loadAccounts = async () => {
      try {
        const [savedAccounts, activeEmail] = await Promise.all([
          getAccounts(),
          getActiveAccount(),
        ]);
  
        if (cancelled) return;
  
        setAccounts(
          Array.isArray(savedAccounts) ? savedAccounts : []
        );
  
        setActiveAccount(activeEmail);
      } catch (error) {
        console.error(
          "Failed to load saved accounts:",
          error
        );
  
        if (!cancelled) {
          setAccounts([]);
          setActiveAccount(null);
        }
      }
    };
  
    loadAccounts();
  
    return () => {
      cancelled = true;
    };
  }, [open]);

  const handleSwitch = async (account: SavedAccount) => {
    if (switchingEmail) return;
  
    if (activeAccount === account.email) {
      onClose();
      return;
    }
  
    setSwitchingEmail(account.email);
  
    try {
      await switchAccount(account.email);
  
      setActiveAccount(account.email);
  
      onSwitch?.(account);
  
      onClose();
    } catch (error) {
      console.error("Failed to switch account:", error);
    } finally {
      setSwitchingEmail(null);
    }
  };

  return (
    <Modal
      visible={open}
      transparent
      animationType="slide"
      onRequestClose={onClose}
      statusBarTranslucent
    >
      <View className="flex-1 justify-end">
        {/* Backdrop */}
        <Pressable
          onPress={onClose}
          className="
            absolute
            inset-0
            bg-black/50
          "
        />

        {/* Bottom Sheet */}
        <View className="
          bg-white
          dark:bg-gray-900
          rounded-t-3xl
          px-4
          pt-4
          pb-8
        ">
          {/* Handle */}
          <View className="
            self-center
            w-10
            h-1
            rounded-full
            bg-gray-300
            dark:bg-gray-700
            mb-4
          " />

          <Text className="
            text-gray-700
            dark:text-gray-300
            text-center
            font-bold
            text-lg
            mb-4
          ">
            Switch Account
          </Text>

          <View className="gap-3">
            {(Array.isArray(accounts) ? accounts : []).map((account) => {
              const isActive =
                activeAccount === account.email;

              return (
                <Pressable
                  key={account.email}
                  onPress={() =>
                    handleSwitch(account)
                  }
                  disabled={isActive}
                  android_ripple={{
                    color:
                      "rgba(79, 70, 229, 0.08)",
                  }}
                  className="
                    flex-row
                    items-center
                    gap-3
                    p-3
                    rounded-xl
                    bg-gray-100
                    dark:bg-gray-800
                  "
                >
                  <AvatarMorph
                    src={account.avatar}
                  />

                  <View className="flex-1">
                    <Text className="
                      text-gray-600
                      dark:text-gray-400
                      font-semibold
                    ">
                      {account.username}
                    </Text>

                    <Text className="
                      text-xs
                      text-gray-500
                      dark:text-gray-500
                      mt-0.5
                    ">
                      {account.email}
                    </Text>
                  </View>

                  {isActive && (
                    <CheckCircle
                      size={21}
                      color="#22c55e"
                      fill="#22c55e"
                    />
                  )}
                </Pressable>
              );
            })}

            {accounts.length === 0 && (
              <View className="items-center py-6">
                <Text className="
                  text-gray-500
                  dark:text-gray-400
                ">
                  No saved accounts
                </Text>
              </View>
            )}
          </View>
        </View>
      </View>
    </Modal>
  );
}

function AvatarMorph({
  src,
}: {
  src?: string | unknown;
}) {
  const imageUri = normalizeImageUri(src);

  if (imageUri) {
    return (
      <Image
        source={{ uri: imageUri }}
        className="w-10 h-10 rounded-full"
        resizeMode="cover"
      />
    );
  }

  return (
    <View className="
      w-10
      h-10
      rounded-full
      bg-gray-300
      dark:bg-gray-700
      items-center
      justify-center
    ">
      <Text className="
        text-gray-700
        dark:text-gray-200
        font-bold
      ">
        ??
      </Text>
    </View>
  );
}