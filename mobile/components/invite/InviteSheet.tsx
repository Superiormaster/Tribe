import React, {
  useCallback,
  useEffect,
  useState,
} from "react";

import {
  ActivityIndicator,
  Alert,
  Linking,
  Pressable,
  Text,
  View,
} from "react-native";

import { FontAwesome } from "@expo/vector-icons";
import * as Clipboard from "expo-clipboard";

import BottomSheet from "@/components/share/BottomSheet";

import {
  Copy,
  Share2,
  Send,
  MessageCircle,
  RefreshCw,
} from "lucide-react-native";

import { useInvite } from "@/lib/useInvite";

type Props = {
  open: boolean;
  onClose: () => void;
};

export default function InviteSheet({
  open,
  onClose,
}: Props) {
  const {
    inviteFriends,
    getInviteUrl,
  } = useInvite();

  const [url, setUrl] = useState("");
  const [loading, setLoading] = useState(false);

  // Load referral URL whenever the sheet opens.
  const loadInviteUrl = useCallback(async () => {
    try {
      setLoading(true);

      setUrl("");

      const inviteUrl = await getInviteUrl();

      setUrl(inviteUrl);
    } catch (error) {
      console.error(
        "Could not load your referral link:",
        error
      );

      setUrl("");

      Alert.alert(
        "Invitation unavailable",
        "Unable to load your invitation link. Please try again."
      );
    } finally {
      setLoading(false);
    }
  }, [getInviteUrl]);

  useEffect(() => {
    if (!open) return;

    let cancelled = false;

    async function load() {
      try {
        setLoading(true);
        setUrl("");

        const inviteUrl = await getInviteUrl();

        if (!cancelled) {
          setUrl(inviteUrl);
        }
      } catch (error) {
        console.error(
          "Could not load your referral link:",
          error
        );

        if (!cancelled) {
          setUrl("");

          Alert.alert(
            "Invitation unavailable",
            "Unable to load your invitation link. Please try again."
          );
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    load();

    return () => {
      cancelled = true;
    };
  }, [open, getInviteUrl]);

  const getShareText = () => `🚀 Tribe Is Finally Here!

Find your tribe, join communities, chat, watch reels and make new friends.

Join Tribe using my invitation link:
${url}`;

  // Prevent sharing before the referral URL loads.
  const canShare = Boolean(url) && !loading;

  // Copy invitation link.
  const copyLink = async () => {
    if (!canShare) return;

    try {
      await Clipboard.setStringAsync(url);

      Alert.alert(
        "Copied!",
        "Your invitation link has been copied."
      );

      onClose();
    } catch (error) {
      console.error("Copy invitation failed:", error);

      Alert.alert(
        "Copy failed",
        "Could not copy your invitation link."
      );
    }
  };

  // WhatsApp.
  const whatsapp = async () => {
    if (!canShare) return;

    const whatsappUrl =
      `https://wa.me/?text=${encodeURIComponent(
        getShareText()
      )}`;

    try {
      await Linking.openURL(whatsappUrl);

      onClose();
    } catch (error) {
      console.error("WhatsApp sharing failed:", error);

      Alert.alert(
        "WhatsApp",
        "WhatsApp could not be opened."
      );
    }
  };

  // Telegram.
  const telegram = async () => {
    if (!canShare) return;

    const telegramUrl =
      `https://t.me/share/url?url=${encodeURIComponent(
        url
      )}&text=${encodeURIComponent(
        "🚀 Tribe Is Finally Here!\n\nFind your tribe, join communities, chat, watch reels and make new friends."
      )}`;

    try {
      await Linking.openURL(telegramUrl);

      onClose();
    } catch (error) {
      console.error("Telegram sharing failed:", error);

      Alert.alert(
        "Telegram",
        "Telegram could not be opened."
      );
    }
  };

  // Facebook.
  const facebook = async () => {
    if (!canShare) return;

    const facebookUrl =
      `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(
        url
      )}`;

    try {
      await Linking.openURL(facebookUrl);

      onClose();
    } catch (error) {
      console.error("Facebook sharing failed:", error);

      Alert.alert(
        "Facebook",
        "Facebook could not be opened."
      );
    }
  };

  // X.
  const twitter = async () => {
    if (!canShare) return;

    const twitterUrl =
      `https://twitter.com/intent/tweet?text=${encodeURIComponent(
        getShareText()
      )}`;

    try {
      await Linking.openURL(twitterUrl);

      onClose();
    } catch (error) {
      console.error("X sharing failed:", error);

      Alert.alert(
        "X",
        "X could not be opened."
      );
    }
  };

  // Messenger.
  const messenger = async () => {
    if (!canShare) return;

    const messengerUrl =
      `fb-messenger://share?link=${encodeURIComponent(
        url
      )}`;

    try {
      await Linking.openURL(messengerUrl);

      onClose();
    } catch (error) {
      console.error("Messenger sharing failed:", error);

      Alert.alert(
        "Messenger",
        "Messenger could not be opened."
      );
    }
  };

  // Native Android/iOS share sheet.
  const nativeShare = async () => {
    if (!canShare) return;

    const success = await inviteFriends(url);

    if (success) {
      onClose();
    }
  };

  return (
    <BottomSheet
      open={open}
      onClose={onClose}
    >
      <View className="px-5 pb-8">
        <Text className="text-center text-lg font-semibold text-gray-700 dark:text-gray-200">
          Invite Friends
        </Text>

        {/* Loading */}
        {loading ? (
          <View className="mt-5 flex-row items-center justify-center gap-2">
            <ActivityIndicator
              size="small"
              color="#6366F1"
            />

            <Text className="text-sm text-gray-500 dark:text-gray-400">
              Preparing your invitation link...
            </Text>
          </View>
        ) : null}

        {/* Invitation URL */}
        {!loading && url ? (
          <View className="mt-5 rounded-xl border border-gray-200 bg-gray-100 p-3 dark:border-gray-700 dark:bg-zinc-800">
            <Text className="text-center text-xs text-gray-500 dark:text-gray-400">
              Your invitation link
            </Text>

            <Text className="mt-2 break-all text-center text-sm font-medium text-indigo-600 dark:text-indigo-400">
              {url}
            </Text>
          </View>
        ) : null}

        {/* Error */}
        {!loading && !url ? (
          <View className="mt-5 items-center rounded-xl bg-red-50 p-4 dark:bg-red-950/30">
            <Text className="text-center text-sm text-red-600 dark:text-red-400">
              Your invitation link could not be loaded.
            </Text>

            <Pressable
              onPress={loadInviteUrl}
              className="mt-3 flex-row items-center gap-2 rounded-lg bg-red-600 px-4 py-2.5"
            >
              <RefreshCw
                size={15}
                color="#FFFFFF"
              />

              <Text className="text-sm font-semibold text-white">
                Try again
              </Text>
            </Pressable>
          </View>
        ) : null}

        {/* Sharing options */}
        <View
          className={`mt-6 flex-row flex-wrap gap-y-6 ${
            !canShare ? "opacity-40" : ""
          }`}
        >
          {/* Copy Link */}
          <Item
            icon={
              <Copy
                size={22}
                color="#6b7280"
              />
            }
            label="Copy Link"
            disabled={!canShare}
            onPress={copyLink}
          />
          
          {/* WhatsApp */}
          <Item
            icon={
              <FontAwesome
                name="whatsapp"
                size={25}
                color="#25D366"
              />
            }
            label="WhatsApp"
            disabled={!canShare}
            onPress={whatsapp}
          />
          
          {/* Telegram */}
          <Item
            icon={
              <FontAwesome
                name="telegram"
                size={25}
                color="#229ED9"
              />
            }
            label="Telegram"
            disabled={!canShare}
            onPress={telegram}
          />
          
          {/* Facebook */}
          <Item
            icon={
              <FontAwesome
                name="facebook"
                size={25}
                color="#1877F2"
              />
            }
            label="Facebook"
            disabled={!canShare}
            onPress={facebook}
          />

          <Item
            icon={
              <Text className="text-xl font-bold text-gray-900 dark:text-white">
                𝕏
              </Text>
            }
            label="X"
            disabled={!canShare}
            onPress={twitter}
          />

          <Item
            icon={
              <MessageCircle
                size={22}
                color="#3b82f6"
              />
            }
            label="Messenger"
            disabled={!canShare}
            onPress={messenger}
          />

          <Item
            icon={
              <Share2
                size={22}
                color="#6b7280"
              />
            }
            label="More"
            disabled={!canShare}
            onPress={nativeShare}
          />
        </View>
      </View>
    </BottomSheet>
  );
}

interface ItemProps {
  icon: React.ReactNode;
  label: string;
  onPress: () => void;
  disabled?: boolean;
}

function Item({
  icon,
  label,
  onPress,
  disabled = false,
}: ItemProps) {
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityLabel={label}
      className="w-1/4 items-center gap-2"
    >
      <View className="h-14 w-14 items-center justify-center rounded-full bg-gray-100 dark:bg-zinc-800">
        {icon}
      </View>

      <Text className="text-center text-xs text-gray-700 dark:text-gray-200">
        {label}
      </Text>
    </Pressable>
  );
}