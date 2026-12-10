import React from "react";
import { View } from "react-native";

import CallHeader from "../CallHeader";
import CallStatus, { CallStatusType } from "../CallStatus";
import CallTimer from "../CallTimer";
import CallControls from "../controls/CallControls";
import ParticipantVideo from "../participants/ParticipantVideo";

interface PrivateVideoCallProps {
  name: string;
  avatar?: string | null;
  status: CallStatusType;
  duration: number;
  micEnabled: boolean;
  speakerEnabled: boolean;
  cameraEnabled: boolean;
  disabled?: boolean;
  videoContent?: React.ReactNode;
  onBack?: () => void;
  onToggleMicrophone: () => void;
  onToggleSpeaker: () => void;
  onToggleCamera: () => void;
  onEndCall: () => void;
}

export default function PrivateVideoCall({
  name,
  avatar,
  status,
  duration,
  micEnabled,
  speakerEnabled,
  cameraEnabled,
  disabled = false,
  videoContent,
  onBack,
  onToggleMicrophone,
  onToggleSpeaker,
  onToggleCamera,
  onEndCall,
}: PrivateVideoCallProps) {
  const connected = status === "connected";

  return (
    <View className="flex-1 bg-gray-800">
      <CallHeader
        title={name}
        subtitle="Video call"
        onBack={onBack}
        showBackButton={Boolean(onBack)}
        showMoreButton={false}
      />

      <View className="flex-1 p-3">
        <View className="flex-1 overflow-hidden rounded-3xl bg-gray-900">
          <ParticipantVideo
            name={name}
            avatar={avatar}
            cameraEnabled={cameraEnabled}
            micEnabled={micEnabled}
            videoContent={videoContent}
          />

          <View className="absolute left-0 right-0 top-0 items-center pt-5">
            <CallStatus status={status} />

            {connected && (
              <View className="mt-2 rounded-full bg-gray-900/70 px-3 py-1">
                <CallTimer
                  seconds={duration}
                  className="text-sm font-semibold tracking-widest text-white"
                />
              </View>
            )}
          </View>
        </View>
      </View>

      <CallControls
        micEnabled={micEnabled}
        speakerEnabled={speakerEnabled}
        cameraEnabled={cameraEnabled}
        showCamera
        showAddParticipant={false}
        showKeypad={false}
        showMessage={false}
        disabled={disabled}
        onToggleMicrophone={onToggleMicrophone}
        onToggleSpeaker={onToggleSpeaker}
        onToggleCamera={onToggleCamera}
        onEndCall={onEndCall}
      />
    </View>
  );
}