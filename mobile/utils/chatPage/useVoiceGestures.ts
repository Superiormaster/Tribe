'use client';

import {
  useCallback,
  useRef,
  useState,
} from "react";

import {
  PanResponder,
  Vibration,
} from "react-native";

type VoiceState =
  | "idle"
  | "recording"
  | "locked"
  | "cancelling"
  | "preview";

interface UseVoiceGesturesProps {
  startRecording: () => Promise<void> | void;
  stopRecording: () => void;
  cancelRecording: () => void;
  sendRecording: () => void;
  isRecording: boolean;
}

export function useVoiceGestures({
  startRecording,
  stopRecording,
  cancelRecording,
  sendRecording,
  isRecording,
}: UseVoiceGesturesProps) {

  const startXRef = useRef(0);
  const startYRef = useRef(0);

  const draggingRef = useRef(false);
  const isLockedRef = useRef(false);
  const isCancellingRef = useRef(false);
  const hasStartedRef = useRef(false);

  const [drag, setDrag] = useState({
    x: 0,
    y: 0,
  });

  const [micPressed, setMicPressed] =
    useState(false);

  const [isLocked, setIsLocked] =
    useState(false);

  const [isCancelling, setIsCancelling] =
    useState(false);

  const [voiceState, setVoiceState] =
    useState<VoiceState>("idle");

  /**
   * Keep latest callbacks and state available
   * to PanResponder without recreating it.
   */
  const latestRef = useRef({
    startRecording,
    stopRecording,
    cancelRecording,
    sendRecording,
    isRecording,
  });

  latestRef.current = {
    startRecording,
    stopRecording,
    cancelRecording,
    sendRecording,
    isRecording,
  };

  /**
   * Device vibration
   */
  const vibrate = useCallback(
    (duration: number | number[]) => {
      try {
        Vibration.vibrate(duration);
      } catch (error) {
        console.warn(
          "[VOICE] Vibration failed:",
          error
        );
      }
    },
    []
  );

  /**
   * Reset gesture state
   */
  const reset = useCallback(() => {
    setMicPressed(false);
    setIsLocked(false);
    setIsCancelling(false);

    setDrag({
      x: 0,
      y: 0,
    });

    draggingRef.current = false;
    isLockedRef.current = false;
    isCancellingRef.current = false;
    hasStartedRef.current = false;

    setVoiceState("idle");
  }, []);

  /**
   * Start recording
   */
  const handleStart = useCallback(
    async (event?: any) => {
      if (hasStartedRef.current) return;

      hasStartedRef.current = true;

      draggingRef.current = true;

      const touch = event?.nativeEvent;

      startXRef.current =
        touch?.pageX ?? 0;

      startYRef.current =
        touch?.pageY ?? 0;

      setMicPressed(true);
      setIsLocked(false);
      setIsCancelling(false);

      setDrag({
        x: 0,
        y: 0,
      });

      isLockedRef.current = false;
      isCancellingRef.current = false;

      setVoiceState("recording");

      try {
        await latestRef.current.startRecording();

        vibrate(30);
      } catch (error) {
        console.error(
          "[VOICE] Failed to start recording:",
          error
        );

        reset();
      }
    },
    [reset, vibrate]
  );

  /**
   * Send recording
   */
  const handleSend = useCallback(() => {
    if (!hasStartedRef.current) return;

    try {
      latestRef.current.sendRecording();
    } finally {
      reset();
    }
  }, [reset]);

  /**
   * Cancel recording
   */
  const handleCancelVoice = useCallback(() => {
    if (!hasStartedRef.current) return;

    try {
      latestRef.current.cancelRecording();
    } finally {
      reset();
    }
  }, [reset]);

  /**
   * Stop a locked recording
   */
  const handleStop = useCallback(() => {
    if (!isLockedRef.current) return;

    latestRef.current.stopRecording();

    setVoiceState("preview");

    draggingRef.current = false;
    setMicPressed(false);
  }, []);

  /**
   * Handle gesture movement
   */
  const handleMove = useCallback(
    (dx: number, dy: number) => {
      if (!draggingRef.current) return;
  
      if (isLockedRef.current) return;
  
      // Swipe left to lock recording.
      if (dx < -100) {
        isCancellingRef.current = true;
        setIsCancelling(true);
        setVoiceState("cancelling");
        vibrate([20, 40, 20]);
        return;
      }
  
      // Swipe up to lock recording.
      if (dy < -100) {
        isLockedRef.current = true;
        draggingRef.current = false;
  
        setIsLocked(true);
        setMicPressed(false);
        setIsCancelling(false);
  
        setDrag({
          x: 0,
          y: 0,
        });
  
        setVoiceState("locked");
  
        vibrate([20, 40, 20]);
  
        return;
      }
  
      setDrag({
        x: Math.max(dx, -120),
        y: Math.min(dy, 0),
      });
    },
    [vibrate]
  );

  /**
   * Handle gesture release
   */
  const handleEnd = useCallback(() => {
    if (!draggingRef.current) return;

    draggingRef.current = false;

    if (isLockedRef.current) return;

    if (isCancellingRef.current) {
      handleCancelVoice();
      return;
    }

    handleSend();
  }, [
    handleCancelVoice,
    handleSend,
  ]);

  /**
   * React Native PanResponder
   */
  const panResponder = useRef(
    PanResponder.create({

      onStartShouldSetPanResponder: () => true,

      onMoveShouldSetPanResponder: (
        _,
        gestureState
      ) => {
        return (
          Math.abs(gestureState.dx) > 5 ||
          Math.abs(gestureState.dy) > 5
        );
      },

      onPanResponderGrant: (
        event
      ) => {
        startXRef.current =
          event.nativeEvent.pageX;

        startYRef.current =
          event.nativeEvent.pageY;

        void handleStart(event);
      },

      onPanResponderMove: (
        _,
        gestureState
      ) => {
        handleMove(
          gestureState.dx,
          gestureState.dy
        );
      },

      onPanResponderRelease: () => {
        handleEnd();
      },

      onPanResponderTerminate: () => {
        handleEnd();
      },

      onPanResponderTerminationRequest: () => false,

    })
  ).current;

  return {
    drag,
    micPressed,
    isLocked,
    isCancelling,
    voiceState,

    // Attach these to your microphone component.
    panHandlers: panResponder.panHandlers,

    handleStart,
    handleMove,
    handleEnd,

    handleSend,
    handleStop,
    handleCancelVoice,
  };
}