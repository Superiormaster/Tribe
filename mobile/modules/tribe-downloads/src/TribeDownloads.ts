import { requireNativeModule } from "expo-modules-core";

export type TribeDownloadResult = {
  success: boolean;
  filename: string;
  uri: string;
  path: string;
};

type TribeDownloadsModuleType = {
  saveToDownloads(
    localUri: string,
    filename: string,
    mimeType: string
  ): Promise<TribeDownloadResult>;
};

export default requireNativeModule<TribeDownloadsModuleType>(
  "TribeDownloads"
);
