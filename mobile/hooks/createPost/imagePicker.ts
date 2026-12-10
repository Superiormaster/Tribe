import * as ImagePicker from "expo-image-picker";

type PickedMedia = {
  uri: string;
  name?: string;
  type?: string;
  size?: number;
};

type ImagePickerHandlers = {
  handleImagesChange: (files: PickedMedia[]) => void;
  handleVideoChange: (file: PickedMedia) => void;
};

export function createImagePickerHandlers({
  handleImagesChange,
  handleVideoChange,
}: ImagePickerHandlers) {
  const pickImages = async () => {
    const result =
      await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ["images"],
        allowsMultipleSelection: true,
      });

    if (!result.canceled) {
      handleImagesChange(
        result.assets.map((asset) => ({
          uri: asset.uri,
          name: asset.fileName ?? undefined,
          type: asset.mimeType ?? undefined,
          size: asset.fileSize ?? undefined,
        }))
      );
    }
  };

  const pickVideo = async () => {
    const result =
      await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ["videos"],
      });

    if (!result.canceled && result.assets[0]) {
      const asset = result.assets[0];

      handleVideoChange({
        uri: asset.uri,
        name: asset.fileName ?? undefined,
        type: asset.mimeType ?? undefined,
        size: asset.fileSize ?? undefined,
      });
    }
  };

  return {
    pickImages,
    pickVideo,
  };
}