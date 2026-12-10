import React from "react";

import {
  Image as NativeImage,
} from "react-native";

import {
  Image as ExpoImage,
} from "expo-image";


const tracedImages = new Set<string>();

function traceImage(
  file?: string,
  line?: number,
  source?: any
) {
  const key = `${file}:${line}`;

  if (tracedImages.has(key)) return;

  tracedImages.add(key);

  console.log("🔍 [IMAGE TRACE]", {
    file,
    line,
    source,
    sourceType: typeof source,
  });
}


type DebugProps = {
  debugFile?: string;
  debugLine?: number;
  source?: any;
  onError?: (...args: any[]) => void;
  onLoad?: (...args: any[]) => void;
  [key: string]: any;
};


function isValidImageSource(source: any): boolean {
  if (typeof source === "number") {
    return true;
  }

  if (typeof source === "string") {
    return source.trim().length > 0;
  }

  if (Array.isArray(source)) {
    return (
      source.length > 0 &&
      source.some(isValidImageSource)
    );
  }

  if (!source || typeof source !== "object") {
    return false;
  }

  if (typeof source.uri === "string") {
    const uri = source.uri.trim();

    return (
      uri.length > 0 &&
      uri !== "null" &&
      uri !== "undefined"
    );
  }

  return false;
}


function reportInvalidSource(
  source: any,
  file?: string,
  line?: number
) {
  console.warn(
    "\n⚠️ [INVALID IMAGE SOURCE]",
    {
      file,
      line,
      source,
    }
  );
}


function reportImageError(
  source: any,
  file?: string,
  line?: number,
  error?: any
) {
  console.warn(
    "\n⚠️ [IMAGE LOAD FAILED]",
    {
      file,
      line,
      source,
      error:
        error?.nativeEvent?.error ||
        error?.error ||
        error,
    }
  );
}


export function DebugRNImage({
  debugFile,
  debugLine,
  source,
  onError,
  onLoad,
  ...props
}: DebugProps) {
  traceImage(debugFile, debugLine, source);

  if (!isValidImageSource(source)) {
    reportInvalidSource(
      source,
      debugFile,
      debugLine
    );
  }

  return (
    <NativeImage
      {...props}
      source={source}
      onError={(event) => {
        reportImageError(
          source,
          debugFile,
          debugLine,
          event
        );

        onError?.(event);
      }}
      onLoad={(event) => {
        onLoad?.(event);
      }}
    />
  );
}


export function DebugExpoImage({
  debugFile,
  debugLine,
  source,
  onError,
  onLoad,
  ...props
}: DebugProps) {
  traceImage(debugFile, debugLine, source);

  if (!isValidImageSource(source)) {
    reportInvalidSource(
      source,
      debugFile,
      debugLine
    );
  }

  return (
    <ExpoImage
      {...props}
      source={source}
      onError={(event) => {
        reportImageError(
          source,
          debugFile,
          debugLine,
          event
        );

        onError?.(event);
      }}
      onLoad={(event) => {
        onLoad?.(event);
      }}
    />
  );
}