import React from "react";
import { Text, View } from "react-native";

import GroupParticipantItem from "./GroupParticipantItem";

export interface GroupGridParticipant {
  id: number | string;
  name: string;
  avatar?: string | null;
  isSpeaking?: boolean;
  micEnabled?: boolean;
  videoContent?: React.ReactNode;
  cameraEnabled?: boolean;
}

interface GroupParticipantGridProps {
  participants: GroupGridParticipant[];
  isVideoCall: boolean;
  currentUserId?: number | string;
}

export default function GroupParticipantGrid({
  participants,
  isVideoCall,
  currentUserId,
}: GroupParticipantGridProps) {
  const count = participants.length;

  const tileWidth = count === 1 ? "100%" : "48%";

  if (count === 0) {
    return (
      <View className="flex-1 items-center justify-center rounded-2xl bg-gray-900 p-6">
        <Text className="text-base font-medium text-gray-300">
          Waiting for participants...
        </Text>
      </View>
    );
  }

  return (
    <View className="flex-1 flex-row flex-wrap justify-center gap-3">
      {participants.map((participant) => (
        <View
          key={participant.id}
          style={{
            width: tileWidth,
            minHeight: count === 1 ? 280 : 180,
          }}
        >
          <GroupParticipantItem
            name={participant.name}
            avatar={participant.avatar}
            isSpeaking={participant.isSpeaking}
            videoContent={participant.videoContent}
            micEnabled={participant.micEnabled}
            cameraEnabled={participant.cameraEnabled}
            isCurrentUser={
              currentUserId !== undefined &&
              String(participant.id) === String(currentUserId)
            }
            isVideoCall={isVideoCall}
          />
        </View>
      ))}
    </View>
  );
}