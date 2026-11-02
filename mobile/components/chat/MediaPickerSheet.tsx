import React, {
  useEffect,
  useRef,
  useState,
} from "react";
import {
  Modal,
  PanResponder,
  Pressable,
  Text,
  View,
} from "react-native";

import MediaGrid from "./MediaGrid";
import FileList from "./FileList";

type MediaTab =
  | "photos"
  | "videos"
  | "files";

type MediaItem = {
  path?: string;
  uri: string;
  format: "image" | "video";
  name: string;
  width?: number;
  height?: number;
  duration?: number;
};

type FileItem = {
  name: string;
  uri: string;
  type: "image" | "video";
  width?: number;
  height?: number;
  duration?: number;
};

type Props = {
  mediaTab: MediaTab;
  setMediaTab: (v: MediaTab) => void;

  setShowMediaPicker: (
    v: boolean
  ) => void;

  setSelectedFiles: React.Dispatch<
    React.SetStateAction<any[]>
  >;

  setShowCaptionBar: (
    v: boolean
  ) => void;
};

const SHEET_HEIGHT = 650;
const CLOSE_THRESHOLD = 120;

export default function MediaPickerSheet({
  mediaTab,
  setMediaTab,
  setShowMediaPicker,
  setSelectedFiles,
  setShowCaptionBar,
}: Props) {
  const [open, setOpen] =
    useState(true);

  const translateY = useRef(0);

  const [dragY, setDragY] =
    useState(0);

  /**
   * Select media/file.
   *
   * The native MediaGrid and FileList
   * already return native asset objects,
   * so there is no browser File conversion.
   */
  const handleSelect = (
    file: MediaItem | FileItem
  ) => {
    setSelectedFiles(
      (previous) => [
        ...previous,
        file,
      ]
    );

    setShowCaptionBar(true);
  };

  /**
   * Close sheet.
   */
  const closeSheet = () => {
    setOpen(false);

    setTimeout(() => {
      setShowMediaPicker(false);
    }, 250);
  };

  /**
   * Drag gesture.
   */
  const panResponder =
    useRef(
      PanResponder.create({
        onStartShouldSetPanResponder:
          () => true,

        onMoveShouldSetPanResponder:
          (_, gesture) =>
            Math.abs(
              gesture.dy
            ) > 5,

        onPanResponderGrant: () => {
          translateY.current =
            dragY;
        },

        onPanResponderMove: (
          _,
          gesture
        ) => {
          /**
           * Only allow dragging
           * downward.
           */
          const nextY = Math.max(
            0,
            gesture.dy +
              translateY.current
          );

          setDragY(nextY);
        },

        onPanResponderRelease: (
          _,
          gesture
        ) => {
          if (
            gesture.dy >
            CLOSE_THRESHOLD
          ) {
            closeSheet();
            setDragY(0);
            return;
          }

          /**
           * Snap back.
           */
          setDragY(0);
        },

        onPanResponderTerminate:
          () => {
            setDragY(0);
          },
      })
    ).current;

  /**
   * Keep native modal state synchronized.
   */
  useEffect(() => {
    if (!open) {
      const timer =
        setTimeout(() => {
          setShowMediaPicker(false);
        }, 250);

      return () =>
        clearTimeout(timer);
    }
  }, [
    open,
    setShowMediaPicker,
  ]);

  return (
    <Modal
      visible={open}
      transparent
      animationType="slide"
      onRequestClose={
        closeSheet
      }
    >
      <View className="flex-1 justify-end">
        {/* Backdrop */}
        <Pressable
          onPress={closeSheet}
          className="absolute inset-0 bg-black/50"
        />

        {/* Sheet */}
        <View
          style={{
            height: SHEET_HEIGHT,
            transform: [
              {
                translateY:
                  dragY,
              },
            ],
          }}
          className="overflow-hidden rounded-t-2xl bg-[#111b21]"
        >
          {/* HANDLE */}
          <View
            {...panResponder.panHandlers}
            className="items-center pb-3 pt-2"
          >
            <View className="h-1.5 w-12 rounded-full bg-gray-600" />
          </View>

          {/* HEADER */}
          <View className="flex-row items-center justify-between px-4">
            <Text className="text-base font-semibold text-white">
              Select media
            </Text>

            <Pressable
              onPress={
                closeSheet
              }
              hitSlop={10}
              className="rounded-full px-2 py-1 active:bg-gray-800"
            >
              <Text className="text-xl text-gray-400">
                ×
              </Text>
            </Pressable>
          </View>

          {/* TABS */}
          <View className="mt-3 flex-row justify-around border-b border-gray-800 px-4 pb-2">
            {(
              [
                "photos",
                "videos",
                "files",
              ] as MediaTab[]
            ).map((tab) => {
              const active =
                mediaTab ===
                tab;

              return (
                <Pressable
                  key={tab}
                  onPress={() =>
                    setMediaTab(
                      tab
                    )
                  }
                  className={`rounded-full px-3 py-1.5 ${
                    active
                      ? "bg-indigo-600"
                      : "bg-transparent"
                  }`}
                >
                  <Text
                    className={`text-sm ${
                      active
                        ? "font-medium text-white"
                        : "text-gray-400"
                    }`}
                  >
                    {tab.toUpperCase()}
                  </Text>
                </Pressable>
              );
            })}
          </View>

          {/* CONTENT */}
          <View className="flex-1 p-3">
            {mediaTab ===
              "photos" && (
              <MediaGrid
                type="image"
                onSelect={
                  handleSelect
                }
              />
            )}

            {mediaTab ===
              "videos" && (
              <MediaGrid
                type="video"
                onSelect={
                  handleSelect
                }
              />
            )}

            {mediaTab ===
              "files" && (
              <FileList
                onSelect={
                  handleSelect
                }
              />
            )}
          </View>
        </View>
      </View>
    </Modal>
  );
}