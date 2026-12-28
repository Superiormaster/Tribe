import React, { useMemo } from "react";
import { Alert, Linking, Pressable, Text, View } from "react-native";
import { useNavigation } from "@/utils/useNavigation";
import * as Clipboard from "expo-clipboard";
import BottomSheet from "@/components/share/BottomSheet";
import {
  Copy,
  Users,
  Share2,
  MessageCircle,
} from "lucide-react-native";
import { useShare } from "@/lib/useShare";

type Props = {
  open: boolean;
  onClose: () => void;
  post: any;
  onShared?: (shares: number) => void;
};

export default function ShareSheet({
  open,
  onClose,
  post,
  onShared,
}: Props) {
  const { push } = useNavigation();

  const { recordShare } = useShare();

  const url = useMemo(() => {
    if (!post?.id) return "";

    return `https://tribe-app.app/main/home/${post.id}`;
  }, [post]);

  if (!post) return null;

  const recordAndClose = async (type: string) => {
    try {
      const res = await recordShare(
        post.id,
        type
      );

      if (res) {
        onShared?.(res.shares_count);
      }
    } catch (error) {
      console.error(
        "Failed to record share:",
        error
      );
    }

    onClose();
  };

  const copyLink = async () => {
    try {
      await Clipboard.setStringAsync(url);
      Alert.alert("Copied", "Link copied");

      const res = await recordShare(
        post.id,
        "copy_link"
      );

      if (res) {
        onShared?.(res.shares_count);
      }

      onClose();
    } catch (error) {
      console.error(
        "Failed to copy link:",
        error
      );
    }
  };

  const shareCommunity = () => {
    onClose();

    push(
      `/main/share/community/${post.id}`
    );
  };

  const whatsapp = async () => {
    const whatsappUrl = `whatsapp://send?text=${encodeURIComponent(
      url
    )}`;

    try {
      const supported =
        await Linking.canOpenURL(
          whatsappUrl
        );

      if (!supported) {
        Alert.alert(
          "WhatsApp unavailable",
          "WhatsApp is not installed on this device."
        );
        return;
      }

      await Linking.openURL(
        whatsappUrl
      );

      await recordAndClose("whatsapp");
    } catch (error) {
      console.error(
        "WhatsApp share failed:",
        error
      );
    }
  };

  const telegram = async () => {
    const telegramUrl = `tg://msg_url?url=${encodeURIComponent(
      url
    )}`;

    try {
      const supported =
        await Linking.canOpenURL(
          telegramUrl
        );

      if (!supported) {
        Alert.alert(
          "Telegram unavailable",
          "Telegram is not installed on this device."
        );
        return;
      }

      await Linking.openURL(
        telegramUrl
      );

      await recordAndClose("telegram");
    } catch (error) {
      console.error(
        "Telegram share failed:",
        error
      );
    }
  };

  const facebook = async () => {
    const facebookUrl = `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(
      url
    )}`;

    try {
      await Linking.openURL(
        facebookUrl
      );

      await recordAndClose("facebook");
    } catch (error) {
      console.error(
        "Facebook share failed:",
        error
      );
    }
  };

  const twitter = async () => {
    const twitterUrl = `https://twitter.com/intent/tweet?url=${encodeURIComponent(
      url
    )}`;

    try {
      await Linking.openURL(
        twitterUrl
      );

      await recordAndClose("x");
    } catch (error) {
      console.error(
        "X share failed:",
        error
      );
    }
  };

  const messenger = async () => {
    const messengerUrl = `fb-messenger://share?link=${encodeURIComponent(
      url
    )}`;

    try {
      const supported =
        await Linking.canOpenURL(
          messengerUrl
        );

      if (!supported) {
        Alert.alert(
          "Messenger unavailable",
          "Facebook Messenger is not installed on this device."
        );
        return;
      }

      await Linking.openURL(
        messengerUrl
      );

      await recordAndClose("messenger");
    } catch (error) {
      console.error(
        "Messenger share failed:",
        error
      );
    }
  };

  const nativeShare = async () => {
    try {
      const { Share } = await import(
        "react-native"
      );

      await Share.share({
        title: "Tribe",
        message: post.caption
          ? `${post.caption}\n\n${url}`
          : url,
      });

      const res = await recordShare(
        post.id,
        "native"
      );

      if (res) {
        onShared?.(res.shares_count);
      }
    } catch (error: any) {
      if (
        error?.message !==
        "User did not share"
      ) {
        console.error(
          "Native share failed:",
          error
        );
      }
    }

    onClose();
  };

  const Item = ({
    icon,
    label,
    onPress,
  }: {
    icon: React.ReactNode;
    label: string;
    onPress: () => void;
  }) => (
    <Pressable
      onPress={onPress}
      className="w-1/4 items-center mb-6"
    >
      <View className="w-14 h-14 rounded-full bg-gray-100 dark:bg-zinc-800 items-center justify-center">
        {icon}
      </View>

      <Text className="text-xs text-center text-gray-700 dark:text-gray-200 mt-2">
        {label}
      </Text>
    </Pressable>
  );

  return (
    <BottomSheet
      open={open}
      onClose={onClose}
    >
      <View className="px-5 pb-8">
        <Text className="text-lg font-semibold text-center text-gray-900 dark:text-white">
          Share
        </Text>

        <View className="mt-6 flex-row flex-wrap">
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
              <Users
                size={22}
                color="#6b7280"
              />
            }
            label="Community"
            onPress={shareCommunity}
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
              <Text className="text-xl">
                🔵
              </Text>
            }
            label="Telegram"
            onPress={telegram}
          />

          <Item
            icon={
              <Text className="text-xl">
                🔵
              </Text>
            }
            label="Facebook"
            onPress={facebook}
          />

          <Item
            icon={
              <Text className="text-lg font-bold text-gray-900 dark:text-white">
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