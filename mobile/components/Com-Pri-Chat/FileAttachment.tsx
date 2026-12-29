import React, { useState } from "react";

import {
Pressable,
Text,
View,
ActivityIndicator,
Alert,
Platform,
} from "react-native";

import {
FileText,
File,
Download,
} from "lucide-react-native";

import * as FileSystem from "expo-file-system/legacy";
import * as Sharing from "expo-sharing";

import { apiRequest } from "@/utils/api";

type Props = {
file: any;
onPress?: () => void;
isMe?: boolean;
};

type DocumentDownloadResponse = {
success: boolean;
document_id: string;
filename: string;
content_type: string;
size: number;
download_url: string;
expires_in: number;
};

type TribeDownloadsModuleType = {
saveToDownloads(
localUri: string,
filename: string,
mimeType: string
): Promise<{
success: boolean;
filename: string;
uri: string;
path: string;
}>;
};

// Load the native module only on Android.
// iOS continues using its existing save/share functionality.
const TribeDownloads: TribeDownloadsModuleType | null =
Platform.OS === "android"
? require("../../modules/tribe-downloads").default
: null;

export default function FileAttachment({ file, onPress, isMe }: Props) {
const [downloading, setDownloading] = useState(false);

const blob = file?.blob || {};

const name =
file?.original_name ||
file?.name ||
file?.filename ||
blob?.name ||
"Document";

const documentId =
file?.document_id ||
file?.documentId ||
"";

const mime =
file?.content_type ||
file?.mimeType ||
file?.type ||
blob?.mimeType ||
"application/octet-stream";

const size = Number(
file?.size ??
file?.file_size ??
blob?.size ??
0
);

const extension = (  
file?.extension ||  
name.split(".").pop() ||  
"FILE"  
)  
.replace(/^./, "")  
.toUpperCase();  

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
[
"DOC",
"DOCX",
"PDF",
"TXT",
"RTF",
"ODT",
"XLS",
"XLSX",
"PPT",
"PPTX",
"CSV",
"ZIP",
].includes(extension);

const saveToPhone = async (
localUri: string,
filename: string,
contentType: string
) => {
if (Platform.OS === "android") {
if (!TribeDownloads) {
throw new Error("Native download module unavailable.");
}

  const result = await TribeDownloads.saveToDownloads(
    localUri,
    filename,
    contentType
  );

  if (!result?.success) {
    throw new Error("Document could not be saved.");
  }

  console.log("[TRIBE DOCUMENT SAVED]", {
    filename: result.filename,
    path: result.path,
  });

  return result;
}

// Preserve existing iOS save/share behaviour.
const available = await Sharing.isAvailableAsync();

if (!available) {
  throw new Error("Save is unavailable.");
}

await Sharing.shareAsync(localUri, {
  mimeType: contentType,
  dialogTitle: `Save ${filename}`,
});

return null;

};

const handleDownload = async () => {
if (downloading) return;

if (!documentId) {
  Alert.alert(
    "Download failed",
    "This document could not be downloaded. Please try again."
  );
  return;
}

if (file?.status && file.status !== "ready") {
  Alert.alert(
    "Download failed",
    "This document is not ready yet. Please try again later."
  );
  return;
}

setDownloading(true);

try {
  const directory = FileSystem.cacheDirectory;

  if (!directory) {
    throw new Error("Download unavailable.");
  }

  const safeName = name
    .replace(/[<>:"/\\|?*\x00-\x1F]/g, "_")
    .trim() || "Document";

  console.log("[DOCUMENT DOWNLOAD]", {
    documentId,
    filename: safeName,
  });

  // Request an authenticated temporary download URL.
  const response =
    await apiRequest<DocumentDownloadResponse>(
      `api/media/documents/${encodeURIComponent(
        documentId
      )}/download/`,
      {
        method: "GET",
      }
    );

  if (!response?.success || !response?.download_url) {
    throw new Error("Download unavailable.");
  }

  const finalName = (
    response.filename || safeName
  ).replace(/[<>:"/\\|?*\x00-\x1F]/g, "_");

  const contentType =
    response.content_type || mime;

  const destination =
    `${directory}${Date.now()}-${finalName}`;

  // Download into temporary app storage first.
  const result = await FileSystem.downloadAsync(
    response.download_url,
    destination
  );

  if (result.status !== 200) {
    throw new Error("Download unsuccessful.");
  }

  const downloadedFile =
    await FileSystem.getInfoAsync(result.uri);

  if (
    !downloadedFile.exists ||
    !downloadedFile.size ||
    downloadedFile.size === 0
  ) {
    throw new Error("Downloaded file is empty.");
  }

  // Android saves directly into Download/Tribe.
  // iOS retains its existing share/save behaviour.
  const saved = await saveToPhone(
    result.uri,
    finalName,
    contentType
  );

  Alert.alert(
    "Download complete",
    Platform.OS === "android"
      ? `${saved?.filename || finalName} has been saved to Download/Tribe.`
      : `${finalName} is ready to save.`,
    [
      {
        text: "Done",
        style: "default",
      },
    ]
  );

  console.log("[DOCUMENT DOWNLOAD SUCCESS]", {
    filename: finalName,
    size: downloadedFile.size,
    platform: Platform.OS,
  });

  // Remove the temporary cached copy after successful saving.
  await FileSystem.deleteAsync(result.uri, {
    idempotent: true,
  }).catch((error) => {
    console.warn("[TEMP DOCUMENT CLEANUP]", error);
  });

} catch (error: any) {
  console.error(
    "[DOCUMENT DOWNLOAD OR SAVE ERROR]",
    error?.response?.data || error
  );

  Alert.alert(
    "Download failed",
    "We couldn't download or save this document. Please try again.",
    [
      {
        text: "Retry",
        onPress: () => handleDownload(),
      },
      {
        text: "Cancel",
        style: "cancel",
      },
    ]
  );

} finally {
  setDownloading(false);
}

};

return (
<Pressable
onPress={handleDownload}
disabled={downloading}
style={{
width: 280,
maxWidth: "100%",
flexDirection: "row",
alignItems: "center",
padding: 12,
borderRadius: 12,
backgroundColor: "#374151",
opacity: downloading ? 0.7 : 1,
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
    downloading ? (
      <ActivityIndicator
        size="small"
        color="#818cf8"
      />
    ) : (
      <Download
        size={19}
        color="#818cf8"
      />
    )
  )}
</Pressable>

);
}