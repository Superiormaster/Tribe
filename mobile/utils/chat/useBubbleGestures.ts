import {
  useCallback,
  useMemo,
  useState,
} from "react";

import {
  Gesture,
} from "react-native-gesture-handler";

import {
  useSharedValue,
} from "react-native-reanimated";

import {
  runOnJS,
} from "react-native-worklets";

type Props = {
  id: string;
  msg: any;

  isCurrentUser: boolean;
  isMediaMessage: boolean;

  selectedMessages: Set<string>;
  toggleSelectMessage: (id: string) => void;

  setReplyingTo: (msg: any) => void;
  setActiveReaction: (id: string | null) => void;

  clearSelection?: () => void;
  openPreview: () => void;
};

export default function useBubbleGestures({
  id,
  msg,
  isCurrentUser,
  isMediaMessage,
  selectedMessages,
  toggleSelectMessage,
  setReplyingTo,
  setActiveReaction,
  openPreview,
}: Props) {
  const [dragX, setDragX] = useState(0);
  const [dragging, setDragging] = useState(false);

  // Keep the actual drag distance on the UI thread.
  const dragXValue = useSharedValue(0);

  const MAX_DRAG = 120;
  const TRIGGER = 60;

  const canReply = !(
    isCurrentUser &&
    ["pending", "sending", "uploading", "failed"].includes(
      msg.status ?? ""
    )
  );

  // These functions execute on the JS thread.
  const handleLongPress = useCallback(() => {
    setActiveReaction(id);
    toggleSelectMessage(id);
  }, [
    id,
    setActiveReaction,
    toggleSelectMessage,
  ]);

  const handleTap = useCallback(() => {
    if (selectedMessages.size > 0) {
      toggleSelectMessage(id);
      return;
    }

    if (isMediaMessage) {
      openPreview();
    }
  }, [
    id,
    selectedMessages,
    toggleSelectMessage,
    isMediaMessage,
    openPreview,
  ]);

  const updateDrag = useCallback((value: number) => {
    setDragX(value);
  }, []);

  const startDragging = useCallback(() => {
    setDragging(true);
  }, []);

  const finishDragging = useCallback(
    (finalDrag: number) => {
      setDragging(false);
      setDragX(0);

      if (
        finalDrag > TRIGGER &&
        canReply
      ) {
        setReplyingTo(msg);
      }
    },
    [
      canReply,
      msg,
      setReplyingTo,
    ]
  );

  const gesture = useMemo(() => {
    const pan = Gesture.Pan()
      .enabled(canReply)
      .activeOffsetX([-8, 8])
      .failOffsetY([-15, 15])

      .onBegin(() => {
        runOnJS(startDragging)();
      })

      .onUpdate((event) => {
        const delta = event.translationX;

        let raw = 0;

        // Own messages: swipe left.
        // Other messages: swipe right.
        if (isCurrentUser) {
          if (delta < 0) {
            raw = Math.abs(delta);
          }
        } else {
          if (delta > 0) {
            raw = delta;
          }
        }

        let resisted = 0;

        if (raw > 0) {
          resisted = Math.min(
            MAX_DRAG,
            raw * 0.6 + Math.pow(raw, 0.7)
          );
        }

        // Keep gesture calculations on the UI thread.
        dragXValue.value = resisted;

        // React state updates must run on JS.
        runOnJS(updateDrag)(resisted);
      })

      .onFinalize(() => {
        const finalDrag = dragXValue.value;

        dragXValue.value = 0;

        runOnJS(finishDragging)(finalDrag);
      });

    const longPress = Gesture.LongPress()
      .minDuration(500)
      .maxDistance(10)
      .onStart(() => {
        runOnJS(handleLongPress)();
      });

    const tap = Gesture.Tap()
      .maxDuration(250)
      .onEnd(() => {
        runOnJS(handleTap)();
      });

    return Gesture.Race(
      pan,
      longPress,
      tap
    );
  }, [
    canReply,
    isCurrentUser,
    dragXValue,
    startDragging,
    updateDrag,
    finishDragging,
    handleLongPress,
    handleTap,
  ]);

  return {
    dragX,
    dragging,
    TRIGGER,
    canReply,
    gesture,
  };
}