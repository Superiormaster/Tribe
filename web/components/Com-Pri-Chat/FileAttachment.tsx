"use client";

import React from "react";

import {
FileText,
File,
Download,
} from "lucide-react";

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
["DOC", "DOCX", "PDF", "TXT", "RTF", "ODT"].includes(
extension
);

console.log("[FileAttachment render]", {
name,
size,
mime,
extension,
file,
});

return (
<button
type="button"
onClick={onPress}
disabled={!onPress}
className="
flex
items-center
w-[280px]
max-w-full
rounded-xl
p-3
text-left
bg-gray-700
disabled:cursor-default
active:opacity-80
"
>
{/* File Icon */}
<div
className="
w-12
h-12
shrink-0
rounded-[10px]
flex
items-center
justify-center
bg-indigo-500/20
mr-3
"
>
{isDocument ? (
<FileText
size={25}
className="text-indigo-400"
/>
) : (
<File
size={25}
className="text-indigo-400"
/>
)}
</div>

  {/* File Information */}
  <div className="flex-1 min-w-0">
    <p className="text-white text-sm font-semibold truncate">
      {name}
    </p>

    <p className="text-gray-300 text-xs mt-[5px]">
      {extension} · {formattedSize}
    </p>
  </div>

  {/* Download Indicator */}
  {!isMe && (
    <Download
      size={19}
      className="text-indigo-400 shrink-0 ml-2"
    />
  )}
</button>

);
}