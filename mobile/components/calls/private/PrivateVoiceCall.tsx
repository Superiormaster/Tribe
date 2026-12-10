import React from "react";
import { View } from "react-native";

import CallHeader from "../CallHeader";
import CallStatus, { CallStatusType } from "../CallStatus";
import CallTimer from "../CallTimer";
import CallControls from "../controls/CallControls";
import ParticipantAvatar from "../participants/ParticipantAvatar";

interface PrivateVoiceCallProps {
  name: string;
  avatar?: string | null;
  status: CallStatusType;
  duration: number;
  micEnabled: boolean;
  speakerEnabled: boolean;
  disabled?: boolean;
  onBack?: () => void;
  onToggleMicrophone: () => void;
  onToggleSpeaker: () => void;
  onEndCall: () => void;
}

export default function PrivateVoiceCall({
  name,
  avatar,
  status,
  duration,
  micEnabled,
  speakerEnabled,
  disabled = false,
  onBack,
  onToggleMicrophone,
  onToggleSpeaker,
  onEndCall,
}: PrivateVoiceCallProps) {
  const connected = status === "connected";

  return (
    <View className="flex-1 bg-gray-800">
      <CallHeader
        title={name}
        subtitle="Voice call"
        avatar={avatar}
        onBack={onBack}
        showBackButton={Boolean(onBack)}
        showMoreButton={false}
      />

      <View className="flex-1 items-center justify-center px-6">
        <View className="mb-8">
          <ParticipantAvatar
            name={name}
            avatar={avatar}
            size="large"
          />
        </View>

        <View className="mb-3">
          <CallStatus status={status} />
        </View>

        {connected && (
          <CallTimer
            seconds={duration}
            className="text-lg font-semibold tracking-widest text-gray-200"
          />
        )}
      </View>

      <CallControls
        micEnabled={micEnabled}
        speakerEnabled={speakerEnabled}
        disabled={disabled}
        showCamera={false}
        showAddParticipant={false}
        showKeypad={false}
        showMessage={false}
        onToggleMicrophone={onToggleMicrophone}
        onToggleSpeaker={onToggleSpeaker}
        onEndCall={onEndCall}
      />
    </View>
  );
}