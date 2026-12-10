import React from "react";

import {
  FlatList,
  Text,
  View,
} from "react-native";

import ParticipantAvatar from "./ParticipantAvatar";

export interface CallParticipantItem {
  id: number | string;
  name: string;
  avatar?: string | null;
  isSpeaking?: boolean;
  micEnabled?: boolean;
  status?: string;
}

interface ParticipantListProps {
  participants: CallParticipantItem[];
  currentUserId?: number | string;
  horizontal?: boolean;
}

export default function ParticipantList({
  participants,
  currentUserId,
  horizontal = false,
}: ParticipantListProps) {
  if (!participants.length) {
    return (
      <View className="items-center justify-center py-6">
        <Text className="text-sm text-gray-400">
          No participants yet
        </Text>
      </View>
    );
  }

  return (
    <FlatList
      data={participants}
      horizontal={horizontal}
      keyExtractor={(item) => String(item.id)}
      showsHorizontalScrollIndicator={false}
      showsVerticalScrollIndicator={false}
      contentContainerStyle={{
        paddingHorizontal: 12,
        paddingVertical: 12,
      }}
      renderItem={({ item }) => {
        const isCurrentUser =
          String(item.id) === String(currentUserId);

        return (
          <View
            className={`
              items-center
              ${horizontal ? "mr-5" : "mb-4 flex-row"}
            `}
          >
            <ParticipantAvatar
              name={item.name}
              avatar={item.avatar}
              isSpeaking={!!item.isSpeaking}
              micEnabled={item.micEnabled !== false}
              size="medium"
              showMicStatus
            />

            <View
              className={
                horizontal
                  ? "mt-2 max-w-20 items-center"
                  : "ml-4 flex-1"
              }
            >
              <Text
                numberOfLines={1}
                className="text-sm font-medium text-white"
              >
                {isCurrentUser
                  ? "You"
                  : item.name}
              </Text>

              <Text className="mt-1 text-xs text-gray-400">
                {item.status === "joined"
                  ? item.isSpeaking
                    ? "Speaking"
                    : "Connected"
                  : item.status === "ringing"
                    ? "Calling..."
                    : item.status === "invited"
                      ? "Invited"
                      : item.status ?? "Connecting"}
              </Text>
            </View>
          </View>
        );
      }}
    />
  );
}