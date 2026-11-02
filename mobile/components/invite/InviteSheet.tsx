import React from "react";
import {
  Alert,
  Linking,
  Pressable,
  Share,
  Text,
  View,
} from "react-native";
import * as Clipboard from "expo-clipboard";

import BottomSheet from "@/components/share/BottomSheet";
import {
  Copy,
  Share2,
  Send,
  MessageCircle,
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
  const { inviteFriends } = useInvite();

  const url = "https://tribe-app.app";

  const text = `🚀 Tribe Is Finally Here!

Find your tribe, join communities, chat, watch reels and make new friends.

Download now:
${url}`;

  const copyLink = async () => {
    await Clipboard.setStringAsync(url);

    Alert.alert("Copied", "Link copied");

    onClose();
  };

  const whatsapp = async () => {
    const whatsappUrl = `https://wa.me/?text=${encodeURIComponent(
      text
    )}`;

    try {
      await Linking.openURL(whatsappUrl);
      onClose();
    } catch {
      Alert.alert(
        "WhatsApp",
        "WhatsApp could not be opened."
      );
    }
  };

  const telegram = async () => {
    const telegramUrl = `https://t.me/share/url?url=${encodeURIComponent(
      url
    )}&text=${encodeURIComponent(text)}`;

    try {
      await Linking.openURL(telegramUrl);
      onClose();
    } catch {
      Alert.alert(
        "Telegram",
        "Telegram could not be opened."
      );
    }
  };

  const facebook = async () => {
    const facebookUrl = `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(
      url
    )}`;

    try {
      await Linking.openURL(facebookUrl);
      onClose();
    } catch {
      Alert.alert(
        "Facebook",
        "Facebook could not be opened."
      );
    }
  };

  const twitter = async () => {
    const twitterUrl = `https://twitter.com/intent/tweet?text=${encodeURIComponent(
      text
    )}`;

    try {
      await Linking.openURL(twitterUrl);
      onClose();
    } catch {
      Alert.alert(
        "X",
        "X could not be opened."
      );
    }
  };

  const messenger = async () => {
    const messengerUrl = `fb-messenger://share?link=${encodeURIComponent(
      url
    )}`;

    try {
      await Linking.openURL(messengerUrl);
      onClose();
    } catch {
      Alert.alert(
        "Messenger",
        "Messenger could not be opened."
      );
    }
  };

  const nativeShare = async () => {
    try {
      await inviteFriends();
    } catch (error) {
      console.error("Invite share failed:", error);

      try {
        await Share.share({
          message: text,
          url,
        });
      } catch (shareError) {
        console.error(
          "Native share failed:",
          shareError
        );
      }
    }

    onClose();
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

        <View className="mt-6 flex-row flex-wrap gap-y-6">
          <Item
            icon={
              <Copy
                size={22}
                color="#6b7280"
              />
            }
            label="Copy Link"
            onPress={copyLink}
          />

          <Item
            icon={
              <Text className="text-xl">
                🟢
              </Text>
            }
            label="WhatsApp"
            onPress={whatsapp}
          />

          <Item
            icon={
              <Send
                size={22}
                color="#38bdf8"
              />
            }
            label="Telegram"
            onPress={telegram}
          />

          <Item
            icon={
              <Text className="text-xl">
                f
              </Text>
            }
            label="Facebook"
            onPress={facebook}
          />
  
          <Item
            icon={
              <Text className="text-xl font-bold">
                𝕏
              </Text>
            }
            label="X"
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
            onPress={nativeShare}
          />
        </View>
      </View>
    </BottomSheet>
  );
}

function Item({
  icon,
  label,
  onPress,
}: {
  icon: React.ReactNode;
  label: string;
  onPress: () => void;
}) {
  return (
    <Pressable
      onPress={onPress}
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