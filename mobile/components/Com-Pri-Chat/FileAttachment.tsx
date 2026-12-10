import React from "react";

import {
  Pressable,
  Text,
  View,
} from "react-native";

import {
  FileText,
  File,
  Download,
} from "lucide-react-native";

type Props = {
  file: any;
  onPress?: () => void;
  isMe?: boolean;
};

export default function FileAttachment({
  file,
  onPress,
  isMe,
}: Props) {
  const blob = file?.blob || {};

  const name =
    file?.name ||
    file?.filename ||
    blob?.name ||
    blob?.filename ||
    "Document";

  const mime =
    file?.mimeType ||
    file?.type ||
    blob?.mimeType ||
    blob?.type ||
    "";

  const size = Number(
    file?.size ?? blob?.size ?? 0
  );

  const extension = name.includes(".")
    ? name.split(".").pop()?.toUpperCase() || "FILE"
    : "FILE";

  const formattedSize =
    size >= 1024 * 1024
      ? `${(size / (1024 * 1024)).toFixed(1)} MB`
      : size > 0
        ? `${(size / 1024).toFixed(1)} KB`
        : "Unknown size";

  const isDocument =
    mime.includes("word") ||
    mime.includes("pdf") ||
    mime.includes("text") ||
    mime.includes("document") ||
    ["DOC", "DOCX", "PDF", "TXT", "RTF", "ODT"]
      .includes(extension);

  console.log("[FileAttachment render]", {
    name,
    size,
    mime,
    extension,
    file,
  });

  return (
    <Pressable
      onPress={onPress}
      disabled={!onPress}
      style={{
        width: 280,
        maxWidth: "100%",
        flexDirection: "row",
        alignItems: "center",
        padding: 12,
        borderRadius: 12,
        backgroundColor: "#374151",
      }}
    >
      <View
        style={{
          width: 48,
          height: 48,
          borderRadius: 10,
          alignItems: "center",
          justifyContent: "center",
          backgroundColor: "#6366f133",
          marginRight: 12,
        }}
      >
        {isDocument ? (
          <FileText size={25} color="#818cf8" />
        ) : (
          <File size={25} color="#818cf8" />
        )}
      </View>

      <View
        style={{
          flex: 1,
          minWidth: 0,
          flexShrink: 1,
        }}
      >
        <Text
          numberOfLines={1}
          style={{
            color: "#ffffff",
            fontSize: 14,
            fontWeight: "600",
          }}
        >
          {name}
        </Text>

        <Text
          style={{
            color: "#d1d5db",
            fontSize: 12,
            marginTop: 5,
          }}
        >
          {extension} · {formattedSize}
        </Text>
      </View>

      {!isMe && (
        <Download
          size={19}
          color="#818cf8"
        />
      )}
    </Pressable>
  );
}