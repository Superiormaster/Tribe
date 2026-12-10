import React, {
  useState,
} from "react";

import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  Text,
  View,
} from "react-native";

import * as DocumentPicker from "expo-document-picker";

import {
  FolderOpen,
  FileText,
  File,
  FileArchive,
  FileAudio,
  X,
} from "lucide-react-native";

type FileItem = {
  name: string;
  uri: string;
  type: string;
  size?: number;
  format: "file";
};

type Props = {
  onSelect: (file: FileItem) => void;
};

export default function FileList({
  onSelect,
}: Props) {

  const [files, setFiles] =
    useState<FileItem[]>([]);

  const [loading, setLoading] =
    useState(false);

  const openFileManager = async () => {

    try {
      setLoading(true);

      const result =
        await DocumentPicker.getDocumentAsync({
          type: ["*/*"],
          multiple: true,
          copyToCacheDirectory: true,
        });

      if (result.canceled) {
        return;
      }

      const selectedFiles: FileItem[] =
        result.assets.map((file) => ({
          name: file.name,

          uri: file.uri,

          type:
            file.mimeType ||
            "application/octet-stream",

          size: file.size,

          format: "file",
        }));

      setFiles((previous) => [
        ...previous,
        ...selectedFiles,
      ]);

      selectedFiles.forEach((file) => {
        onSelect(file);
      });

    } catch (error) {

      console.error(
        "Document picker error:",
        error
      );

    } finally {
      setLoading(false);
    }
  };

  const removeFile = (index: number) => {
    setFiles((previous) =>
      previous.filter(
        (_, i) => i !== index
      )
    );
  };

  const getFileIcon = (name: string) => {

    const extension =
      name.split(".").pop()?.toLowerCase();

    if (
      ["pdf", "doc", "docx", "txt", "rtf"].includes(
        extension ?? ""
      )
    ) {
      return FileText;
    }

    if (
      ["zip", "rar", "7z"].includes(
        extension ?? ""
      )
    ) {
      return FileArchive;
    }

    if (
      ["mp3", "wav", "m4a", "aac"].includes(
        extension ?? ""
      )
    ) {
      return FileAudio;
    }

    return File;
  };

  return (
    <ScrollView
      showsVerticalScrollIndicator={false}
      contentContainerStyle={{
        paddingBottom: 20,
      }}
    >

      {/* OPEN FILE MANAGER */}

      <Pressable
        onPress={openFileManager}
        disabled={loading}
        className="mb-4 flex-row items-center rounded-xl border border-indigo-500/40 bg-indigo-500/10 p-4 active:opacity-70"
      >

        <View className="mr-3 h-12 w-12 items-center justify-center rounded-xl bg-indigo-500/15">

          {loading ? (
            <ActivityIndicator
              color="#6366f1"
            />
          ) : (
            <FolderOpen
              size={25}
              color="#6366f1"
            />
          )}

        </View>

        <View className="flex-1">

          <Text className="font-semibold text-gray-800 dark:text-white">
            Browse phone files
          </Text>

          <Text className="mt-1 text-xs text-gray-500 dark:text-gray-400">
            PDF, DOCX, XLSX, ZIP, audio and more
          </Text>

        </View>

      </Pressable>

      {/* SELECTED FILES */}

      {files.length > 0 ? (

        <View>

          <Text className="mb-3 text-sm font-semibold text-gray-700 dark:text-gray-200">
            Selected files ({files.length})
          </Text>

          {files.map((item, index) => {

            const Icon =
              getFileIcon(item.name);

            return (

              <View
                key={`${item.uri}-${index}`}
                className="mb-2 flex-row items-center rounded-xl bg-gray-200 p-3 dark:bg-gray-800"
              >

                <View className="mr-3 h-11 w-11 items-center justify-center rounded-lg bg-indigo-500/10">

                  <Icon
                    size={22}
                    color="#6366f1"
                  />

                </View>

                <View className="flex-1">

                  <Text
                    numberOfLines={1}
                    className="text-sm font-medium text-gray-800 dark:text-white"
                  >
                    {item.name}
                  </Text>

                  <Text className="mt-1 text-xs text-gray-500">
                    {item.size
                      ? `${(
                          item.size / 1024
                        ).toFixed(1)} KB`
                      : "File"}
                  </Text>

                </View>

                <Pressable
                  onPress={() =>
                    removeFile(index)
                  }
                  hitSlop={10}
                >
                  <X
                    size={18}
                    color="#ef4444"
                  />
                </Pressable>

              </View>

            );
          })}

        </View>

      ) : (

        <View className="items-center justify-center py-10">

          <FileText
            size={42}
            color="#9ca3af"
          />

          <Text className="mt-3 text-sm text-gray-500 dark:text-gray-400">
            No files selected
          </Text>

          <Text className="mt-1 text-xs text-gray-400">
            Select documents from your phone
          </Text>

        </View>

      )}

    </ScrollView>
  );
}