import React, {
useEffect,
useState,
} from "react";

import {
Modal,
Pressable,
Text,
View,
} from "react-native";

import MediaGrid from "@/components/chat/MediaGrid";
import FileList from "@/components/chat/FileList";

import type {
SelectedMedia,
PickerOptions,
MediaPickerResult,
} from "./GlobalMediaPickerContext";

type Props = {
visible: boolean;
options: PickerOptions;

onSelect: (
media: MediaPickerResult
) => void;

onClose: () => void;
};

type PickerItem = {
uri: string;
name: string;

format?: "image" | "video" | "file";

type?: string;
mimeType?: string;

width?: number;
height?: number;
duration?: number;

path?: string;
size?: number;
};

type MediaTab =
| "photos"
| "videos"
| "files";

export default function GlobalMediaPickerModal({
visible,
options,
onSelect,
onClose,
}: Props) {
const [tab, setTab] =
useState<MediaTab>("photos");

const [selectedFiles, setSelectedFiles] =
useState<SelectedMedia[]>([]);

useEffect(() => {
if (!visible) return;

setSelectedFiles([]);

if (options.type === "video") {
  setTab("videos");
} else if (options.type === "file") {
  setTab("files");
} else {
  setTab("photos");
}

}, [
visible,
options.type,
options.multiple,
]);

const allowedTabs: MediaTab[] =
options.type === "image"
? ["photos"]
: options.type === "video"
? ["videos"]
: options.type === "file"
? ["files"]
: [
"photos",
"videos",
"files",
];

const normalizeItem = (
item: PickerItem
): SelectedMedia => {
const isFile =
item.format === "file" ||
(
item.format === undefined &&
(
item.mimeType !== undefined ||
item.size !== undefined
)
);

const mediaType: SelectedMedia["type"] =
  isFile
    ? "file"
    : item.format === "video"
      ? "video"
      : "image";

return {
  uri: item.uri,
  name: item.name || "media",

  type: mediaType,

  mimeType:
    item.mimeType ??
    (
      isFile
        ? item.type
        : undefined
    ),

  width: item.width,
  height: item.height,
  duration: item.duration,
  path: item.path,
  size: item.size,
};

};

const handleSelect = (
item: PickerItem
) => {
if (!item?.uri) return;

const media =
  normalizeItem(item);

// SINGLE SELECTION:
// Preserve existing behavior.
if (!options.multiple) {
  onSelect(media);
  return;
}

// MULTIPLE SELECTION:
// Toggle selected media.
setSelectedFiles((prev) => {
  const exists = prev.some(
    (file) =>
      file.uri === media.uri
  );

  if (exists) {
    return prev.filter(
      (file) =>
        file.uri !== media.uri
    );
  }

  return [
    ...prev,
    media,
  ];
});

};

const handleDone = () => {
if (selectedFiles.length === 0) {
onClose();
return;
}

onSelect(selectedFiles);

};

const isSelected = (
uri: string
) =>
selectedFiles.some(
(file) => file.uri === uri
);

return (
<Modal
visible={visible}
transparent
animationType="slide"
onRequestClose={onClose}
>
<View className="flex-1 justify-end">

    <Pressable
      onPress={onClose}
      className="absolute inset-0 bg-black/50"
    />

    <View className="h-[650px] overflow-hidden rounded-t-2xl bg-gray-50 dark:bg-[#111b21]">

      {/* HANDLE */}

      <View className="items-center py-3">
        <View className="h-1.5 w-12 rounded-full bg-gray-400" />
      </View>

      {/* HEADER */}

      <View className="flex-row items-center justify-between px-4">

        <View>
          <Text className="text-base font-semibold text-gray-900 dark:text-white">
            Select media
          </Text>

          {options.multiple && (
            <Text className="mt-1 text-xs text-gray-500">
              {selectedFiles.length} selected
            </Text>
          )}
        </View>

        <Pressable
          onPress={onClose}
          hitSlop={10}
        >
          <Text className="text-2xl text-gray-700 dark:text-gray-400">
            ×
          </Text>
        </Pressable>

      </View>

      {/* TABS */}

      <View className="mt-3 flex-row justify-around border-b border-gray-200 pb-2 dark:border-gray-800">

        {allowedTabs.map((item) => {
          const active =
            tab === item;

          return (
            <Pressable
              key={item}
              onPress={() =>
                setTab(item)
              }
              className={`rounded-full px-4 py-2 ${
                active
                  ? "bg-indigo-600"
                  : ""
              }`}
            >
              <Text
                className={`text-sm ${
                  active
                    ? "font-semibold text-white"
                    : "text-gray-600 dark:text-gray-400"
                }`}
              >
                {item.toUpperCase()}
              </Text>
            </Pressable>
          );
        })}

      </View>

      {/* CONTENT */}

      <View className="flex-1 p-3">

        {tab === "photos" && (
          <MediaGrid
            type="image"
            onSelect={handleSelect}
            selectedFiles={selectedFiles}
          />
        )}

        {tab === "videos" && (
          <MediaGrid
            type="video"
            onSelect={handleSelect}
            selectedFiles={selectedFiles}
          />
        )}

        {tab === "files" && (
          <FileList
            onSelect={handleSelect}
          />
        )}

      </View>

      {/* MULTIPLE SELECTION DONE */}

      {options.multiple && (
        <View className="border-t border-gray-200 px-4 py-3 dark:border-gray-800">

          <Pressable
            onPress={handleDone}
            className="items-center rounded-xl bg-indigo-600 py-3.5 active:opacity-80"
          >
            <Text className="font-semibold text-white">
              Done ({selectedFiles.length})
            </Text>
          </Pressable>

        </View>
      )}

    </View>
  </View>
</Modal>

);
}