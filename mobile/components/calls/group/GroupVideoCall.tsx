import React from "react";
import { View } from "react-native";

import CallHeader from "../CallHeader";
import CallStatus, { CallStatusType } from "../CallStatus";
import CallTimer from "../CallTimer";
import CallControls from "../controls/CallControls";
import GroupParticipantGrid, {
  GroupGridParticipant,
} from "./GroupParticipantGrid";

interface GroupVideoCallProps {
  title: string;
  participants: GroupGridParticipant[];
  currentUserId?: number | string;
  status: CallStatusType;
  duration: number;
  micEnabled: boolean;
  speakerEnabled: boolean;
  cameraEnabled: boolean;
  disabled?: boolean;
  onBack?: () => void;
  onToggleMicrophone: () => void;
  onToggleSpeaker: () => void;
  onToggleCamera: () => void;
  onEndCall: () => void;
  onAddParticipant?: () => void;
}

export default function GroupVideoCall({
  title,
  participants,
  currentUserId,
  status,
  duration,
  micEnabled,
  speakerEnabled,
  cameraEnabled,
  disabled = false,
  onBack,
  onToggleMicrophone,
  onToggleSpeaker,
  onToggleCamera,
  onEndCall,
  onAddParticipant,
}: GroupVideoCallProps) {
  const connected = status === "connected";

  return (
    <View className="flex-1 bg-gray-800">
      <CallHeader
        title={title}
        subtitle={`${participants.length} participants`}
        onBack={onBack}
        showBackButton={Boolean(onBack)}
        showMoreButton={false}
      />

      <View className="flex-row items-center justify-between px-5 py-3">
        <CallStatus status={status} />

        {connected && (
          <CallTimer
            seconds={duration}
            className="text-sm font-semibold tracking-widest text-gray-200"
          />
        )}
      </View>

      <View className="flex-1 px-3 pb-4">
        <GroupParticipantGrid
          participants={participants}
          currentUserId={currentUserId}
          isVideoCall
        />
      </View>

      <CallControls
        micEnabled={micEnabled}
        speakerEnabled={speakerEnabled}
        cameraEnabled={cameraEnabled}
        showCamera
        showAddParticipant={Boolean(onAddParticipant)}
        showKeypad={false}
        showMessage={false}
        disabled={disabled}
        onToggleMicrophone={onToggleMicrophone}
        onToggleSpeaker={onToggleSpeaker}
        onToggleCamera={onToggleCamera}
        onAddParticipant={onAddParticipant}
        onEndCall={onEndCall}
      />
    </View>
  );
}