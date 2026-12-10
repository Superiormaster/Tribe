import { useCallback, useState } from "react";

interface UseCallControlsOptions {
  initialMicEnabled?: boolean;
  initialSpeakerEnabled?: boolean;
  initialCameraEnabled?: boolean;

  onMicrophoneChange?: (enabled: boolean) => Promise<void> | void;
  onSpeakerChange?: (enabled: boolean) => Promise<void> | void;
  onCameraChange?: (enabled: boolean) => Promise<void> | void;
  onEndCall?: () => Promise<void> | void;
}

export default function useCallControls({
  initialMicEnabled = true,
  initialSpeakerEnabled = false,
  initialCameraEnabled = true,
  onMicrophoneChange,
  onSpeakerChange,
  onCameraChange,
  onEndCall,
}: UseCallControlsOptions = {}) {
  const [micEnabled, setMicEnabled] = useState(initialMicEnabled);
  const [speakerEnabled, setSpeakerEnabled] = useState(
    initialSpeakerEnabled
  );
  const [cameraEnabled, setCameraEnabled] = useState(
    initialCameraEnabled
  );

  const [processing, setProcessing] = useState(false);
  const [ending, setEnding] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const toggleMicrophone = useCallback(async () => {
    if (processing || ending) return;

    const nextValue = !micEnabled;

    setProcessing(true);
    setError(null);

    try {
      await onMicrophoneChange?.(nextValue);
      setMicEnabled(nextValue);
    } catch {
      setError("Unable to change microphone state.");
    } finally {
      setProcessing(false);
    }
  }, [
    micEnabled,
    processing,
    ending,
    onMicrophoneChange,
  ]);

  const toggleSpeaker = useCallback(async () => {
    if (processing || ending) return;

    const nextValue = !speakerEnabled;

    setProcessing(true);
    setError(null);

    try {
      await onSpeakerChange?.(nextValue);
      setSpeakerEnabled(nextValue);
    } catch {
      setError("Unable to change audio output.");
    } finally {
      setProcessing(false);
    }
  }, [
    speakerEnabled,
    processing,
    ending,
    onSpeakerChange,
  ]);

  const toggleCamera = useCallback(async () => {
    if (processing || ending) return;

    const nextValue = !cameraEnabled;

    setProcessing(true);
    setError(null);

    try {
      await onCameraChange?.(nextValue);
      setCameraEnabled(nextValue);
    } catch {
      setError("Unable to change camera state.");
    } finally {
      setProcessing(false);
    }
  }, [
    cameraEnabled,
    processing,
    ending,
    onCameraChange,
  ]);

  const endCall = useCallback(async () => {
    if (ending) return;

    setEnding(true);
    setError(null);

    try {
      await onEndCall?.();
    } catch {
      setError("Unable to end the call. Please try again.");
      setEnding(false);
    }
  }, [ending, onEndCall]);

  return {
    micEnabled,
    speakerEnabled,
    cameraEnabled,

    processing,
    ending,
    error,

    toggleMicrophone,
    toggleSpeaker,
    toggleCamera,
    endCall,

    setMicEnabled,
    setSpeakerEnabled,
    setCameraEnabled,
    setError,
  };
}