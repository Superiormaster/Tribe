import React, { useState } from "react";
import {
  Image,
  Linking,
  Pressable,
  Text,
  View,
} from "react-native";

import {
  MoreVertical,
  VolumeX,
  Volume2,
  Search,
} from "lucide-react-native";

import AppLink from "@/components/AppLink";
import { formatCount } from "@/utils/formatCount";
import {
  websiteToUrl,
  websiteDisplay,
} from "@/utils/normalizeWebsite";

import {
  useVideoPlayer,
  VideoView,
} from "expo-video";

type Props = {
  community: any;
  membersCount: number;
  user: any;
  onJoin: () => void;
  onOpenMenu: () => void;
  communityId: string;
  canManage: boolean;
};

export default function CommunityHeader({
  community,
  membersCount,
  user,
  onJoin,
  onOpenMenu,
  communityId,
  canManage,
}: Props) {
  const [muted, setMuted] = useState(true);

  const player = useVideoPlayer(
    community?.intro_video_url || null,
    (player) => {
      player.loop = true;
      player.muted = true;

      if (community?.intro_video_url) {
        player.play();
      }
    }
  );

  const handleMuteToggle = () => {
    const nextMuted = !muted;

    setMuted(nextMuted);

    if (player) {
      player.muted = nextMuted;
    }
  };

  const handleJoin = async () => {
    try {
      await onJoin();
    } catch (err) {
      console.error(err);
    }
  };

  const handleWebsite = async () => {
    if (!community?.website) return;

    try {
      const url = websiteToUrl(
        community.website
      );

      await Linking.openURL(url);
    } catch (err) {
      console.error(
        "Failed to open community website:",
        err
      );
    }
  };

  return (
    <View className="relative h-72 w-full overflow-hidden rounded-xl p-2">
      {/* =========================
          INTRO VIDEO
      ========================= */}

      {community?.intro_video_url && (
        <View className="absolute inset-0">
          <VideoView
            player={player}
            nativeControls={false}
            contentFit="cover"
            className="h-full w-full"
          />
        </View>
      )}

      {/* =========================
          COVER FALLBACK
      ========================= */}

      {!community?.intro_video_url &&
        community?.cover_image_url && (
          <Image
            source={{
              uri: community.cover_image_url,
            }}
            resizeMode="cover"
            className="absolute inset-0 h-full w-full"
          />
        )}

      {!community?.intro_video_url &&
        !community?.cover_image_url && (
          <View className="absolute inset-0 items-center justify-center bg-gray-400">
            <Text className="text-5xl font-bold text-white">
              {community?.name?.[0]?.toUpperCase()}
            </Text>
          </View>
        )}

      {/* =========================
          DARK OVERLAY
      ========================= */}

      <View className="absolute inset-0 bg-black/30" />

      {/* =========================
          MUTE BUTTON
      ========================= */}

      {community?.intro_video_url && (
        <Pressable
          onPress={handleMuteToggle}
          className="absolute right-4 top-4 z-30 flex-row items-center justify-center rounded-full bg-black/50 px-3 py-1"
        >
          {muted ? (
            <VolumeX
              size={14}
              color="#ffffff"
            />
          ) : (
            <Volume2
              size={14}
              color="#ffffff"
            />
          )}
        </Pressable>
      )}

      {/* =========================
          COMMUNITY AVATAR
      ========================= */}

      <View className="absolute left-4 top-4 z-20 h-24 w-24 overflow-hidden rounded-full border-4 border-white">
        {community?.cover_image_url ? (
          <Image
            source={{
              uri: community.cover_image_url,
            }}
            resizeMode="cover"
            className="h-full w-full"
          />
        ) : (
          <View className="h-full w-full items-center justify-center bg-gray-400">
            <Text className="text-xl text-white">
              {community?.name?.[0]?.toUpperCase()}
            </Text>
          </View>
        )}
      </View>

      {/* =========================
          CONTENT
      ========================= */}

      <View className="absolute bottom-4 left-4 right-4 z-20">
        {/* NAME */}

        <Text
          numberOfLines={1}
          className="text-3xl font-bold text-white"
        >
          {community.name}
        </Text>

        {/* DESCRIPTION */}

        {community.description && (
          <Text
            numberOfLines={2}
            className="mt-1 text-sm text-gray-200"
          >
            {community.description}
          </Text>
        )}

        {/* WEBSITE */}

        {community.website && (
          <Pressable
            onPress={handleWebsite}
            className="mt-1 self-start"
          >
            <Text
              numberOfLines={1}
              className="text-sm text-indigo-300"
            >
              {websiteDisplay(
                community.website
              )}
            </Text>
          </Pressable>
        )}

        {/* =========================
            BOTTOM ACTION ROW
        ========================= */}

        <View className="mt-3 flex-row items-center justify-between">
          <View className="flex-1 flex-row items-center gap-3">
            {/* MEMBERS */}

            <Text
              numberOfLines={1}
              className="text-sm text-white"
            >
              {formatCount(membersCount)} members
            </Text>

            {/* =========================
                JOIN
            ========================= */}

            {!community.joined &&
              !community.requested &&
              !community.invited && (
                <Pressable
                  onPress={handleJoin}
                  className="rounded-full bg-indigo-600 px-3 py-1"
                >
                  <Text className="text-sm text-white">
                    Join
                  </Text>
                </Pressable>
              )}

            {/* =========================
                REQUESTED
            ========================= */}

            {!community.joined &&
              community.requested && (
                <View className="rounded-full bg-gray-500 px-3 py-1">
                  <Text className="text-sm text-white">
                    Requested
                  </Text>
                </View>
              )}

            {/* =========================
                INVITED
            ========================= */}

            {!community.joined &&
              community.invited && (
                <View className="rounded-full bg-yellow-500 px-3 py-1">
                  <Text className="text-sm text-black">
                    Invited
                  </Text>
                </View>
              )}

            {/* =========================
                SEARCH
            ========================= */}

            <AppLink
              href="/main/search"
              prefetch={false}
              className="rounded-lg bg-gray-200 p-2 dark:bg-gray-800"
            >
              <Search
                size={18}
                color="#111827"
              />
            </AppLink>

            {/* =========================
                INVITE
            ========================= */}

            {canManage && (
              <AppLink
                href={`/main/community/${communityId}/invite`}
                prefetch={false}
                className="rounded bg-yellow-500 px-2 py-1"
              >
                <Text className="text-xs text-black">
                  Invite
                </Text>
              </AppLink>
            )}
          </View>

          {/* =========================
              MENU
          ========================= */}

          <Pressable
            onPress={onOpenMenu}
            className="ml-2 rounded-lg bg-black/40 p-2"
          >
            <MoreVertical
              size={22}
              color="#ffffff"
            />
          </Pressable>
        </View>
      </View>
    </View>
  );
}