import React from "react";
import { View } from "react-native";

import { CallStatusType } from "./CallStatus";

import PrivateVoiceCall from "./private/PrivateVoiceCall";
import PrivateVideoCall from "./private/PrivateVideoCall";

import GroupVoiceCall from "./group/GroupVoiceCall";
import GroupVideoCall from "./group/GroupVideoCall";

import { GroupGridParticipant } from "./group/GroupParticipantGrid";

export type CallScope = "private" | "group";
export type CallType = "audio" | "video";

interface CallScreenProps {
  callScope: CallScope;
  callType: CallType;

  title: string;
  name?: string;
  avatar?: string | null;

  participants?: GroupGridParticipant[];
  currentUserId?: number | string;

  status: CallStatusType;
  duration: number;

  micEnabled: boolean;
  speakerEnabled: boolean;
  cameraEnabled?: boolean;

  disabled?: boolean;

  videoContent?: React.ReactNode;

  onBack?: () => void;
  onToggleMicrophone: () => void;
  onToggleSpeaker: () => void;
  onToggleCamera?: () => void;
  onEndCall: () => void;
  onAddParticipant?: () => void;
}

export default function CallScreen({
  callScope,
  callType,
  title,
  name,
  avatar,
  participants = [],
  currentUserId,
  status,
  duration,
  micEnabled,
  speakerEnabled,
  cameraEnabled = true,
  disabled = false,
  videoContent,
  onBack,
  onToggleMicrophone,
  onToggleSpeaker,
  onToggleCamera,
  onEndCall,
  onAddParticipant,
}: CallScreenProps) {
  if (callScope === "private") {
    const participantName = name || title;

    if (callType === "video") {
      return (
        <PrivateVideoCall
          name={participantName}
          avatar={avatar}
          status={status}
          duration={duration}
          micEnabled={micEnabled}
          speakerEnabled={speakerEnabled}
          cameraEnabled={cameraEnabled}
          disabled={disabled}
          videoContent={videoContent}
          onBack={onBack}
          onToggleMicrophone={onToggleMicrophone}
          onToggleSpeaker={onToggleSpeaker}
          onToggleCamera={onToggleCamera ?? (() => {})}
          onEndCall={onEndCall}
        />
      );
    }

    return (
      <PrivateVoiceCall
        name={participantName}
        avatar={avatar}
        status={status}
        duration={duration}
        micEnabled={micEnabled}
        speakerEnabled={speakerEnabled}
        disabled={disabled}
        onBack={onBack}
        onToggleMicrophone={onToggleMicrophone}
        onToggleSpeaker={onToggleSpeaker}
        onEndCall={onEndCall}
      />
    );
  }

  if (callType === "video") {
    return (
      <GroupVideoCall
        title={title}
        participants={participants}
        currentUserId={currentUserId}
        status={status}
        duration={duration}
        micEnabled={micEnabled}
        speakerEnabled={speakerEnabled}
        cameraEnabled={cameraEnabled}
        disabled={disabled}
        onBack={onBack}
        onToggleMicrophone={onToggleMicrophone}
        onToggleSpeaker={onToggleSpeaker}
        onToggleCamera={onToggleCamera ?? (() => {})}
        onEndCall={onEndCall}
        onAddParticipant={onAddParticipant}
      />
    );
  }

  return (
    <GroupVoiceCall
      title={title}
      participants={participants}
      currentUserId={currentUserId}
      status={status}
      duration={duration}
      micEnabled={micEnabled}
      speakerEnabled={speakerEnabled}
      disabled={disabled}
      onBack={onBack}
      onToggleMicrophone={onToggleMicrophone}
      onToggleSpeaker={onToggleSpeaker}
      onEndCall={onEndCall}
      onAddParticipant={onAddParticipant}
    />
  );
}